#!/usr/bin/env node

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
    buildRuntimeInput,
    renderRuntimeConfig
} from './generate-runtime-config.mjs';
import {
    MANIFEST_FILE_NAME as EXCEL_SME_ASSETS_MANIFEST_FILE,
    generateExcelSmeAssetsManifest
} from './generate-excel-sme-assets-manifest.mjs';
import { optimizePublicAssets } from './optimize-public-assets.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const RUNTIME_ENTRIES = Object.freeze([
    'index.html',
    'app.js',
    'config.js',
    'styles.css',
    'assets/templates/CRE_04_CONTROLE_ONEDRIVE2026.xlsx',
    'src',
    'vendor'
]);
const EXCEL_BOOTSTRAP_GUARD_PATH = '/src/integration/excel-export-bootstrap-guard.js';
const EXCEL_BOOTSTRAP_GUARD_TAG = `<script defer src="${EXCEL_BOOTSTRAP_GUARD_PATH}"></script>`;
const DEPLOYMENT_TARGET_INPUT_KEY = 'deploymentTarget';

const VERCEL_ENVIRONMENTS = new Set(['development', 'preview', 'production']);
const PRODUCTION_SUPABASE_URL = 'https://scnryinorqeucbfkioxo.supabase.co';
const PRODUCTION_SEED_DECLARATIONS = Object.freeze([
    'INITIAL_CONTROLADORES',
    'INITIAL_ESCOLAS'
]);
const PRODUCTION_LEGACY_FIXTURE_MARKERS = Object.freeze([
    'Escola Municipal Ema Negrão de Lima',
    'Érika Reis'
]);

// Preview de PR é deliberadamente isolado do banco institucional. Um Preview só
// usa Supabase quando URL/chave/modo são informados explicitamente para um projeto
// de desenvolvimento separado. Nunca há fallback silencioso para Production.
const PREVIEW_SUPABASE_PUBLIC_RUNTIME = Object.freeze({
    RADAR_DATA_MODE: 'local',
    RADAR_ENVIRONMENT: 'preview',
    RADAR_SUPABASE_REPOSITORY_ENABLED: 'false',
    RADAR_SUPABASE_URL: '',
    RADAR_SUPABASE_PUBLISHABLE_KEY: '',
    RADAR_SUPABASE_PRODUCTION_ACTIVATION_APPROVED: 'false'
});

const PRODUCTION_SUPABASE_PUBLIC_RUNTIME = Object.freeze({
    RADAR_DATA_MODE: 'supabase-production',
    RADAR_ENVIRONMENT: 'production',
    RADAR_SUPABASE_REPOSITORY_ENABLED: 'true',
    RADAR_SUPABASE_URL: PRODUCTION_SUPABASE_URL,
    RADAR_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_NJYBP3Mh2b_okdWKNypajQ_CYD8QQTO',
    RADAR_SUPABASE_PRODUCTION_ACTIVATION_APPROVED: 'true'
});

const RADAR_RUNTIME_VARIABLES = Object.freeze(
    [...new Set([
        ...Object.keys(PREVIEW_SUPABASE_PUBLIC_RUNTIME),
        ...Object.keys(PRODUCTION_SUPABASE_PUBLIC_RUNTIME)
    ])]
);

