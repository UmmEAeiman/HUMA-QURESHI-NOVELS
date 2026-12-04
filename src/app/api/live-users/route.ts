import { NextResponse, type NextRequest } from "next/server";
import { kv } from "@/lib/kv";

// Live-visitor counter with minimal Cloudflare KV usage (free tier:
// 1,000 writes/day and 1,000 lists/day across the account).
//
// - POST (heartbeat): reads the visitor key first and only writes when
//   the visitor is new or their last heartbeat is older than 5 minutes.
//   At most one write per visitor per 5 minutes.
// - GET: serves a cached count key (one read). The expensive KV list
//   runs at most once per minute, followed by two small writes
//   (count + timestamp).

const KEY_PREFIX = "live_users:";
const COUNT_KEY = "live_users:count";
const COUNT_TS_KEY = "live_users:count_ts";
const TTL_SECONDS = 15 * 60; // visitor counts as "live" for 15 minutes
const HEARTBEAT_MIN_GAP_MS = 5 * 60 * 1000;
const COUNT_REFRESH_MS = 60 * 1000;

export const dynamic = "force-dynamic";

async function refreshCount(): Promise<number> {
  const keys = await kv.keys(`${KEY_PREFIX}*`);
  const ids = keys
    .map((k: string) => k.slice(KEY_PREFIX.length))
    .filter((id: string) => id && id !== "count" && id !== "count_ts");
  const count = ids.length;
  await kv.set(COUNT_KEY, count, { ex: TTL_SECONDS });
  await kv.set(COUNT_TS_KEY, Date.now(), { ex: TTL_SECONDS });
  return count;
}

export async function GET() {
  if (process.env.NODE_ENV !== "production") {
    return NextResponse.json({ liveUsers: 0, simulated: true });
  }
  const tsRaw = await kv.get(COUNT_TS_KEY);
  const ts = Number(tsRaw || 0);
  if (ts && Date.now() - ts < COUNT_REFRESH_MS) {
    const count = Number((await kv.get(COUNT_KEY)) || 0);
    return NextResponse.json({ liveUsers: count });
  }
  const count = await refreshCount();
  return NextResponse.json({ liveUsers: count });
}

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "production") {
    return NextResponse.json({ ok: true, simulated: true });
  }
  const body = await req.json().catch(() => ({ visitorId: "" as string }));
  const visitorId = String(body?.visitorId || "").trim();
  if (!visitorId) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const key = KEY_PREFIX + visitorId;
  const existing = await kv.get(key);
  const lastSeen = Number(existing || 0);
  if (lastSeen && Date.now() - lastSeen < HEARTBEAT_MIN_GAP_MS) {
    return NextResponse.json({ ok: true, throttled: true });
  }
  await kv.set(key, Date.now(), { ex: TTL_SECONDS });
  return NextResponse.json({ ok: true });
}
