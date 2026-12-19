/** True when a request never reached the server (offline, DNS, CORS, server down). */
export function isNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  const msg = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : '';
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(msg);
}

export const NETWORK_MESSAGE =
  "Can't reach the database. Check your internet connection, or try again in a moment.";
