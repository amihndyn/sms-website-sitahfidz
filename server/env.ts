import crypto from 'node:crypto';

export interface SafeIntegrationStatus {
  databaseUrlConfigured: boolean;
  directUrlConfigured: boolean;
  sessionSecretConfigured: boolean;
  whatsappUrlConfigured: boolean;
  whatsappTokenConfigured: boolean;
  whatsappConfigured: boolean;
  whatsappUrlValid: boolean;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^169\.254\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /\.local$/i,
];

function nonEmpty(val?: string): boolean {
  return Boolean(val && val.trim().length > 0);
}

export function isSafeExternalHttpsUrl(rawUrl?: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname;
    if (!host) return false;
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) return false;
    return true;
  } catch {
    return false;
  }
}

export function isWhatsAppConfigured(): boolean {
  const url = process.env.WHATSAPP_API_URL?.trim();
  const token = process.env.WHATSAPP_API_TOKEN?.trim();
  return Boolean(url && token && isSafeExternalHttpsUrl(url));
}

export function getSafeIntegrationStatus(): SafeIntegrationStatus {
  const dbUrl = process.env.DATABASE_URL?.trim() ?? '';
  const directUrl = process.env.DIRECT_URL?.trim() ?? '';
  const whatsappUrl = process.env.WHATSAPP_API_URL?.trim() ?? '';
  const whatsappToken = process.env.WHATSAPP_API_TOKEN?.trim() ?? '';

  const databaseUrlConfigured =
    dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://');
  const directUrlConfigured =
    directUrl.startsWith('postgresql://') || directUrl.startsWith('postgres://');
  const sessionSecretConfigured = nonEmpty(process.env.SESSION_SECRET);
  const whatsappUrlConfigured = nonEmpty(whatsappUrl);
  const whatsappTokenConfigured = nonEmpty(whatsappToken);
  const whatsappUrlValid = whatsappUrlConfigured ? isSafeExternalHttpsUrl(whatsappUrl) : false;

  return {
    databaseUrlConfigured,
    directUrlConfigured,
    sessionSecretConfigured,
    whatsappUrlConfigured,
    whatsappTokenConfigured,
    whatsappConfigured: whatsappUrlConfigured && whatsappTokenConfigured && whatsappUrlValid,
    whatsappUrlValid,
  };
}

let cachedSessionSecret: string | null = null;

/**
 * Returns SESSION_SECRET from environment.
 * Falls back to a per-boot CSPRNG secret only when unset so local preview boots safely.
 */
export function getSessionSecret(): string {
  if (cachedSessionSecret) return cachedSessionSecret;
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length > 0) {
    cachedSessionSecret = fromEnv;
    return cachedSessionSecret;
  }
  cachedSessionSecret = crypto.randomBytes(32).toString('hex');
  return cachedSessionSecret;
}

/**
 * Logs concise startup configuration notices without exposing secrets or blocking startup.
 */
export function logStartupEnvSummary(): void {
  const st = getSafeIntegrationStatus();
  const missingRequired: string[] = [];
  if (!st.databaseUrlConfigured) missingRequired.push('DATABASE_URL');
  if (!st.directUrlConfigured) missingRequired.push('DIRECT_URL');
  if (!st.sessionSecretConfigured) missingRequired.push('SESSION_SECRET');

  if (missingRequired.length > 0) {
    console.warn(
      `[SIMTAHFIDZ] Variabel wajib produksi belum diatur: ${missingRequired.join(', ')}. Pastikan seluruhnya tersedia pada lingkungan produksi.`
    );
  }
  if (!st.whatsappConfigured) {
    console.info(
      '[SIMTAHFIDZ] Integrasi WhatsApp opsional belum aktif; sistem menggunakan notifikasi internal aplikasi.'
    );
  }
}