function isPathInside(parent, candidate) {
    const relative = path.relative(parent, candidate);
    return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function assertSafeOutputDirectory(rootDir, outputDir) {
    const resolvedRoot = path.resolve(rootDir);
    const resolvedOutput = path.resolve(outputDir);
    const resolvedTemporaryRoot = path.resolve(os.tmpdir());
    const isProjectOutput = isPathInside(resolvedRoot, resolvedOutput);
    const isIsolatedTestOutput = isPathInside(resolvedTemporaryRoot, resolvedOutput)
        && path.basename(path.dirname(resolvedOutput)).startsWith('radar-vercel-build-');

    if (path.basename(resolvedOutput).toLowerCase() !== 'dist') {
        throw new Error('O diretório público de saída deve se chamar dist.');
    }
    if (!isProjectOutput && !isIsolatedTestOutput) {
        throw new Error('O diretório de saída deve ficar dentro do projeto ou de uma área temporária isolada do build.');
    }
    return resolvedOutput;
}

function normalizeVercelEnvironment(environment = {}) {
    const value = String(environment.VERCEL_ENV || '').trim().toLowerCase();
    if (!value) return '';
    if (!VERCEL_ENVIRONMENTS.has(value)) {
        throw new Error('VERCEL_ENV possui valor não reconhecido pelo build público.');
    }
    return value;
}

function hasExplicitRadarRuntime(environment = {}) {
    return RADAR_RUNTIME_VARIABLES.some(name => (
        String(environment?.[name] ?? '').trim() !== ''
    ));
}

function resolveVercelRuntimeEnvironment(environment = {}) {
    const vercelEnvironment = normalizeVercelEnvironment(environment);

    if (vercelEnvironment === 'production') {
        return {
            ...environment,
            ...PRODUCTION_SUPABASE_PUBLIC_RUNTIME
        };
    }

    if (vercelEnvironment !== 'preview' || hasExplicitRadarRuntime(environment)) {
        return { ...environment };
    }

    return {
        ...environment,
        ...PREVIEW_SUPABASE_PUBLIC_RUNTIME
    };
}

function assertDeploymentTargetCompatibility(runtimeInput, environment = {}) {
    const vercelEnvironment = normalizeVercelEnvironment(environment);
    if (!vercelEnvironment) return '';

    if (vercelEnvironment === 'production'
        && (runtimeInput.dataMode !== 'supabase-production'
            || runtimeInput.environment !== 'production'
            || runtimeInput.features?.supabaseRepositoryEnabled !== true
            || runtimeInput.productionActivationApproved !== true)) {
        throw new Error('Production exige Supabase Production explicitamente habilitado e aprovado.');
    }

    if (vercelEnvironment === 'preview'
        && runtimeInput.dataMode === 'supabase-preview'
        && runtimeInput.environment !== 'preview') {
        throw new Error('Preview Supabase na Vercel exige RADAR_ENVIRONMENT=preview.');
    }

    if (vercelEnvironment === 'preview'
        && runtimeInput.features?.supabaseRepositoryEnabled
        && String(runtimeInput.supabase?.url || '').trim() === PRODUCTION_SUPABASE_URL) {
        throw new Error('Preview da Vercel não pode apontar para o Supabase Production do RADAR. Use um projeto Supabase de desenvolvimento separado ou o modo local isolado.');
    }

    if (vercelEnvironment !== 'production'
        && runtimeInput.dataMode === 'supabase-production') {
        throw new Error('Artefato Supabase de produção só pode ser construído para o alvo production da Vercel.');
    }

    return vercelEnvironment;
}

function sanitizeCommitSha(value) {
    const commitSha = String(value || '').trim().toLowerCase();
    return /^[0-9a-f]{7,40}$/.test(commitSha) ? commitSha : '';
}

function withDeploymentTarget(runtimeInput, vercelEnvironment) {
    const target = String(vercelEnvironment || '').trim();
    if (!['preview', 'production'].includes(target)) return Object.freeze({ ...runtimeInput });
    return Object.freeze({
        ...runtimeInput,
        [DEPLOYMENT_TARGET_INPUT_KEY]: target
    });
}

function createPublicBuildManifest(runtimeInput, environment = {}) {
    return Object.freeze({
        schemaVersion: 1,
        commitSha: sanitizeCommitSha(environment.VERCEL_GIT_COMMIT_SHA),
        vercelEnvironment: normalizeVercelEnvironment(environment),
        runtimeEnvironment: runtimeInput.environment,
        dataMode: runtimeInput.dataMode,
        supabaseRepositoryEnabled: runtimeInput.features.supabaseRepositoryEnabled,
        productionActivationApproved: runtimeInput.productionActivationApproved,
        operationalCorrectionRelease: runtimeInput.features.operationalCorrectionRelease === true,
        bonificationCorrectionRelease: runtimeInput.features.bonificationCorrectionRelease === true,
        contextDeletionRelease: runtimeInput.features.contextDeletionRelease === true,
        itemHistoryRelease: runtimeInput.features.itemHistoryRelease === true,
        granularHistoryRelease: runtimeInput.features.granularHistoryRelease === true
    });
}

async function copyRuntimeEntry(rootDir, outputDir, entry) {
    const source = path.join(rootDir, entry);
    const destination = path.join(outputDir, entry);
    const metadata = await fs.stat(source).catch(() => null);
    if (!metadata) {
        throw new Error(`Artefato público obrigatório ausente: ${entry}`);
    }

    if (metadata.isDirectory()) {
        await fs.cp(source, destination, { recursive: true });
        return;
    }

    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.copyFile(source, destination);
}

function findArrayDeclarationRange(source, declarationName) {
    const marker = `const ${declarationName}`;
    const start = source.indexOf(marker);
    if (start < 0) {
        throw new Error(`Declaração ${declarationName} não encontrada no app.js.`);
    }

    const assignment = source.indexOf('=', start + marker.length);
    const openBracket = source.indexOf('[', assignment + 1);
    if (assignment < 0 || openBracket < 0) {
        throw new Error(`Declaração ${declarationName} não possui array reconhecível.`);
    }

    let depth = 0;
    let quote = '';
    let escaped = false;
    for (let index = openBracket; index < source.length; index += 1) {
        const character = source[index];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (character === '\\') {
                escaped = true;
                continue;
            }
            if (character === quote) quote = '';
            continue;
        }

        if (character === '"' || character === "'" || character === '`') {
            quote = character;
            continue;
        }
        if (character === '[') depth += 1;
        if (character === ']') {
            depth -= 1;
            if (depth === 0) {
                const semicolon = source.indexOf(';', index + 1);
                if (semicolon < 0) {
                    throw new Error(`Declaração ${declarationName} não termina com ponto e vírgula.`);
                }
                return { start, end: semicolon + 1 };
            }
        }
    }

    throw new Error(`Declaração ${declarationName} não pôde ser delimitada.`);
}

