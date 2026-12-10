// Scan result: overall score, weighted breakdown, layer scores, and (Faculty / Instructor only) the Reader.

function renderScanView() {
  const x = state.scans.find(y => y.id === state.scanId);
  const reader = can('reader'); // students never get the Reader or the flagged passages
  const sc = overall(x.layers);
  const raw = rawOverall(x.layers);
  const b = band(sc);
  const contrib = x.layers.map((v, i) => v * LY[i].w);
  const top = contrib.indexOf(Math.max(...contrib));
  const heavy = LY.reduce((m, l) => l.w > m.w ? l : m, LY[0]);
  const light = LY.reduce((m, l) => l.w < m.w ? l : m, LY[0]);
  const sub = subjectById(x.subjectId);
  const own = userById(x.ownerId);
  const ownerName = x.ownerId === state.userId ? 'You' : (own ? own.name : 'Unknown');

  const summary = `The strongest signal comes from the ${LY[top].n} layer (${x.layers[top]}%). ${b.t} This is an estimate, not a verdict.`;

  const ag = SEG[state.seg];
  const showAct = reader && !!ag && x.flags.includes(state.seg);

  return `
    <button class="lnk" id="btn-back-dashboard" style="margin-bottom:12px;font-size:15px;">← ${state.from === 'student' ? 'Back to student record' : 'Back to dashboard'}</button>
    <h1 class="h1">${esc(x.name)}</h1>
    <p class="mut" style="margin:0 0 24px;" id="scan-meta">
      ${x.words.toLocaleString('en-US')} words · ${sub ? esc(sub.code) + ' ' + esc(sub.name) : 'No subject'} · uploaded by ${esc(ownerName)} · ${fmtDate(x.date)}${reader ? ` · ${x.flags.length} flagged passages` : ''}
    </p>

    <div class="row" style="align-items:stretch;margin-bottom:24px;">
      <section class="card" style="flex:1 1 280px;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <p class="mut" style="margin:0;font-weight:700;font-size:14px;text-transform:uppercase;letter-spacing:0.5px;">Overall estimate</p>
          <div style="display:flex;align-items:baseline;gap:12px;margin:12px 0 10px;">
            <p class="mono" style="font-size:54px;font-weight:700;line-height:1;color:var(--color-primary);" id="overall-score">${sc}%</p>
            <div class="badge-probability">
              <span class="prob-num">0–100%</span>
              <span class="prob-label">probability</span>
            </div>
          </div>
        </div>
        <div>
          <span class="pill" style="background:${b.bg};color:${b.c};font-size:14px;padding:6px 14px;">${b.n}</span>
        </div>
      </section>

      <section class="card" style="flex:3 1 480px;">
        <h2 class="h2">Summary</h2>
        <p style="margin:0;line-height:1.7;font-size:15.5px;">${summary}</p>
      </section>
    </div>

    <!-- Weights: how the overall score is built -->
    <section class="card" id="weights-card" style="margin-bottom:24px;">
      <h2 class="h2">How the overall score is computed</h2>
      <p class="mut" style="margin:0 0 14px;line-height:1.6;font-size:14.5px;">
        Each layer’s score is multiplied by its <strong class="gold-text">weight</strong>, then added up.
        <strong>${heavy.n}</strong> carries the most weight (${heavy.w}%); <strong>${light.n}</strong> the least (${light.w}%).
      </p>
      <div class="wt-bar" aria-label="Layer weights">
        ${LY.map((l, i) => `<div class="wt-seg wt-${i}" style="flex:${l.w};"><span class="wt-pct">${l.w}%</span><span class="wt-name">${l.n}</span></div>`).join('')}
      </div>
      <div class="tw">
        <table class="wt-table">
          <thead><tr><th>Layer</th><th>Layer score</th><th>Weight</th><th>Adds to overall</th></tr></thead>
          <tbody>
            ${LY.map((l, i) => `
              <tr>
                <td style="font-weight:700;">${l.n}</td>
                <td class="mono">${x.layers[i]}%</td>
                <td><span class="wt-badge">× ${l.w}%</span></td>
                <td class="mono">${(x.layers[i] * l.w / 100).toFixed(2)}</td>
              </tr>`).join('')}
            <tr class="wt-total">
              <td>Overall</td>
              <td></td>
              <td><span class="mut">Weights total ${LY.reduce((s, l) => s + l.w, 0)}%</span></td>
              <td class="mono" id="overall-calc">${raw.toFixed(2)} → ${sc}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <h2 class="h2" style="margin-top:24px;">
      Layer scores ${reader ? '<span class="mut" style="font-weight:400;font-size:14px;">(click a layer to filter highlights in the reader below)</span>' : ''}
    </h2>

    <div class="row" style="margin-bottom:24px;">
      ${LY.map((l, i) => {
        const isSelected = reader && state.layer === i;
        const inner = `
            <span style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:15px;">
              <span>${l.n} <span class="wt-badge sm">${l.w}% weight</span></span>
              <span class="mono" style="color:var(--color-primary);font-size:16px;">${x.layers[i]}%</span>
            </span>
            <span class="layer-bar-track">
              <span class="layer-bar-fill" style="width:${x.layers[i]}%;${isSelected ? 'background:var(--color-gold);' : ''}"></span>
            </span>
            <span class="mut" style="display:block;font-size:13px;line-height:1.5;">${l.d}</span>`;
        return reader
          ? `<button class="card layer-card" style="text-align:left;cursor:pointer;flex:1 1 230px;font-family:inherit;color:var(--color-text-main);border-width:2px;${isSelected ? 'border-color:var(--color-gold);background:var(--color-gold-light);box-shadow:0 0 0 2px var(--color-gold-glow);' : ''}" data-pick-layer="${i}">${inner}</button>`
          : `<div class="card layer-card" style="flex:1 1 230px;" data-layer-static="${i}">${inner}</div>`;
      }).join('')}
    </div>

    ${reader ? `
    <div class="row" style="align-items:flex-start;" id="reader-section">
      <section class="card" style="flex:3 1 520px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h2 class="h2" style="margin:0;">Reader</h2>
          <span class="pill" style="background:var(--color-gold-light);color:var(--color-gold-dark);font-size:12px;border:1px solid rgba(197, 155, 39, 0.3);">
            Gold lines = Flagged Passages
          </span>
        </div>

        <p style="line-height:2.0;margin:0;font-size:16px;">
          ${SEG.map((g, i) => {
            const on = x.flags.includes(i) && (state.layer < 0 || state.layer === g.ly);
            if (on) {
              const isSelected = state.seg === i;
              return `
                <button class="seg ${isSelected ? 'selected' : ''}" data-pick-seg="${i}" title="Flagged in ${LY[g.ly].n} layer — Click to see explanation">
                  ${g.t}
                </button>`;
            }
            return `<span>${g.t} </span>`;
          }).join('')}
        </p>
        <p class="mut" style="font-size:12.5px;margin:18px 0 0;border-top:1px solid #ECE4E6;padding-top:10px;">
          Sample simulated text for testing explainable probability scoring.
        </p>
      </section>

      <section class="card" style="flex:2 1 320px;">
        <h2 class="h2">Why it was flagged</h2>
        ${showAct ? `
          <div style="padding:14px;background:var(--color-gold-light);border-radius:10px;border-left:4px solid var(--color-gold);margin-bottom:12px;">
            <p style="margin:0 0 6px;font-weight:800;color:var(--color-primary);font-size:15px;">${LY[ag.ly].n} Layer</p>
            <p style="margin:0;line-height:1.6;font-size:14px;">${ag.why}</p>
          </div>
          <p class="mut" style="font-size:12px;margin:0;">This signal is contextual evidence to support academic discussion.</p>
        ` : `
          <p class="mut" style="margin:0;line-height:1.6;">
            Click any gold-highlighted passage in the reader to view the corresponding detection layer, linguistic feature, and explanation.
          </p>
        `}
      </section>
    </div>
    ` : `
    <section class="card" id="student-note">
      <h2 class="h2">What to do with this result</h2>
      <p style="margin:0;line-height:1.7;font-size:15px;">This score is a self-check, not a finding. Passage-level review is done by your Faculty / Instructor, who can walk through the result with you. Your subject progress is on the dashboard.</p>
    </section>
    `}
  `;
}

// ---------- Button and input actions ----------
function attachScanHandlers() {
  const btnBackDashboard = document.getElementById('btn-back-dashboard');
  if (btnBackDashboard) btnBackDashboard.onclick = () => go(state.from === 'student' && can('students') ? 'student' : 'dash');

  // Reader controls are checked again here, so they do nothing for a role without Reader access.
  document.querySelectorAll('[data-pick-layer]').forEach(el => {
    el.onclick = () => {
      if (!can('reader')) return;
      const idx = parseInt(el.getAttribute('data-pick-layer'), 10);
      state.layer = state.layer === idx ? -1 : idx;
      state.seg = -1;
      render();
    };
  });

  document.querySelectorAll('[data-pick-seg]').forEach(el => {
    el.onclick = () => {
      if (!can('reader')) return;
      state.seg = parseInt(el.getAttribute('data-pick-seg'), 10);
      render();
    };
  });
}
