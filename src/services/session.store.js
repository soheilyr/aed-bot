/** Conversation sessions: one per user, persisted so a restart loses nothing. */
export function createSessionStore(prisma, ttlMs, now = () => Date.now()) {
  return {
    /** Returns { session } or { session: null, expired: boolean }. */
    async load(telegramId) {
      const row = await prisma.session.findUnique({ where: { telegramId } });
      if (!row) return { session: null, expired: false };
      if (row.expiresAt.getTime() <= now()) {
        await this.clear(telegramId);
        return { session: null, expired: true };
      }
      try {
        return { session: JSON.parse(row.data), expired: false };
      } catch {
        await this.clear(telegramId);
        return { session: null, expired: false };
      }
    },
    async save(telegramId, session) {
      const data = JSON.stringify(session);
      const expiresAt = new Date(now() + ttlMs);
      await prisma.session.upsert({
        where: { telegramId },
        create: { telegramId, data, expiresAt },
        update: { data, expiresAt },
      });
    },
    async clear(telegramId) {
      const { count } = await prisma.session.deleteMany({ where: { telegramId } });
      return count > 0;
    },
    /** Keeps expired rows for a day so the user can still be told their session timed out. */
    async cleanup() {
      const cutoff = new Date(now() - 86_400_000);
      const { count } = await prisma.session.deleteMany({ where: { expiresAt: { lte: cutoff } } });
      return count;
    },
  };
}
