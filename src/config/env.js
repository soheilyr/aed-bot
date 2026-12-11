import { z } from 'zod';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const optional = z.preprocess((v) => (v === '' ? undefined : v), z.string().url().optional());

const schema = z.object({
  BOT_TOKEN: z.string().regex(/^\d+:[A-Za-z0-9_-]{30,}$/, 'missing or malformed'),
  ADMIN_TELEGRAM_IDS: z
    .string()
    .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(z.string().regex(/^\d{1,20}$/, 'must be numeric IDs')).min(1, 'at least one ID is required')),
  DATABASE_URL: z.string().startsWith('file:', 'must start with file:').default('file:./data/bot.db'),
  SESSION_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  TIMEZONE: z
    .string()
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, 'unknown time zone')
    .default('Asia/Tehran'),
  PROXY_URL: optional,
});

export function loadConfig(source = process.env) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    // Report variable names only; never echo values.
    const problems = parsed.error.issues.map((i) => `${i.path[0]}: ${i.message}`).join('; ');
    throw new Error(`Invalid configuration -> ${problems}`);
  }
  const env = parsed.data;
  return {
    botToken: env.BOT_TOKEN,
    adminIds: new Set(env.ADMIN_TELEGRAM_IDS),
    databaseUrl: env.DATABASE_URL,
    sessionTtlMs: env.SESSION_TTL_MINUTES * 60_000,
    timezone: env.TIMEZONE,
    proxyUrl: env.PROXY_URL,
  };
}