function sanitizeProductionAppSource(source) {
    let sanitized = String(source || '');
    PRODUCTION_SEED_DECLARATIONS.forEach(declarationName => {
        const range = findArrayDeclarationRange(sanitized, declarationName);
        sanitized = `${sanitized.slice(0, range.start)}const ${declarationName} = [];${sanitized.slice(range.end)}`;
    });
    return sanitized;
}

function assertProductionAppSanitized(source) {
    const value = String(source || '');
    PRODUCTION_SEED_DECLARATIONS.forEach(declarationName => {
        if (!value.includes(`const ${declarationName} = [];`)) {
            throw new Error(`Bundle Production ainda contém ${declarationName} operacional.`);
        }
    });
    PRODUCTION_LEGACY_FIXTURE_MARKERS.forEach(marker => {
        if (value.includes(marker)) {
            throw new Error(`Bundle Production ainda contém fixture legado: ${marker}.`);
        }
    });
    return true;
}

async function sanitizeProductionApp(outputDir) {
    const appPath = path.join(outputDir, 'app.js');
    const source = await fs.readFile(appPath, 'utf8');
    const sanitized = sanitizeProductionAppSource(source);
    assertProductionAppSanitized(sanitized);
    await fs.writeFile(appPath, sanitized, 'utf8');
    return true;
}

async function injectDeploymentTargetMarker(outputDir, vercelEnvironment) {
    const target = String(vercelEnvironment || '').trim();
    if (!['preview', 'production'].includes(target)) return false;
    const indexPath = path.join(outputDir, 'index.html');
    const html = await fs.readFile(indexPath, 'utf8');
    const markerSignature = `window.RADAR_PDDE_RUNTIME_INPUT=Object.freeze({${DEPLOYMENT_TARGET_INPUT_KEY}:`;
    if (html.includes(markerSignature)) return false;
    if (!/<head(?:\s[^>]*)?>/iu.test(html)) {
        throw new Error('index.html público não possui head para registrar o alvo do deployment.');
    }
    const marker = `<script>window.RADAR_PDDE_RUNTIME_INPUT=Object.freeze({${DEPLOYMENT_TARGET_INPUT_KEY}:${JSON.stringify(target)}});</script>`;
    const updated = html.replace(/<head(\s[^>]*)?>/iu, match => `${match}\n    ${marker}`);
    await fs.writeFile(indexPath, updated, 'utf8');
    return true;
}

const VERCEL_OBSERVABILITY_BOOTSTRAP_MARKER = 'data-radar-vercel-observability="bootstrap"';
const VERCEL_ANALYTICS_PATH = '/_vercel/insights/script.js';
const VERCEL_SPEED_INSIGHTS_PATH = '/_vercel/speed-insights/script.js';

