const SECRET = /\d{6,}:[A-Za-z0-9_-]{30,}/g;
const redact = (text) => String(text).replace(SECRET, '[REDACTED]');

function serialize(value) {
  if (value instanceof Error) {
    return { name: value.name, message: redact(value.message), stack: redact(value.stack ?? '') };
  }
  return typeof value === 'string' ? redact(value) : value;
}

function write(level, message, meta = {}) {
  const entry = { time: new Date().toISOString(), level, message };
  for (const [key, value] of Object.entries(meta)) entry[key] = serialize(value);
  (level === 'error' ? process.stderr : process.stdout).write(`${JSON.stringify(entry)}\n`);
}

export const logger = {
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta),
};
