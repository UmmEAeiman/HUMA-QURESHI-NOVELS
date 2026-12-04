/**
 * Minimal KV layer replacing @vercel/kv (used only by /api/live-users).
 *
 * On Cloudflare Workers it uses the LIVE_USERS KV namespace binding
 * (see wrangler.jsonc). Outside Workers (local `next dev`, build time)
 * it falls back to an in-memory map so nothing breaks.
 */

type KVNamespaceLike = {
  list(options: { prefix: string }): Promise<{ keys: { name: string }[] }>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  get(key: string): Promise<string | null>;
};

const memory = new Map<string, { value: string; expiresAt: number }>();

function memoryGet(key: string): string | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

async function getBinding(): Promise<KVNamespaceLike | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext();
    const binding = (ctx.env as Record<string, unknown>).LIVE_USERS;
    return (binding as KVNamespaceLike) ?? null;
  } catch {
    return null;
  }
}

export const kv = {
  async get(key: string): Promise<string | null> {
    const binding = await getBinding();
    if (binding) {
      return binding.get(key);
    }
    return memoryGet(key);
  },

  async keys(pattern: string): Promise<string[]> {
    // @vercel/kv takes a glob pattern ("live_users:*"); Cloudflare KV
    // list() takes a plain prefix, so strip the trailing "*".
    const prefix = pattern.endsWith("*") ? pattern.slice(0, -1) : pattern;
    const binding = await getBinding();
    if (binding) {
      const result = await binding.list({ prefix });
      return result.keys.map((k) => k.name);
    }
    const now = Date.now();
    return [...memory.entries()]
      .filter(([key, entry]) => key.startsWith(prefix) && entry.expiresAt >= now)
      .map(([key]) => key);
  },

  async set(key: string, value: string | number, options?: { ex?: number }): Promise<void> {
    const binding = await getBinding();
    if (binding) {
      await binding.put(key, String(value), {
        expirationTtl: options?.ex,
      });
      return;
    }
    memory.set(key, {
      value: String(value),
      expiresAt: Date.now() + (options?.ex ?? 24 * 60 * 60) * 1000,
    });
  },

  async incr(key: string): Promise<number> {
    const binding = await getBinding();
    if (binding) {
      const current = Number((await binding.get(key)) || 0);
      const next = current + 1;
      await binding.put(key, String(next));
      return next;
    }
    const next = Number(memoryGet(key) || 0) + 1;
    memory.set(key, { value: String(next), expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
    return next;
  },
};
