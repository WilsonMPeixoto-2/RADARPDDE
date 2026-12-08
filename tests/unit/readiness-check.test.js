'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    scanTextForSecrets,
    validateRuntimeConfigSource,
    validateMigrationManifest,
    validateMigrationDocumentation,
    validateReadinessArtifacts,
    validateRemoteWorkflowContracts,
    validateRemoteVerificationSql,
    validatePostApplyMigrationHistory,
    validateSupabaseApiSchemas,
    validateVercelBuildContract,
    validateRemoteBootstrapCommands
} = require('../../scripts/check-supabase-readiness.js');

function jwtWithRole(role) {
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ role })}.signature`;
}

const MIGRATIONS = [
    '202607130001_core_schema.sql',
    '202607130002_auth_and_rls.sql',
    '202607130003_audit_and_import.sql',
    '202607130004_competence_bonus_deadline.sql',
    '202607130005_operational_context.sql',
    '202607130006_authorization_hardening.sql',
    '202607130007_configuration_audit_coverage.sql',
    '202607130008_atomic_invoice_operations.sql',
    '202607140009_verification_payload.sql',
    '20260714180621_preconnection_auth_and_api_grants.sql',
    '20260714220136_preconnection_transactions_and_json_contracts.sql',
    '20260714220146_preconnection_reversible_import.sql',
    '202607190001_team_management_auth_alignment.sql',
    '20260720030046_activation_basic_hardening.sql',
    '20260720193000_performance_and_rls_hardening.sql',
    '20260721090000_controller_collaborative_cre_access.sql',
    '20260721152515_inventory_cre_read_access.sql',
    '20260721152634_inventory_capital_section_scope.sql',
    '20260721153758_inventory_capital_section_inline_scope.sql',
    '20260721160056_inventory_generic_asset_scope_by_cre.sql',
    '202607220001_atomic_verification_operations.sql',
    '202607220002_atomic_operational_commands.sql',
    '202607230001_enable_pgtap_remote_validation.sql',
    '20260723043129_security_and_rls_hardening.sql',
    '20260728182226_sme_access_governance.sql'
];

const ARTIFACTS = [
    'config.runtime.js',
    'src/auth/session-service.js',
    'src/data/repository-contract.js',
    'src/data/local-storage-repository.js',
    'src/data/supabase-repository.js',
    'src/data/repository-factory.js',
    'src/data/snapshot-tools.js',
    'src/data/import-coordinator.js',
    'src/data/legacy-state-adapter.js',
    'src/domain/json-contracts.js',
    'src/domain/access-policy.js',
    'src/data/state-bridge.js',
    'src/data/state-bridge-metadata.js',
    'src/integration/exercise-management.js',
    'src/integration/exercise-early-init.js',
    'src/integration/auth-bootstrap.js',
    'src/integration/auth-gate.js',
    'src/application/team-account-gateway.js',
    'src/vendor/supabase-client-entry.js',
    'src/types/database.types.ts',
    'vendor/supabase-client.js',
    'vendor/ajv.js',
    'scripts/bootstrap-local-auth-fixtures.mjs',
    'scripts/check-local-auth-fixtures.mjs',
    'scripts/audit-functional-persistence.js',
    'scripts/build-supabase-client.mjs',
    'scripts/build-ajv.mjs',
    'scripts/migration-cli.mjs',
    'scripts/generate-runtime-config.mjs',
    'scripts/build-vercel.mjs',
    'scripts/build-vercel-output.mjs',
    'scripts/verify-excel-sme-template.mjs',
    'scripts/check-generated-artifacts.js',
    'scripts/export-local-snapshot.mjs',
    'scripts/lib/remote-bootstrap.mjs',
    'scripts/bootstrap-supabase-remote.mjs',
    'scripts/lib/remote-admin-bootstrap.mjs',
    'scripts/bootstrap-remote-admin.mjs',
    'scripts/check-supabase-final-alignment.js',
    'supabase/config.toml',
    'supabase/seed.sql',
    'supabase/fixtures/auth-users.json',
    'supabase/functions/_shared/team-account-domain.mjs',
    'supabase/functions/team-account-management/index.ts',
    'supabase/tests/database/schema.test.sql',
    'supabase/tests/database/rls.test.sql',
    'supabase/tests/database/invoice-rpc.test.sql',
    'supabase/tests/database/json-contracts.test.sql',
    'supabase/tests/database/operations-rpc.test.sql',
    'supabase/tests/database/team-management-rpc.test.sql',
    'supabase/tests/database/inventory-capital-rls.test.sql',
    'supabase/tests/database/verification-rpc.test.sql',
    'supabase/tests/database/operational-command-rpc.test.sql',
    'supabase/tests/database/sme-access-governance.test.sql',
    'tests/unit/auth-database-gate.test.js',
    'tests/unit/auth-bootstrap.test.js',
    'tests/unit/auth-frontend-contract.test.js',
    'tests/unit/auth-gate.test.js',
    'tests/unit/session-service.test.js',
    'tests/unit/team-account-gateway.test.js',
    'tests/unit/team-account-domain.test.js',
    'tests/unit/vercel-preview-workflow.test.js',
    'tests/unit/supabase-verification-contract.test.js',
    'tests/unit/supabase-repository-errors.test.js',
    'tests/unit/verification-remote-persistence.test.js',
    'tests/unit/remote-operational-commands.test.js',
    'tests/unit/access-policy.test.js',
    'tests/unit/pendency-service-access.test.js',
    'tests/unit/sme-access-governance.test.js',
    'tests/e2e/sme-access-governance.spec.js',
    'tests/e2e/supabase-auth-local.spec.js',
    'tests/e2e/supabase-full-contract.spec.js',
    'tests/e2e/supabase-realtime-invalidation.spec.js',
    'tests/e2e/data-error-ux.spec.js',
    'tsconfig.database-types.json',
    'docs/reference/SUPABASE_FUNCTIONAL_COVERAGE.md',
    'docs/reference/SUPABASE_INTEGRATION_AUDIT.md',
    'docs/reference/SUPABASE_PERMISSIONS_MATRIX.md',
    'docs/runbooks/SUPABASE_CONNECTION.md',
    'docs/runbooks/SUPABASE_MIGRATION_AND_ROLLBACK.md',
    'docs/runbooks/SUPABASE_DATA_BOOTSTRAP.md',
    'docs/runbooks/SUPABASE_AUTH_BOOTSTRAP.md',
    '.github/workflows/supabase-remote-validation.yml',
    '.github/workflows/supabase-remote-post-apply.yml',
    '.github/workflows/vercel-preview-prebuilt.yml',
    'supabase/verification/remote-preflight.sql',
    'supabase/verification/remote-post-apply.sql',
    'AGENTS.md',
    'docs/PROJECT_CONTEXT.md',
    'docs/CURRENT_STAGE.md',
    'docs/DECISION_LOG.md'
];

test('detecta atribuição real de segredo Supabase', () => {
    const findings = scanTextForSecrets("SUPABASE_SERVICE_ROLE_KEY='super-secret-value'");
    assert.equal(findings.length, 1);
    assert.match(findings[0], /service role/i);
    assert.deepEqual(scanTextForSecrets('SUPABASE_SERVICE_ROLE_KEY='), []);
    assert.deepEqual(scanTextForSecrets('Nunca use service_role no frontend.'), []);
});

test('aceita referências do GitHub Actions ao secret store sem aceitar valor literal', () => {
    assert.deepEqual(scanTextForSecrets('RADAR_SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.RADAR_SUPABASE_SERVICE_ROLE_KEY }}'), []);
    assert.deepEqual(scanTextForSecrets('SUPABASE_DB_PASSWORD: ${{ secrets.SUPABASE_DB_PASSWORD }}'), []);
    assert.match(scanTextForSecrets('RADAR_SUPABASE_SERVICE_ROLE_KEY: valor-literal').join(' '), /service role/i);
});

test('detecta JWT legado com role service_role sem bloquear JWT anon', () => {
    assert.match(scanTextForSecrets(`const key = '${jwtWithRole('service_role')}';`, 'config.js').join(' '), /jwt service_role/i);
    assert.deepEqual(scanTextForSecrets(`const key = '${jwtWithRole('anon')}';`, 'config.js'), []);
});

test('recusa configuração publicada fora do modo local', () => {
    const localSource = `window.RADAR_PDDE_RUNTIME_INPUT = {
        dataMode: 'local',
        features: { supabaseRepositoryEnabled: false }
    };`;
    assert.deepEqual(validateRuntimeConfigSource(localSource), []);
    assert.match(validateRuntimeConfigSource(`window.RADAR_PDDE_RUNTIME_INPUT = {
        dataMode: 'supabase-production',
        features: { supabaseRepositoryEnabled: true }
    };`).join(' '), /modo local/i);
});

test('valida conjunto obrigatório de migrations', () => {
    assert.deepEqual(validateMigrationManifest(MIGRATIONS), []);
    assert.match(validateMigrationManifest(MIGRATIONS.slice(0, -1)).join(' '), /20260728182226_sme_access_governance\.sql/);
});

test('rejeita versões duplicadas e nomes inválidos mesmo com todas as migrations históricas presentes', () => {
    assert.match(validateMigrationManifest([...MIGRATIONS, '202607130001_different_sql.sql']).join(' '), /duplicada.*202607130001/);
    assert.match(validateMigrationManifest([...MIGRATIONS, 'migration_without_version.sql']).join(' '), /inválido.*migration_without_version/);
});

test('impede divergência entre a contagem documentada e o diretório de migrations', () => {
    const validRunbook = `