async function injectVercelObservability(outputDir, vercelEnvironment) {
    if (String(vercelEnvironment || '').trim() !== 'production') return false;

    const indexPath = path.join(outputDir, 'index.html');
    const html = await fs.readFile(indexPath, 'utf8');
    if (html.includes(VERCEL_OBSERVABILITY_BOOTSTRAP_MARKER)) return false;
    if (!/<\/head>/iu.test(html)) {
        throw new Error('index.html público não possui fechamento de head para instrumentação da Vercel.');
    }

    const tags = [
        '    <script ' + VERCEL_OBSERVABILITY_BOOTSTRAP_MARKER + '>',
        '        window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };',
        '        window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };',
        '    </script>',
        '    <script defer src="' + VERCEL_ANALYTICS_PATH + '" data-radar-vercel-observability="analytics"></script>',
        '    <script defer src="' + VERCEL_SPEED_INSIGHTS_PATH + '" data-radar-vercel-observability="speed-insights"></script>'
    ].join('\n');

    const updated = html.replace(/<\/head>/iu, tags + '\n</head>');
    await fs.writeFile(indexPath, updated, 'utf8');
    return true;
}

async function injectExcelBootstrapGuard(outputDir) {
    const indexPath = path.join(outputDir, 'index.html');
    const html = await fs.readFile(indexPath, 'utf8');
    if (html.includes(EXCEL_BOOTSTRAP_GUARD_PATH)) return false;
    if (!/<\/body>/iu.test(html)) {
        throw new Error('index.html público não possui fechamento de body para injetar o guard Excel.');
    }
    const updated = html.replace(
        /<\/body>/iu,
        `    ${EXCEL_BOOTSTRAP_GUARD_TAG}\n</body>`
    );
    await fs.writeFile(indexPath, updated, 'utf8');
    return true;
}


const COLOR_PREVIEW_BRANCH = 'feat/color-engine-v4-preview-20261210';
const INTEGRATED_PREVIEW_BRANCH = 'preview/v4-integrada-8178b455';

const NODE26_REVIEW_BRANCH = 'preview/node26-integrada-20261215';
const INTEGRATED_APPEARANCE = Object.freeze({
    enabled: true, initialAppearance: { accent: 'orchid', composition: 'integrated' }
});

async function prepareColorPreview(outputDir, runtimeInput, environment, target) {
    const review = environment.VERCEL_GIT_COMMIT_REF === NODE26_REVIEW_BRANCH;
    const integrated = review || environment.VERCEL_GIT_COMMIT_REF === INTEGRATED_PREVIEW_BRANCH;
    if (!integrated && environment.VERCEL_GIT_COMMIT_REF !== COLOR_PREVIEW_BRANCH) return false;
    if (target !== 'preview' || runtimeInput.environment !== 'preview' || runtimeInput.dataMode !== 'local'
        || runtimeInput.features?.supabaseRepositoryEnabled !== false
        || String(runtimeInput.supabase?.url || '').trim()
        || String(runtimeInput.supabase?.publishableKey || '').trim()) {
        throw new Error('A experiência cromática só pode usar Preview local isolado.');
    }
    const appPath = path.join(outputDir, 'app.js');
    let app = sanitizeProductionAppSource(await fs.readFile(appPath, 'utf8'));
    const team = findArrayDeclarationRange(app, 'INITIAL_EQUIPE_INVENTARIO');
    app = app.slice(0, team.start) + 'const INITIAL_EQUIPE_INVENTARIO = [];' + app.slice(team.end);
    const identity = /const DEFAULT_CONTROLADOR_ID = '[^']*';/u;
    const profiles = /const DEFAULT_PROFILE_USERS = \{[\s\S]*?\n\};/u;
    if (!identity.test(app) || !profiles.test(app)) throw new Error('Não foi possível anonimizar perfis locais do Preview.');
    app = app.replace(identity, "const DEFAULT_CONTROLADOR_ID = 'demo-controlador';")
        .replace(profiles, "const DEFAULT_PROFILE_USERS = { assistente: { name: 'Assistente de demonstração', role: 'Assistente' }, sme: { name: 'Gestão de demonstração', role: 'SME (Gestão)' } };");
    assertProductionAppSanitized(app);
    const init = 'const dataContext = await initializeRadarData();\n    initTheme();';
    if (app.split(init).length !== 2) throw new Error('Bootstrap do Preview não localizado de forma única.');
    app = app.replace(init, 'const dataContext = await initializeRadarData();\n    if (!window.RadarHumanUxPreviewDemo?.isAllowed(window.RADAR_PDDE_CONFIG, dataContext.capabilities)) throw new Error("Preview não isolado");\n    await window.RadarHumanUxPreviewDemo.initialize(window);\n    initTheme();');
    if (review) {
        app = app.replace('await window.RadarHumanUxPreviewDemo.initialize(window);',
            'await window.RadarHumanUxPreviewDemo.initialize(window, { reviewPendencyTabs: true });');
    }
    const profile = "switchProfile('controlador'); // Mantém a simulação de perfis exclusivamente no modo local.";
    if (app.split(profile).length !== 2) throw new Error('Perfil de demonstração não localizado.');
    const appearance = integrated ? INTEGRATED_APPEARANCE : { enabled: true };
    app = app.replace(profile, profile + '\n        if (!window.RadarAppearance?.install(' + JSON.stringify(appearance) + ')) throw new Error("Painel de aparência não inicializado");');
    await fs.writeFile(appPath, app, 'utf8');
    return installColorAssets(outputDir, { demo: true });
}

