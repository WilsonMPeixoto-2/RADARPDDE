'use strict';

const SUPPORTED_PROFILES = Object.freeze([
  'controller',
  'federal_assistant',
  'inventory',
  'sme_management',
  'technical_admin'
]);
const WRITE_PROFILES = Object.freeze([
  'controller',
  'federal_assistant'
]);
const ALLOWED_READ_RPC_PATHS = Object.freeze(new Set([
  '/rest/v1/rpc/current_app_role',
  '/rest/v1/rpc/read_operational_context',
  '/rest/v1/rpc/read_operational_context_json',
  '/rest/v1/rpc/read_school_operational_context'
]));

function text(value) {
  return value == null ? '' : String(value).trim();
}

function validateAccountsDocument(document, options = {}) {
  const accounts = Array.isArray(document)
    ? document
    : (Array.isArray(document?.accounts) ? document.accounts : []);
  const errors = [];
  const normalized = [];
  const seenProfiles = new Set();
  const seenEmails = new Set();
  const writeProfiles = [];
  const requireWrite = options.requireWrite === true;

  if (accounts.length < 1 || accounts.length > SUPPORTED_PROFILES.length) {
    errors.push(`São aceitas de 1 a ${SUPPORTED_PROFILES.length} contas reais, uma por perfil.`);
  }

  for (const account of accounts) {
    const profileId = text(account?.profileId);
    const email = text(account?.email).toLowerCase();
    const password = text(account?.password);
    const allowWrite = account?.allowWrite === true;

    if (!SUPPORTED_PROFILES.includes(profileId)) {
      errors.push(`Perfil inválido: ${profileId || '(vazio)'}.`);
      continue;
    }
    if (seenProfiles.has(profileId)) {
      errors.push(`Perfil duplicado: ${profileId}.`);
    }
    seenProfiles.add(profileId);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push(`E-mail inválido para ${profileId}.`);
    }
    if (seenEmails.has(email)) {
      errors.push(`E-mail duplicado para ${profileId}.`);
    }
    seenEmails.add(email);

    if (!password) {
      errors.push(`Senha ausente para ${profileId}.`);
    }

    if (allowWrite) {
      if (!WRITE_PROFILES.includes(profileId)) {
        errors.push(`O perfil ${profileId} não pode ser escolhido para o ciclo reversível de escrita.`);
      } else {
        writeProfiles.push(profileId);
      }
    }

    normalized.push(Object.freeze({ profileId, email, password, allowWrite }));
  }

  if (writeProfiles.length > 1) {
    errors.push('Apenas uma conta deve executar o ciclo reversível de escrita em cada execução.');
  }
  if (requireWrite && writeProfiles.length !== 1) {
    errors.push('É exigida exatamente uma conta Controlador ou Assistente com allowWrite=true.');
  }

  return Object.freeze({
    ok: errors.length === 0,
    errors: Object.freeze(errors),
    accounts: Object.freeze(normalized)
  });
}

function isSuspiciousMutationRequest(method, rawUrl) {
  const normalizedMethod = text(method).toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(normalizedMethod)) return false;
  if (normalizedMethod !== 'POST') return true;

  let pathname = '';
  try {
    pathname = new URL(rawUrl).pathname;
  } catch (_error) {
    pathname = text(rawUrl).split('?')[0];
  }

  if (['/auth/v1/token', '/auth/v1/logout'].includes(pathname)) return false;
  return !ALLOWED_READ_RPC_PATHS.has(pathname);
}

function sanitizeObservedError(value) {
  // Erros do produto podem conter IDs, valores e texto documental além de e-mail/JWT.
  // O monitor público conserva somente categorias estáveis, nunca a mensagem original.
  const knownCode = text(value).match(/\b(?:NETWORK_UNAVAILABLE|SESSION_EXPIRED|PERMISSION_DENIED|AUTHORIZATION_DENIED|AUTHORIZATION_UNAVAILABLE|AUTHORIZATION_INCONSISTENT|PROFILE_MISSING|USER_INACTIVE|MULTIPLE_ACTIVE_PROFILES|OPTIMISTIC_CONFLICT|VALIDATION_FAILED|TRANSACTION_FAILED|REMOTE_UNAVAILABLE|MISSING_REMOTE_CAPABILITY)\b/u)?.[0];
  return `${knownCode || 'BROWSER_ERROR'}: detalhes restritos omitidos do monitor público.`;
}

async function installReadOnlyGuard(page, mutations) {
  await page.route('**/*', async route => {
    const request = route.request();
    if (!isSuspiciousMutationRequest(request.method(), request.url())) {
      return route.continue();
    }
    const pathname = new URL(request.url()).pathname;
    const target = pathname.startsWith('/rest/v1/rpc/') ? '/rest/v1/rpc'
      : pathname.startsWith('/rest/v1/') ? '/rest/v1'
        : pathname.startsWith('/functions/v1/') ? '/functions/v1'
          : '[outro destino]';
    mutations.push(`${request.method()} ${target}`);
    return route.abort('blockedbyclient');
  });
}

module.exports = Object.freeze({
  SUPPORTED_PROFILES,
  WRITE_PROFILES,
  ALLOWED_READ_RPC_PATHS,
  validateAccountsDocument,
  isSuspiciousMutationRequest,
  installReadOnlyGuard,
  sanitizeObservedError
});