O conjunto versionado contém atualmente **25** migrations.
supabase migration list --remote
supabase db push --remote --dry-run
supabase db push --remote
`;
    assert.deepEqual(validateMigrationDocumentation(validRunbook, MIGRATIONS), []);
    assert.match(validateMigrationDocumentation(validRunbook.replace('**25**', '**10**'), MIGRATIONS).join(' '), /declara 10 migrations.*contém 25/i);
    assert.match(validateMigrationDocumentation(`${validRunbook}\nAplicar, nesta ordem:\n`, MIGRATIONS).join(' '), /segunda lista manual/i);
    assert.match(validateMigrationDocumentation(validRunbook.replace(/^supabase db push --remote$/m, ''), MIGRATIONS).join(' '), /histórico do CLI/i);
    assert.match(validateMigrationDocumentation(validRunbook.replaceAll('--remote', '--linked'), MIGRATIONS).join(' '), /histórico do CLI/i);
});

test('restringe a Data API ao schema public usado pelo RADAR', () => {
    assert.deepEqual(validateSupabaseApiSchemas('schemas = ["public"]'), []);
    assert.match(validateSupabaseApiSchemas('schemas = ["public", "graphql_public"]').join(' '), /somente o schema public/i);
});

test('contrato pós-aplicação acompanha a sequência completa do candidato antes de executar SQL', () => {
    const files = ['20261124000100_extend_bonification_correction.sql', '20261125064516_t5_granular_history_inventory.sql'];
    const before = "v_expected text[] := array['20261124000100'];";
    const after = "v_expected text[] := array['20261124000100','20261125064516'];";
    assert.deepEqual(validatePostApplyMigrationHistory(after, files), []);
    assert.match(validatePostApplyMigrationHistory(before, files).join(' '), /exatamente as 2 migrations/);
    assert.match(validatePostApplyMigrationHistory(after.replace('20261125064516', '20261124000100'), files).join(' '), /divergente/);
    assert.match(validatePostApplyMigrationHistory("v_expected text[] := array['20261125064516','20261124000100'];", files).join(' '), /divergente/);
});

test('preflight continua separado do histórico pós-aplicação estrito', () => {
    assert.match(validatePostApplyMigrationHistory('do $$ begin raise notice \'CAPABILITY_OK\'; end $$;', MIGRATIONS).join(' '),
        /não declara o histórico/);
});

test('reconciliação identifica versões e não ignora entradas inválidas no inventário SQL', () => {
    const files = ['20261203193122_pdde_operational_evidence.sql', '20261203194118_pdde_evidence_nullable_program.sql'];
    const sql = "v_expected text[] := array['20261203193122','20261205013707'];";
    const finding = validatePostApplyMigrationHistory(sql, files).join(' ');
    assert.match(finding, /ausentes.*20261203194118/i);
    assert.match(finding, /inesperadas.*20261205013707/i);
    const invalid = "v_expected text[] := array['20261203193122','20261203194118',NULL];";
    assert.match(validatePostApplyMigrationHistory(invalid, files).join(' '), /inválid/i);
    assert.match(validatePostApplyMigrationHistory(invalid.replace('NULL', "'not_a_version'"), files).join(' '), /inválid/i);
});

test('separa preflight não destrutivo de aplicação remota confirmada', () => {
    const preflight = `