async function prepareProductionAppearance(outputDir) {
    // O build de produção já validou o destino e removeu os dados de exemplo.
    // O painel é opcional e só é montado após o fluxo normal de autorização.
    const appPath = path.join(outputDir, 'app.js');
    const app = await fs.readFile(appPath, 'utf8');
    const authorized = 'window.RadarAuthGate.applyAuthorization(dataContext.authentication);';
    if (app.split(authorized).length !== 2) throw new Error('Ponto de autorização do RADAR não localizado.');
    const hook = [
        authorized,
        '        try {',
        '            window.RadarAppearance?.install(' + JSON.stringify(INTEGRATED_APPEARANCE) + ');',
        '        } catch {',
        '            console.warn("Aparência indisponível. Mantido o acesso ao RADAR.");',
        '        }'
    ].join('\n');
    await fs.writeFile(appPath, app.replace(authorized, hook), 'utf8');
    await fs.rm(path.join(outputDir, 'src/integration/human-ux-preview-demo.js'), { force: true });
    return installColorAssets(outputDir, { demo: false });
}

async function installColorAssets(outputDir, { demo }) {
    const indexPath = path.join(outputDir, 'index.html');
    let html = await fs.readFile(indexPath, 'utf8');
    const mainScript = '<script defer src="app.js"></script>';
    if (html.split(mainScript).length !== 2 || !html.includes('</head>')) throw new Error('Entrada pública do RADAR não localizada.');
    html = html.replace('</head>', '    <link rel="stylesheet" href="/src/styles/radar-color-v2-panel.css">\n</head>');
    const engineFile = path.join(outputDir, 'src/domain/radar-color-v2.js');
    const { default: engine } = await import('../src/domain/radar-color-v2.js');
    const source = await fs.readFile(engineFile, 'utf8');
    const tableMarker = 'const compiledAccents = null;';
    if (source.split(tableMarker).length !== 2) throw new Error('Tabela de cores do RADAR não localizada.');
    await fs.writeFile(engineFile, source.replace(tableMarker,
        'const compiledAccents = ' + JSON.stringify(engine.createAccentTable()) + ';'), 'utf8');
    const scripts = [
        ...(demo ? ['/src/integration/human-ux-preview-demo.js'] : []),
        '/src/domain/radar-color-v2.js',
        '/src/domain/radar-color-v4-composition.js',
        '/src/integration/radar-color-v3-stable.js',
        '/src/integration/radar-color-v2-layer.js',
        '/src/integration/radar-color-v2-panel.js'
    ].map(src => '<script defer src="' + src + '"></script>').join('\n    ');
    html = html.replace(mainScript, scripts + '\n    ' + mainScript);
    await fs.writeFile(indexPath, html, 'utf8');
    return true;
}

