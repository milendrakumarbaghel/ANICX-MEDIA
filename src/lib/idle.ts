/**
 * Runs `callback` when the browser is idle (or soon, at most `timeout` ms).
 * Safari has no requestIdleCallback, so it falls back to a short timeout.
 * Returns a cancel function.
 */
export function onIdle(callback: () => void, timeout = 1200): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(callback, { timeout })
    return () => window.cancelIdleCallback(handle)
  }
  const handle = setTimeout(callback, 200)
  return () => clearTimeout(handle)
}
