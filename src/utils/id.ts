/**
 * Generates a collision-resistant Firestore-safe document ID
 * so concurrent users acting in the same millisecond never overwrite each other.
 */
export function generateUniqueId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${safePrefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${safePrefix}-${time}-${rand}`;
}
