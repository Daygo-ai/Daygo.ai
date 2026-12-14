// Admin login throttling (security finding 6). If the attempt counter can't
// be reached, NEW logins are refused with a retryable error — an outage must
// not switch off brute-force protection. Existing sessions are checked by
// signature alone (isAuthed) and never touch the counter, so they keep working.
export const MAX_ATTEMPTS = 8;
export const WINDOW_SECONDS = 15 * 60;

export type LoginGate = { ok: true } | { ok: false; error: string; retryable: boolean };

export async function checkLoginThrottle(
  increment: (key: string, windowSeconds: number) => Promise<{ data: unknown; error: unknown }>,
  ip: string,
): Promise<LoginGate> {
  let res: { data: unknown; error: unknown };
  try {
    res = await increment(`admin-login:${ip}`, WINDOW_SECONDS);
  } catch (e) {
    res = { data: null, error: e };
  }
  if (res.error || typeof res.data !== "number") {
    return { ok: false, retryable: true, error: "Login is temporarily unavailable. Try again in a minute." };
  }
  if (res.data > MAX_ATTEMPTS) return { ok: false, retryable: false, error: "Too many attempts. Try again in 15 minutes." };
  return { ok: true };
}
