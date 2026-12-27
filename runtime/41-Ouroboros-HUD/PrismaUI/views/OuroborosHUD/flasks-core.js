/* Pure state reducer: no timers, invented charges, or game mutations. */
(function (root) {
  'use strict';
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function normalise(input) {
    if (!input || typeof input !== 'object') return null;
    const type = input.typeIndex, count = input.count, capacity = input.max_slots, percent = input.percent;
    if (!Number.isInteger(type) || type < 0 || type > 3 || !Number.isInteger(count) ||
        !Number.isInteger(capacity) || capacity < 0 || !Number.isFinite(percent)) return null;
    const n = clamp(count, 0, capacity), p = clamp(percent, 0, 1);
    return { type, count:n, capacity, progress:p, fill:capacity > 0 ? Math.min(1,(n + (n < capacity ? p : 0))/capacity) : 0, available:capacity > 0 && input.enabled !== false };
  }
  function step(previous, input, reset) {
    const next = normalise(input);
    if (!next) return null;
    const comparable = !reset && previous && previous.available && next.available && previous.capacity === next.capacity;
    return Object.assign(next, {
      used: !!(comparable && next.count < previous.count),
      refilled: !!(comparable && next.count > previous.count)
    });
  }
  const api = { normalise, step, clamp };
  root.OuroborosFlasks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
}(typeof window === 'undefined' ? globalThis : window));