async function buildVercelArtifact({
    rootDir = root,
    outputDir = path.join(rootDir, 'dist'),
    environment = process.env
} = {}) {
    const resolvedRoot = path.resolve(rootDir);
    const resolvedOutput = assertSafeOutputDirectory(resolvedRoot, outputDir);
    const resolvedEnvironment = resolveVercelRuntimeEnvironment(environment);

    const baseRuntimeInput = buildRuntimeInput(resolvedEnvironment);
    const vercelEnvironment = assertDeploymentTargetCompatibility(baseRuntimeInput, resolvedEnvironment);
    const runtimeInput = withDeploymentTarget(baseRuntimeInput, vercelEnvironment);

    await fs.rm(resolvedOutput, { recursive: true, force: true });
    await fs.mkdir(resolvedOutput, { recursive: true });

    for (const entry of RUNTIME_ENTRIES) {
        await copyRuntimeEntry(resolvedRoot, resolvedOutput, entry);
    }
    if (runtimeInput.environment === 'production') {
        await sanitizeProductionApp(resolvedOutput);
    }
    if (vercelEnvironment === 'production') {
        if ([COLOR_PREVIEW_BRANCH, INTEGRATED_PREVIEW_BRANCH, NODE26_REVIEW_BRANCH].includes(environment.VERCEL_GIT_COMMIT_REF)) {
            throw new Error('A experiência cromática só pode usar Preview local isolado.');
        }
        await prepareProductionAppearance(resolvedOutput);
    } else {
        await prepareColorPreview(resolvedOutput, runtimeInput, resolvedEnvironment, vercelEnvironment);
    }
    await injectDeploymentTargetMarker(resolvedOutput, vercelEnvironment);
    await injectVercelObservability(resolvedOutput, vercelEnvironment);
    await injectExcelBootstrapGuard(resolvedOutput);

    await fs.writeFile(
        path.join(resolvedOutput, 'config.runtime.js'),
        renderRuntimeConfig(runtimeInput),
        'utf8'
    );

    const manifest = createPublicBuildManifest(runtimeInput, resolvedEnvironment);
    await fs.writeFile(
        path.join(resolvedOutput, 'radar-build-manifest.json'),
        `${JSON.stringify(manifest, null, 2)}\n`,
        'utf8'
    );

    const excelSmeAssets = await generateExcelSmeAssetsManifest({
        rootDir: resolvedRoot,
        outputFile: path.join(resolvedOutput, EXCEL_SME_ASSETS_MANIFEST_FILE)
    });
    const optimization = await optimizePublicAssets(resolvedOutput);

    return Object.freeze({
        outputDir: resolvedOutput,
        runtimeInput,
        manifest,
        excelSmeAssets,
        optimization
    });
}

function parseArguments(argv) {
    const options = { outputDir: path.join(root, 'dist') };
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--output') {
            const next = argv[index + 1];
            if (!next) throw new Error('--output exige um caminho.');
            options.outputDir = path.resolve(process.cwd(), next);
            index += 1;
        } else {
            throw new Error(`Argumento desconhecido: ${argument}`);
        }
    }
    return options;
}

async function main() {
    const options = parseArguments(process.argv.slice(2));
    const result = await buildVercelArtifact({ outputDir: options.outputDir });
    const relativeOutput = path.relative(root, result.outputDir) || '.';
    console.log(
        `Artefato Vercel gerado em ${relativeOutput}: `
        + `${result.manifest.dataMode} / repositório Supabase `
        + `${result.manifest.supabaseRepositoryEnabled ? 'habilitado' : 'desabilitado'}; `
        + `Excel SME ${result.excelSmeAssets.template.sha256.slice(0, 12)}; `
        + `otimização pública economizou ${Math.round(result.optimization.totals.savedBytes / 1024)} KiB.`
    );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch(error => {
        console.error(`Falha no build público da Vercel: ${error.message}`);
        process.exitCode = 1;
    });
}

export {
    DEPLOYMENT_TARGET_INPUT_KEY,
    EXCEL_BOOTSTRAP_GUARD_PATH,
    EXCEL_BOOTSTRAP_GUARD_TAG,
    EXCEL_SME_ASSETS_MANIFEST_FILE,
    PREVIEW_SUPABASE_PUBLIC_RUNTIME,
    PRODUCTION_LEGACY_FIXTURE_MARKERS,
    PRODUCTION_SEED_DECLARATIONS,
    PRODUCTION_SUPABASE_PUBLIC_RUNTIME,
    PRODUCTION_SUPABASE_URL,
    RADAR_RUNTIME_VARIABLES,
    RUNTIME_ENTRIES,
    VERCEL_ANALYTICS_PATH,
    VERCEL_OBSERVABILITY_BOOTSTRAP_MARKER,
    VERCEL_SPEED_INSIGHTS_PATH,
    assertProductionAppSanitized,
    assertSafeOutputDirectory,
    assertDeploymentTargetCompatibility,
    buildVercelArtifact,
    createPublicBuildManifest,
    findArrayDeclarationRange,
    hasExplicitRadarRuntime,
    injectDeploymentTargetMarker,
    injectVercelObservability,
    injectExcelBootstrapGuard,
    normalizeVercelEnvironment,
    resolveVercelRuntimeEnvironment,
    sanitizeCommitSha,
    sanitizeProductionApp,
    sanitizeProductionAppSource,
    withDeploymentTarget
};