on:
  workflow_dispatch:
npx --no-install supabase migration list --linked
npx --no-install supabase db push --linked --dry-run
npx --no-install supabase db query --linked --file supabase/verification/remote-preflight.sql
`;
    const postApply = `
on:
  workflow_dispatch:
APLICAR_25_MIGRATIONS_EM_AMBIENTE_DESCARTAVEL
npx --no-install supabase db push --linked --dry-run
npx --no-install supabase db push --linked --yes
remote-post-apply.sql
supabase db lint
supabase test db
supabase gen types
supabase db advisors
supabase functions deploy team-account-management
`;
    assert.deepEqual(validateRemoteWorkflowContracts(preflight, postApply), []);
    assert.match(validateRemoteWorkflowContracts(`${preflight}\nnpx --no-install supabase db push --linked`, postApply).join(' '), /estritamente não destrutivo/i);
    assert.match(validateRemoteWorkflowContracts(preflight, postApply.replace('supabase db push --linked --yes', 'supabase db push --linked --yes --include-seed')).join(' '), /seed local/i);
    assert.match(validateRemoteWorkflowContracts(preflight.replace('  workflow_dispatch:', '  push:'), postApply).join(' '), /somente acionamento manual/i);
});

test('mantém cada verificação SQL compatível com a execução preparada do CLI', () => {
    const preflight = `-- comentário
