(() => {
  const STORAGE_KEY = 'spoda-kelly-lab-v1';
  const money = (x, decimals = 0) => '₹' + Number(x || 0).toLocaleString('en-IN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  const pct = (x, digits = 1) => `${(100 * (Number.isFinite(x) ? x : 0)).toFixed(digits)}%`;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const safeNum = (v, fallback, lo, hi) => clamp(Number.isFinite(Number(v)) ? Number(v) : fallback, lo, hi);
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

  const defaultSingle = () => ({ id: uid(), kind: 'single', name: 'Single event', market: 'Mumbai Indians vs Chennai Super Kings', selection: 'Mumbai Indians win', bankroll: 100000, odds: 2, prob: 55 });
  const defaultDouble = () => ({ id: uid(), kind: 'double', name: 'Two-event portfolio', market1: 'Mumbai Indians vs Chennai Super Kings', market2: 'RCB vs Kolkata Knight Riders', selection1: 'Mumbai Indians win', selection2: 'RCB win', bankroll: 100000, odds1: 2, odds2: 2, prob1: 70, prob2: 70, mode: 'parallel', fixed1: 40, settled: 'win' });
  const defaultState = () => ({ portfolios: [defaultSingle(), defaultDouble()], sim: { bankroll: 100000, odds: 2, prob: 55, steps: 100, strategy: 'kelly' }, noteDismissed: false });
  let state;
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultState(); } catch { state = defaultState(); }
  if (!state.portfolios || !Array.isArray(state.portfolios)) state = defaultState();
  state.portfolios.forEach(p => {
    if (!p.id) p.id = uid();
    if (p.kind === 'double') Object.assign(p, { mode: p.mode || 'parallel', fixed1: p.fixed1 ?? 40, settled: p.settled || 'win', market1: p.market1 || 'Mumbai Indians vs Chennai Super Kings', market2: p.market2 || 'RCB vs Kolkata Knight Riders', selection1: p.selection1 || 'Mumbai Indians win', selection2: p.selection2 || 'RCB win' });
  });

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const portfolioList = $('#portfolio-list');
  let toastTimer;
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }
  const getP = (p, key, fallback, lo, hi) => safeNum(p[key], fallback, lo, hi);
  const singleKelly = (p, d) => Math.max(0, Math.min(1, (p * d - 1) / (d - 1)));
  const logGrowth = (p, d, f) => (p > 0 ? p * Math.log(Math.max(1e-12, 1 + f * (d - 1))) : 0) + (p < 1 ? (1 - p) * Math.log(Math.max(1e-12, 1 - f)) : 0);
  const stateWealth = (f1, f2, d1, d2, win1, win2) => 1 + f1 * (win1 ? d1 - 1 : -1) + f2 * (win2 ? d2 - 1 : -1);

  // A deterministic, grid-seeded refinement of the concave expected-log objective.
  // Comparing boundaries and the zero-stake point keeps the solution valid at corners.
  function optimizeTwo(p1, d1, p2, d2, f1Fixed = null) {
    const objective = (f1, f2) => {
      if (f1 < -1e-10 || f2 < -1e-10 || f1 + f2 > 1 + 1e-10) return -Infinity;
      let v = 0;
      for (const [w1, a] of [[true, p1], [false, 1 - p1]]) for (const [w2, b] of [[true, p2], [false, 1 - p2]]) {
        const prob = a * b;
        if (prob > 0) {
          const wealth = stateWealth(f1, f2, d1, d2, w1, w2);
          if (wealth <= 0) return -Infinity;
          v += prob * Math.log(wealth);
        }
      }
      return v;
    };
    if (f1Fixed !== null) {
      const f1 = clamp(f1Fixed, 0, 1), max2 = 1 - f1, n = 120;
      let best = { x: 0, value: objective(f1, 0) };
      for (let i = 0; i <= n; i++) { const x = max2 * i / n, v = objective(f1, x); if (v > best.value) best = { x, value: v }; }
      let step = max2 / n;
      for (let k = 0; k < 8; k++) { const center = best.x; step /= 5; for (let i = -5; i <= 5; i++) { const x = clamp(center + i * step, 0, max2), v = objective(f1, x); if (v > best.value) best = { x, value: v }; } }
      return { f1, f2: best.x, objective: best.value };
    }
    let best = { f1: 0, f2: 0, objective: objective(0, 0) };
    const n = 64;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const f1 = i / n, f2 = j / n, v = objective(f1, f2);
      if (v > best.objective) best = { f1, f2, objective: v };
    }
    let step = 1 / n;
    for (let k = 0; k < 8; k++) {
      const center = { f1: best.f1, f2: best.f2 }; step /= 5;
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
        const f1 = clamp(center.f1 + i * step, 0, 1), f2 = clamp(center.f2 + j * step, 0, 1);
        if (f1 + f2 > 1 + 1e-12) continue;
        const v = objective(f1, f2); if (v > best.objective) best = { f1, f2, objective: v };
      }
    }
    return best;
  }

  function cardInput(label, key, value, options = {}) {
    const { min = 0, max = 100, step = 1, prefix = '', suffix = '', placeholder = '' } = options;
    return `<label class="field">${label}<span class="input-with-prefix">${prefix ? `<span>${prefix}</span>` : ''}<input type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${escapeHtml(value)}" data-key="${key}" placeholder="${placeholder}" ${prefix ? 'style="padding-left:19px"' : ''}>${suffix ? `<i class="input-suffix">${suffix}</i>` : ''}</span></label>`;
  }
  function eventFields(p, which, title) {
    const num = which === 1 ? '1' : '2';
    const market = p[`market${num}`] || (which === 1 ? 'Mumbai Indians vs Chennai Super Kings' : 'RCB vs Kolkata Knight Riders');
    const selection = p[`selection${num}`] || (which === 1 ? 'Mumbai Indians win' : 'RCB win');
    return `<div class="event-block"><div class="event-head"><span class="event-num">${num}</span><b>${title}</b><small>Independent binary event</small></div><div class="field-grid">${cardInput('Decimal odds', `odds${num}`, getP(p, `odds${num}`, 2, 1.01, 100), { min: 1.01, max: 100, step: .01 })}${cardInput('Your probability', `prob${num}`, getP(p, `prob${num}`, 70, 0, 100), { min: 0, max: 100, step: .1, suffix: '%' })}<label class="field">Bet selection<input type="text" data-key="selection${num}" value="${escapeHtml(selection)}" maxlength="50"></label></div><div class="event-subline"><span class="match-dot"></span><input type="text" data-key="market${num}" value="${escapeHtml(market)}" maxlength="70" aria-label="Match name"></div></div>`;
  }
  function renderCard(p, i) {
    const isSingle = p.kind === 'single';
    const label = p.name || (isSingle ? 'Single event' : 'Two-event portfolio');
    const header = `<div class="card-header"><div class="card-title-left"><span class="card-index">${String(i + 1).padStart(2, '0')}</span><span class="card-name">${escapeHtml(label)}</span><span class="type-badge ${isSingle ? '' : 'double'}">${isSingle ? 'SINGLE EVENT' : 'TWO EVENTS'}</span></div><div class="card-tools"><button class="icon-button recalc" title="Recalculate this example" aria-label="Recalculate ${escapeHtml(label)}">↻</button><button class="icon-button duplicate" title="Duplicate this example" aria-label="Duplicate ${escapeHtml(label)}">▢</button><button class="icon-button delete" title="Delete this example" aria-label="Delete ${escapeHtml(label)}">×</button></div></div>`;
    const bankroll = cardInput('Starting bankroll', 'bankroll', getP(p, 'bankroll', 100000, 1, 1e12), { min: 1, max: 1e12, step: 1000, prefix: '₹' });
    let inputs;
    if (isSingle) {
      inputs = `<div class="card-context"><span class="match-chip"><i></i>${escapeHtml(p.market || 'Cricket match')}</span><span>Hold to settlement · binary result</span></div><div class="event-block single-event-block"><div class="event-head"><span class="event-num">1</span><b>Match outcome</b><small>One win / loss</small></div><div class="field-grid single-fields">${cardInput('Decimal odds', 'odds', getP(p, 'odds', 2, 1.01, 100), { min: 1.01, max: 100, step: .01 })}${cardInput('Your probability', 'prob', getP(p, 'prob', 55, 0, 100), { min: 0, max: 100, step: .1, suffix: '%' })}<label class="field">Bet selection<input type="text" data-key="selection" value="${escapeHtml(p.selection || 'Team win')}" maxlength="50"></label>${bankroll}</div><div class="event-subline"><span class="match-dot"></span><input type="text" data-key="market" value="${escapeHtml(p.market || 'Cricket match')}" maxlength="70" aria-label="Match name"></div></div>`;
    } else {
      const mode = p.mode || 'parallel';
      const modeText = mode === 'parallel' ? 'Choose both stakes together from the same starting bankroll.' : mode === 'staggered' ? 'Event 1 is already open. Size event 2 while event 1 is still unsettled.' : 'Event 1 is settled. Size event 2 from the updated bankroll.';
      inputs = `<div class="card-context"><span class="match-chip"><i></i>Two-event example</span><span>Assumption: independent outcomes</span></div><div class="double-fields">${eventFields(p, 1, 'Event one')}${eventFields(p, 2, 'Event two')}</div><div class="timing-row"><label class="timing-control">Entry timing<select data-key="mode"><option value="parallel" ${mode === 'parallel' ? 'selected' : ''}>Parallel · both open</option><option value="staggered" ${mode === 'staggered' ? 'selected' : ''}>Staggered · first still open</option><option value="sequential" ${mode === 'sequential' ? 'selected' : ''}>Sequential · first settled</option></select></label>${bankroll}${mode === 'staggered' ? `<label class="timing-control fixed-stake">Accepted event 1 stake <span class="input-with-prefix"><input type="number" min="0" max="100" step="0.1" value="${getP(p, 'fixed1', 40, 0, 100)}" data-key="fixed1"><i class="input-suffix">%</i></span></label>` : ''}${mode === 'sequential' ? `<label class="timing-control fixed-stake">Settled event 1 outcome<select data-key="settled"><option value="win" ${p.settled !== 'loss' ? 'selected' : ''}>Win</option><option value="loss" ${p.settled === 'loss' ? 'selected' : ''}>Loss</option></select></label><label class="timing-control fixed-stake">Accepted event 1 stake <span class="input-with-prefix"><input type="number" min="0" max="100" step="0.1" value="${getP(p, 'fixed1', 40, 0, 100)}" data-key="fixed1"><i class="input-suffix">%</i></span></label>` : ''}<div class="mode-helper">${modeText}</div></div>`;
    }
    return `<article class="portfolio-card" data-id="${escapeHtml(p.id)}">${header}<div class="card-body"><div class="card-inputs">${inputs}</div><div class="result-panel ${isSingle ? 'single-result' : ''}" data-result></div></div></article>`;
  }
  function renderCards() {
    portfolioList.innerHTML = state.portfolios.map(renderCard).join('');
    $('#portfolio-count').textContent = String(state.portfolios.length).padStart(2, '0');
    $$('.result-panel', portfolioList).forEach((el, i) => updateCardResult(state.portfolios[i], el));
    $('#dismiss-note').closest('.workspace-note').classList.toggle('hidden', !!state.noteDismissed);
  }

  function outcomeGrid(p1, p2, f1, f2, d1, d2, bank) {
    return [
      { name: 'WIN / WIN', prob: p1 * p2, win1: true, win2: true },
      { name: 'WIN / LOSS', prob: p1 * (1 - p2), win1: true, win2: false },
      { name: 'LOSS / WIN', prob: (1 - p1) * p2, win1: false, win2: true },
      { name: 'LOSS / LOSS', prob: (1 - p1) * (1 - p2), win1: false, win2: false }
    ].map(s => ({ ...s, wealth: bank * stateWealth(f1, f2, d1, d2, s.win1, s.win2) }));
  }
  function singleResult(p) {
    const bank = getP(p, 'bankroll', 100000, 1, 1e12), d = getP(p, 'odds', 2, 1.01, 100), prob = getP(p, 'prob', 55, 0, 100) / 100;
    const f = singleKelly(prob, d), stake = bank * f, edge = prob * d - 1, growth = logGrowth(prob, d, f);
    return `<div class="result-kicker">KELLY RECOMMENDATION</div><div class="result-number">${pct(f)} <span>OF BANKROLL</span></div><div class="result-caption">${money(stake)} suggested stake</div><div class="result-divider"></div><div class="result-stat-row"><span>Expected return on stake</span><b>${pct(edge)}</b></div><div class="result-stat-row"><span>Expected log growth / bet</span><b>${growth.toFixed(4)}</b></div><div class="result-stat-row"><span>Break-even probability</span><b>${pct(1 / d)}</b></div><div class="result-foot">${f > 0 ? 'Positive estimated edge. Full Kelly uses your probability as given.' : 'No positive edge at these inputs. Kelly recommends no bet.'}</div>`;
  }
  function doubleResult(p) {
    const bank = getP(p, 'bankroll', 100000, 1, 1e12), d1 = getP(p, 'odds1', 2, 1.01, 100), d2 = getP(p, 'odds2', 2, 1.01, 100), p1 = getP(p, 'prob1', 70, 0, 100) / 100, p2 = getP(p, 'prob2', 70, 0, 100) / 100;
    const mode = p.mode || 'parallel';
    if (mode === 'sequential') {
      const f1 = getP(p, 'fixed1', 40, 0, 100) / 100, win = p.settled !== 'loss';
      const updated = bank * (win ? 1 + f1 * (d1 - 1) : 1 - f1), f2 = singleKelly(p2, d2), stake = updated * f2;
      const edge = p2 * d2 - 1, growth = logGrowth(p2, d2, f2);
      return `<div class="result-kicker">NEXT BET · AFTER SETTLEMENT</div><div class="result-number">${pct(f2)} <span>OF UPDATED CASH</span></div><div class="result-caption">${money(stake)} event 2 stake · bankroll now ${money(updated)}</div><div class="result-divider"></div><div class="result-stat-row"><span>Event 1 result</span><b>${win ? 'WIN' : 'LOSS'}</b></div><div class="result-stat-row"><span>Event 1 stake</span><b>${pct(f1)} of start</b></div><div class="result-stat-row"><span>Event 2 expected return</span><b>${pct(edge)}</b></div><div class="result-foot">After settlement, event 2 is the familiar single-event Kelly problem. Event 1's probability no longer sizes the next bet.</div>`;
    }
    let f1, f2;
    if (mode === 'staggered') {
      f1 = getP(p, 'fixed1', 40, 0, 100) / 100;
      const optimized = optimizeTwo(p1, d1, p2, d2, f1); f2 = optimized.f2;
    } else {
      const optimized = optimizeTwo(p1, d1, p2, d2); f1 = optimized.f1; f2 = optimized.f2;
    }
    const states = outcomeGrid(p1, p2, f1, f2, d1, d2, bank);
    const total = f1 + f2, objective = states.reduce((sum, s) => sum + (s.prob > 0 ? s.prob * Math.log(s.wealth / bank) : 0), 0);
    const kicker = mode === 'staggered' ? 'OPTIMAL NEW STAKE · EVENT 2' : 'JOINT PORTFOLIO OPTIMUM';
    const title = mode === 'staggered' ? `${pct(f2)} <span>ADDITIONAL</span>` : `${pct(f1)} <span>+</span> ${pct(f2)}`;
    const caption = mode === 'staggered' ? `${money(bank * f2)} new stake · event 1 stays open` : `${money(bank * f1)} on event 1 · ${money(bank * f2)} on event 2`;
    return `<div class="result-kicker">${kicker}</div><div class="result-number">${title}</div><div class="result-caption">${caption}</div><div class="result-divider"></div><div class="result-stat-row"><span>Total bankroll committed</span><b>${pct(total)}</b></div><div class="result-stat-row"><span>Expected log growth</span><b>${objective.toFixed(4)}</b></div><div class="state-mini-grid">${states.map(s => `<div class="state-mini ${s.name === 'LOSS / LOSS' ? 'loss' : ''}"><span>${s.name} · ${pct(s.prob, 0)}</span><b>${money(s.wealth)}</b></div>`).join('')}</div><div class="result-foot">${mode === 'parallel' ? 'One vector of stakes maximizes expected log wealth across all four joint outcomes.' : 'The first position is already committed; the solver sizes only the new stake.'}</div>`;
  }
  function updateCardResult(p, target) {
    if (!target) target = $(`.portfolio-card[data-id="${CSS.escape(p.id)}"] [data-result]`);
    if (!target) return;
    target.innerHTML = p.kind === 'single' ? singleResult(p) : doubleResult(p);
  }
  function findCard(el) { return state.portfolios.find(p => p.id === el.closest('.portfolio-card')?.dataset.id); }
  portfolioList.addEventListener('input', e => {
    const input = e.target.closest('[data-key]'); if (!input) return;
    const cardEl = input.closest('.portfolio-card'), p = findCard(input); if (!p) return;
    const key = input.dataset.key;
    if (input.type === 'number') { const raw = input.value === '' ? 0 : Number(input.value); p[key] = Number.isFinite(raw) ? raw : p[key]; }
    else p[key] = input.value;
    save(); updateCardResult(p, $('[data-result]', cardEl));
  });
  portfolioList.addEventListener('change', e => {
    const input = e.target.closest('[data-key]'); if (!input) return;
    const p = findCard(input), cardEl = input.closest('.portfolio-card'); if (!p) return;
    const key = input.dataset.key;
    if (input.tagName === 'SELECT') p[key] = input.value;
    if (input.type === 'number') { const bounds = input; p[key] = safeNum(input.value, 0, Number(bounds.min || 0), Number(bounds.max || 1e12)); input.value = p[key]; }
    save();
    if (key === 'mode') renderCards(); else updateCardResult(p, $('[data-result]', cardEl));
  });
  portfolioList.addEventListener('click', e => {
    const cardEl = e.target.closest('.portfolio-card'); if (!cardEl) return;
    const p = findCard(cardEl), i = state.portfolios.findIndex(x => x.id === p?.id); if (!p) return;
    if (e.target.closest('.delete')) { state.portfolios.splice(i, 1); save(); renderCards(); toast('Calculation removed'); }
    else if (e.target.closest('.duplicate')) { const copy = { ...p, id: uid(), name: `${p.name || (p.kind === 'single' ? 'Single event' : 'Two-event portfolio')} copy` }; state.portfolios.splice(i + 1, 0, copy); save(); renderCards(); toast('Calculation duplicated'); }
    else if (e.target.closest('.recalc')) { updateCardResult(p, $('[data-result]', cardEl)); toast('Calculation refreshed'); }
  });

  $('#add-portfolio').addEventListener('click', () => $('#add-menu').classList.toggle('hidden'));
  $('#add-menu').addEventListener('click', e => {
    const button = e.target.closest('[data-add]'); if (!button) return;
    const p = button.dataset.add === 'single' ? defaultSingle() : defaultDouble(); state.portfolios.push(p); $('#add-menu').classList.add('hidden'); save(); renderCards(); toast('Example added'); setTimeout(() => $('.portfolio-card:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30);
  });
  $('#add-bottom').addEventListener('click', () => $('#add-portfolio').click());
  document.addEventListener('click', e => { if (!e.target.closest('.add-menu-wrap')) $('#add-menu').classList.add('hidden'); });
  $('#dismiss-note').addEventListener('click', () => { state.noteDismissed = true; save(); renderCards(); });
  $('#reset-workspace').addEventListener('click', () => { state = defaultState(); save(); renderCards(); applySimInputs(); runSimulation(); toast('Workspace restored to examples'); });
  $$('.nav-item').forEach(btn => btn.addEventListener('click', () => showPage(btn.dataset.page)));
  function showPage(name) {
    $$('.nav-item').forEach(b => { const active = b.dataset.page === name; b.classList.toggle('active', active); if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $$('.page').forEach(p => p.classList.toggle('active', p.id === `${name}-page`));
    $('#crumb-current').textContent = name === 'calculator' ? 'KELLY CALCULATOR' : 'GROWTH SIMULATOR';
    location.hash = name; if (name === 'simulation') setTimeout(drawCurrentChart, 40); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (location.hash === '#simulation') showPage('simulation');

  const strategyDef = (f, p, d) => [
    { key: 'kelly', name: 'Full Kelly', f, isKelly: true },
    { key: 'half', name: 'Half Kelly', f: f * .5 },
    { key: 'quarter', name: 'Quarter Kelly', f: f * .25 },
    { key: 'over', name: '1.5× Kelly (capped 98%)', f: Math.min(.98, f * 1.5) },
    { key: 'flat', name: 'No bet', f: 0 }
  ].map(s => ({ ...s, growth: logGrowth(p, d, s.f) }));
  let lastSimulation = null;
  const simInputs = () => ({ bankroll: safeNum($('#sim-bankroll').value, 100000, 1, 1e12), odds: safeNum($('#sim-odds').value, 2, 1.01, 100), prob: safeNum($('#sim-prob').value, 55, 0, 100) / 100, steps: safeNum($('#sim-steps').value, 100, 10, 500), strategy: $('#sim-strategy').value });
  function applySimInputs() { const s = state.sim || defaultState().sim; $('#sim-bankroll').value = s.bankroll ?? 100000; $('#sim-odds').value = s.odds ?? 2; $('#sim-prob').value = s.prob ?? 55; $('#sim-steps').value = s.steps ?? 100; $('#sim-strategy').value = s.strategy || 'kelly'; }
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  function runSimulation() {
    const s = simInputs(), fKelly = singleKelly(s.prob, s.odds), strategies = strategyDef(fKelly, s.prob, s.odds), runs = 500, rngNext = rng(204516 + Math.round(s.prob * 1000) + Math.round(s.odds * 100));
    const sums = Object.fromEntries(strategies.map(x => [x.key, new Array(s.steps + 1).fill(0)]));
    const endings = Object.fromEntries(strategies.map(x => [x.key, []]));
    const sample = Object.fromEntries(strategies.map(x => [x.key, []]));
    const ruin = Object.fromEntries(strategies.map(x => [x.key, 0]));
    for (let r = 0; r < runs; r++) {
      const selectedPath = r < 14;
      const wealth = Object.fromEntries(strategies.map(x => [x.key, 1]));
      const paths = selectedPath ? Object.fromEntries(strategies.map(x => [x.key, [1]])) : null;
      for (let t = 1; t <= s.steps; t++) {
        const win = rngNext() < s.prob;
        for (const st of strategies) {
          let factor = win ? 1 + st.f * (s.odds - 1) : 1 - st.f;
          factor = Math.max(1e-9, factor); wealth[st.key] *= factor; sums[st.key][t] += Math.log(wealth[st.key]);
          if (paths) paths[st.key].push(wealth[st.key]);
        }
      }
      for (const st of strategies) { endings[st.key].push(wealth[st.key]); if (wealth[st.key] < 1) ruin[st.key]++; if (paths) sample[st.key].push(paths[st.key]); }
    }
    for (const st of strategies) { endings[st.key].sort((a,b) => a-b); st.median = endings[st.key][Math.floor(runs / 2)] * s.bankroll; st.under = ruin[st.key] / runs; st.simGrowth = (sums[st.key][s.steps] / runs) / s.steps; st.meanLogs = sums[st.key].map(x => x / runs); }
    lastSimulation = { ...s, runs, strategies, sample, fKelly };
    $('#sim-hero-fraction').textContent = pct(fKelly);
    $('#chart-title').textContent = `${strategies.find(x => x.key === s.strategy)?.name || 'Full Kelly'} · sample paths`;
    $('#chart-step-end').textContent = String(s.steps);
    const selected = strategies.find(x => x.key === s.strategy) || strategies[0];
    $('#sim-summary').innerHTML = `<div class="sim-metric highlight"><span>THEORETICAL KELLY FRACTION</span><b>${pct(fKelly)}</b><small>optimal rate-of-growth stake</small></div><div class="sim-metric"><span>MEDIAN ENDING BANKROLL</span><b>${money(selected.median)}</b><small>${selected.name} · ${runs} paths</small></div><div class="sim-metric"><span>PATHS BELOW START</span><b>${pct(selected.under, 0)}</b><small>after ${s.steps} bets · selected strategy</small></div>`;
    $('#strategy-rows').innerHTML = strategies.map(st => `<tr class="${st.isKelly ? 'best' : ''}"><td>${st.name}${st.isKelly ? '<span class="kelly-tag">KELLY</span>' : ''}</td><td class="mono">${pct(st.f)}</td><td class="mono">${st.growth.toFixed(5)}</td><td class="mono">${st.simGrowth.toFixed(5)}</td><td class="mono">${money(st.median)}</td></tr>`).join('');
    save(); drawCurrentChart();
  }
  function drawCurrentChart() {
    if (!lastSimulation || !$('#simulation-page').classList.contains('active')) return;
    const canvas = $('#simulation-chart'), rect = canvas.getBoundingClientRect(), dpr = Math.max(1, window.devicePixelRatio || 1);
    if (!rect.width || !rect.height) return;
    canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height, pad = { l: 49, r: 12, t: 12, b: 27 }, pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const s = lastSimulation, selected = s.strategy, strat = s.strategies.find(x => x.key === selected) || s.strategies[0], paths = s.sample[selected] || [];
    const logs = paths.flat().map(Math.log).filter(Number.isFinite).concat(strat.meanLogs.map(x => x));
    let low = Math.min(-.2, ...logs), high = Math.max(.25, ...logs); if (high - low < .5) { low -= .25; high += .25; }
    low = Math.min(low, -0.08); high = Math.max(high, .12);
    const x = t => pad.l + (t / s.steps) * pw;
    const y = log => pad.t + (high - log) / (high - low) * ph;
    ctx.clearRect(0, 0, w, h);
    ctx.font = "9px 'DM Mono', monospace"; ctx.textBaseline = 'middle';
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const val = low + (high - low) * i / ticks, yy = y(val);
      ctx.strokeStyle = '#e8ece8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(w - pad.r, yy); ctx.stroke();
      ctx.fillStyle = '#899694'; const multiplier = Math.exp(val); const label = multiplier >= 100 ? `${Math.round(multiplier)}×` : multiplier >= 10 ? `${multiplier.toFixed(0)}×` : `${multiplier.toFixed(1)}×`; ctx.textAlign = 'right'; ctx.fillText(label, pad.l - 8, yy);
    }
    const zeroY = y(0); ctx.strokeStyle = '#c9d5d0'; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(pad.l, zeroY); ctx.lineTo(w-pad.r, zeroY); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(130,146,143,.27)'; ctx.lineWidth = 1;
    for (const path of paths) { ctx.beginPath(); path.forEach((wealth,i) => { const xx=x(i), yy=y(Math.log(Math.max(1e-12,wealth))); if (i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); }); ctx.stroke(); }
    const expected = strat.growth;
    ctx.strokeStyle = '#258b84'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i=0;i<=s.steps;i++){const xx=x(i), yy=y(expected*i);if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();
    ctx.fillStyle = '#879492'; ctx.textAlign='center'; ctx.fillText('0',x(0),h-11); ctx.fillText(String(Math.round(s.steps/2)),x(s.steps/2),h-11); ctx.fillText(String(s.steps),x(s.steps),h-11);
    ctx.save(); ctx.translate(12,pad.t+ph/2); ctx.rotate(-Math.PI/2); ctx.fillStyle='#8c9996';ctx.textAlign='center';ctx.fillText('BANKROLL MULTIPLE · LOG SCALE',0,0);ctx.restore();
  }
  ['sim-bankroll','sim-odds','sim-prob','sim-steps','sim-strategy'].forEach(id => $(`#${id}`).addEventListener('change', () => { const s=simInputs();state.sim={bankroll:s.bankroll,odds:s.odds,prob:s.prob*100,steps:s.steps,strategy:s.strategy};save();runSimulation(); }));
  $('#run-simulation').addEventListener('click', () => { runSimulation(); toast('500 paths simulated'); });
  window.addEventListener('resize', drawCurrentChart);
  applySimInputs(); renderCards(); runSimulation();
})();
