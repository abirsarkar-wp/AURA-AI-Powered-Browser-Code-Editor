import { getCloudflareContext } from "@opennextjs/cloudflare";
import { auth } from "@/auth";

type RateLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

// Returns an error Response when the caller may not use the AI right now, otherwise null.
export async function aiGuard(): Promise<Response | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  // AI_LIMITER is the Workers rate-limit binding in wrangler.jsonc; absent outside Cloudflare, so allow.
  const limiter = (getCloudflareContext().env as { AI_LIMITER?: RateLimiter }).AI_LIMITER;
  if (limiter && !(await limiter.limit({ key: userId })).success) {
    return Response.json({ error: "Too many AI requests. Try again in a minute." }, { status: 429 });
  }
  return null;
}