do $$
begin
  raise notice 'CAPABILITY_OK';
end
$$;`;
    const postApply = `-- comentário
do $$
begin
  raise notice 'MIGRATION_OK';
end
$$;`;
    assert.deepEqual(validateRemoteVerificationSql(preflight, postApply), []);
    assert.match(validateRemoteVerificationSql(`${preflight}\nselect 1;`, postApply).join(' '), /único bloco executável/i);
});

test('exige build versionado e Build Output API isolada na Vercel', () => {
    const packageSource = JSON.stringify({ scripts: { 'build:vercel': 'node scripts/build-vercel.mjs' } });
    const vercelSource = JSON.stringify({
        buildCommand: 'node scripts/build-vercel.mjs && node scripts/build-vercel-output.mjs'
    });
    assert.deepEqual(validateVercelBuildContract(vercelSource, packageSource), []);
    const invalidSource = JSON.stringify({
        buildCommand: 'node scripts/build-vercel.mjs',
        outputDirectory: 'dist'
    });
    assert.match(
        validateVercelBuildContract(invalidSource, packageSource).join(' '),
        /Build Output API|outputDirectory/i
    );
});

test('exige todos os artefatos e comandos de bootstrap remoto', () => {
    assert.deepEqual(validateReadinessArtifacts(ARTIFACTS), []);
    assert.match(validateReadinessArtifacts(ARTIFACTS.slice(1)).join(' '), /config\.runtime\.js/);

    const packageSource = JSON.stringify({
        scripts: {
            'bootstrap:supabase:validate': 'node scripts/bootstrap-supabase-remote.mjs validate',
            'bootstrap:supabase:plan': 'node scripts/bootstrap-supabase-remote.mjs plan',
            'bootstrap:supabase:import': 'node scripts/bootstrap-supabase-remote.mjs import',
            'bootstrap:supabase:reconcile': 'node scripts/bootstrap-supabase-remote.mjs reconcile',
            'bootstrap:supabase:admin': 'node scripts/bootstrap-remote-admin.mjs',
            'snapshot:export:local': 'node scripts/export-local-snapshot.mjs'
        }
    });
    assert.deepEqual(validateRemoteBootstrapCommands(packageSource), []);
    assert.match(validateRemoteBootstrapCommands(JSON.stringify({ scripts: {} })).join(' '), /bootstrap:supabase:validate/);
});
