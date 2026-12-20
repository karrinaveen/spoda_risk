(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = engine;
  root.KellyEngine = engine;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const singleKelly = (p, d) => Math.max(0, Math.min(1, (p * d - 1) / (d - 1)));
  const logGrowth = (p, d, f) => (p > 0 ? p * Math.log(Math.max(1e-12, 1 + f * (d - 1))) : 0) + (p < 1 ? (1 - p) * Math.log(Math.max(1e-12, 1 - f)) : 0);
  const wealthForState = (events, fractions, mask) => 1 + events.reduce((sum, event, i) => sum + fractions[i] * ((mask & (1 << i)) ? event.d - 1 : -1), 0);

  // Grid-seeded refinement of the concave expected-log objective.
  // It handles two/three events, fixed open exposure, and simplex boundaries.
  function optimizePortfolio(events, fixed = []) {
    if (!Array.isArray(events) || events.length < 1 || events.length > 3) throw new RangeError('Portfolio optimization supports one to three events.');
    for (const event of events) {
      if (!event || !Number.isFinite(event.p) || event.p < 0 || event.p > 1) throw new RangeError('Event probabilities must be between zero and one.');
      if (!Number.isFinite(event.d) || event.d <= 1) throw new RangeError('Decimal odds must be greater than one.');
    }
    const nEvents = events.length, fractions = new Array(nEvents).fill(0), free = [];
    for (let i = 0; i < nEvents; i++) {
      if (Number.isFinite(fixed[i])) {
        if (fixed[i] < 0 || fixed[i] > 1) throw new RangeError('Fixed stake fractions must be between zero and one.');
        fractions[i] = fixed[i];
      } else free.push(i);
    }
    if (fractions.reduce((a, b) => a + b, 0) > 1 + 1e-12) throw new RangeError('Fixed stake fractions cannot exceed the bankroll.');
    const objective = candidate => {
      if (candidate.some(x => x < -1e-10) || candidate.reduce((a,b) => a+b, 0) > 1 + 1e-10) return -Infinity;
      let total = 0;
      for (let mask = 0; mask < (1 << nEvents); mask++) {
        let prob = 1;
        for (let i = 0; i < nEvents; i++) prob *= (mask & (1 << i)) ? events[i].p : 1 - events[i].p;
        if (prob <= 0) continue;
        const wealth = wealthForState(events, candidate, mask);
        if (wealth <= 0) return -Infinity;
        total += prob * Math.log(wealth);
      }
      return total;
    };
    let best = { fractions: [...fractions], value: objective(fractions) };
    if (free.length === 1) {
      const index = free[0], available = Math.max(0, 1 - fractions.reduce((a,b)=>a+b,0)), n = 140;
      for (let i = 0; i <= n; i++) {
        const candidate = [...fractions]; candidate[index] = available * i / n;
        const value = objective(candidate); if (value > best.value) best = { fractions: candidate, value };
      }
      let step = available / n;
      for (let k = 0; k < 8; k++) {
        step /= 5; const center = best.fractions[index];
        for (let i = -5; i <= 5; i++) {
          const candidate = [...best.fractions]; candidate[index] = clamp(center + i * step, 0, available);
          const value = objective(candidate); if (value > best.value) best = { fractions: candidate, value };
        }
      }
      return { ...best, free };
    }
    if (free.length > 1) {
      const steps = nEvents === 3 ? 36 : 64;
      function enumerate(level, remaining, candidate) {
        if (level === free.length) { const value = objective(candidate); if (value > best.value) best = { fractions: [...candidate], value }; return; }
        const index = free[level];
        for (let i = 0; i <= remaining; i++) { candidate[index] = i / steps; enumerate(level + 1, remaining - i, candidate); }
      }
      enumerate(0, steps, [...fractions]);
      let step = 1 / steps;
      for (let k = 0; k < 8; k++) {
        step /= 4; const center = [...best.fractions];
        function refine(level, candidate) {
          if (level === free.length) { const value = objective(candidate); if (value > best.value) best = { fractions: [...candidate], value }; return; }
          const index = free[level];
          for (let i = -4; i <= 4; i++) { candidate[index] = clamp(center[index] + i * step, 0, 1); refine(level + 1, candidate); }
        }
        refine(0, [...center]);
      }
    }
    return { ...best, free };
  }

  return Object.freeze({ clamp, singleKelly, logGrowth, wealthForState, optimizePortfolio });
});
