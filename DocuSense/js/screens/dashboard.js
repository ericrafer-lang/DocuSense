// Dashboard: upload card, subject progress, search and filters, documents grouped by subject.

// ---------- Small pieces reused on other screens ----------
function trendTag(t) {
  const m = {
    rising: ['up', '▲ Rising'], falling: ['down', '▼ Falling'],
    steady: ['flat', '► Steady'], new: ['flat', '• First submission']
  }[t] || ['flat', '–'];
  return `<span class="trend ${m[0]}" title="Higher scores mean more AI-like signals">${m[1]}</span>`;
}

function progressCardHtml(p) {
  const st = { 'Complete': 'good', 'Needs attention': 'bad', 'In progress': 'mid', 'Not started': 'none' }[p.status];
  const lb = p.latest == null ? null : band(p.latest);
  return `
    <div class="card prog-card" data-progress="${p.subject.id}">
      <div class="prog-top">
        <div>
          <div class="prog-code">${esc(p.subject.code)}</div>
          <div class="prog-name">${esc(p.subject.name)}</div>
        </div>
        <span class="status status-${st}">${p.status}</span>
      </div>
      <div class="prog-count"><strong>${p.submitted}</strong> of ${p.required} documents submitted</div>
      <div class="prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><div class="prog-fill" style="width:${p.pct}%"></div></div>
      <div class="prog-meta">
        <span>Average <b class="mono">${p.avg == null ? '–' : p.avg + '%'}</b></span>
        <span>Latest <b class="mono" ${lb ? `style="color:${lb.c}"` : ''}>${p.latest == null ? '–' : p.latest + '%'}</b></span>
        ${trendTag(p.trend)}
      </div>
    </div>`;
}

function statTile(label, value, sub) {
  return `<div class="tile"><div class="tile-val mono">${value}</div><div class="tile-lbl">${label}</div>${sub ? `<div class="tile-sub">${sub}</div>` : ''}</div>`;
}

function subjectOptions(list, selected, allLabel) {
  return (allLabel ? `<option value="">${allLabel}</option>` : '') +
    list.map(s => `<option value="${s.id}" ${selected === s.id ? 'selected' : ''}>${esc(s.code)} · ${esc(s.name)}</option>`).join('');
}

function newestFirst(a, b) { return (b.at || Date.parse(b.date)) - (a.at || Date.parse(a.date)); }

function dashFiltered() {
  return visibleScans().filter(x => {
    const sub = subjectById(x.subjectId), own = userById(x.ownerId);
    if (state.subF && x.subjectId !== state.subF) return false;
    if (state.bandF && band(overall(x.layers)).n !== state.bandF) return false;
    if (state.q) {
      const hay = [x.name, sub && sub.code, sub && sub.name, state.role !== 'student' && own ? own.name : ''].join(' ');
      if (!matches(hay, state.q)) return false;
    }
    return true;
  }).sort(newestFirst);
}

// ---------- Layout ----------
function renderDashboard() {
  const isStudent = state.role === 'student';
  const isFaculty = state.role === 'faculty';
  const isAdmin = state.role === 'admin';
  const canUpload = can('upload');
  const subs = mySubjects();
  if (!subs.some(s => s.id === state.subjectSel)) state.subjectSel = subs.length ? subs[0].id : '';

  const rows = dashFiltered();
  const total = visibleScans().length;
  const me = currentUser();
  const filtersOn = !!(state.q || state.subF || state.bandF);

  // Right-hand card beside the upload card
  let sideCard = '';
  if (isStudent) {
    const st = studentStats(state.userId);
    sideCard = `
      <section class="card" style="flex:1 1 380px;">
        <h2 class="h2">My summary</h2>
        <div class="tiles">
          ${statTile('Documents scanned', st.count)}
          ${statTile('Average score', st.avg == null ? '–' : st.avg + '%')}
          ${statTile('Latest score', st.latest == null ? '–' : st.latest + '%')}
        </div>
        <p class="mut" style="font-size:13px;margin:14px 0 0;line-height:1.5;">Scores are shown per subject below. Passage-level details are reviewed by your Faculty / Instructor.</p>
      </section>`;
  } else if (isFaculty) {
    sideCard = `
      <section class="card" style="flex:1 1 380px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h2 class="h2" style="margin:0;">Mean overall score per week</h2>
          <span class="pill" style="background:var(--color-gold-light);color:var(--color-gold-dark);font-size:12px;font-weight:700;border:1px solid rgba(197, 155, 39, 0.4);">
            <span style="color:var(--color-gold-dark);font-weight:800;">0–100%</span> scale
          </span>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-end;height:150px;padding:0 8px;">
          ${WK.map((v, i) => `
            <div class="week-bar-container" title="Week ${i + 1}: ${v}% mean probability">
              <span class="mono" style="font-size:12px;color:var(--color-text-main);">${v}</span>
              <div class="week-bar" style="height:${Math.round(v * 1.55)}px;"></div>
              <span class="mut" style="font-size:12px;">W${i + 1}</span>
            </div>
          `).join('')}
        </div>
        <p class="mut" style="font-size:12px;margin:12px 0 0;">Sample data, last 8 weeks. Hover bars to highlight in gold.</p>
      </section>`;
  } else {
    const c = r => state.users.filter(u => u.role === r && !u.archivedAt).length;
    sideCard = `
      <section class="card" style="flex:1 1 380px;" id="admin-overview">
        <h2 class="h2">System overview</h2>
        <div class="tiles">
          ${statTile('Students', c('student'))}
          ${statTile('Faculty / Instructors', c('faculty'))}
          ${statTile('Admins', c('admin'))}
          ${statTile('Active scans', activeScans().length)}
          ${statTile('Archived, awaiting purge', state.scans.filter(s => s.archivedAt).length + state.users.filter(u => u.archivedAt).length)}
        </div>
        <p class="mut" style="font-size:13px;margin:14px 0 0;line-height:1.5;">Admins see scan metadata only. Document content and passages are not shown (least privilege).</p>
      </section>`;
  }

  // Faculty: one card per subject they handle (click to filter)
  const facultyCards = isFaculty ? `
    <h2 class="h2" style="margin-top:4px;">Your subjects <span class="mut" style="font-weight:400;font-size:14px;">(click a subject to filter the list below)</span></h2>
    <div class="prog-grid" style="margin-bottom:24px;">
      ${subs.map(s => {
        const enrolled = state.users.filter(u => u.role === 'student' && !u.archivedAt && u.subjects.includes(s.id)).length;
        const sc = activeScans().filter(x => x.subjectId === s.id && scanInScope(x));
        const scores = sc.map(x => overall(x.layers));
        const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
        const hi = scores.filter(v => v > 70).length;
        const on = state.subF === s.id;
        return `
          <button class="card prog-card subj-pick ${on ? 'on' : ''}" data-pick-subject="${s.id}">
            <span class="prog-code">${esc(s.code)}</span>
            <span class="prog-name" style="display:block;">${esc(s.name)}</span>
            <span class="prog-count" style="display:block;"><strong>${enrolled}</strong> students · <strong>${sc.length}</strong> documents</span>
            <span class="prog-meta"><span>Average <b class="mono">${avg == null ? '–' : avg + '%'}</b></span><span>High scores <b class="mono" style="color:${hi ? '#9F1239' : 'inherit'}">${hi}</b></span></span>
          </button>`;
      }).join('')}
    </div>` : '';

  const studentProgress = isStudent ? `
    <h2 class="h2">My progress by subject</h2>
    <div class="prog-grid" style="margin-bottom:24px;">
      ${progressSubjects(state.userId).map(s => progressCardHtml(subjectProgress(state.userId, s.id))).join('')}
    </div>` : '';

  // Documents grouped by subject
  let first = true;
  const groups = SUBJECTS.map(s => {
    const list = rows.filter(x => x.subjectId === s.id);
    if (!list.length) return '';
    return `
      <div class="subj-group" data-group="${s.id}">
        <div class="subj-head">
          <div><span class="subj-code">${esc(s.code)}</span> <span class="subj-name">${esc(s.name)}</span></div>
          <span class="mut" style="font-size:13px;">${list.length} document${list.length === 1 ? '' : 's'}</span>
        </div>
        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Document</th>
                ${isStudent ? '' : '<th>Student</th>'}
                <th>Date</th>
                <th>Score</th>
                ${isAdmin ? '' : '<th>Actions</th>'}
              </tr>
            </thead>
            <tbody>
              ${list.map(x => {
                const sc = overall(x.layers);
                const b = band(sc);
                const isFirst = first; first = false;
                const own = userById(x.ownerId);
                return `
                  <tr style="${isFirst ? 'background:#FEFBF6;' : ''}" data-scan-row="${x.id}">
                    <td style="font-weight:600;color:var(--color-primary);">${esc(x.name)}</td>
                    ${isStudent ? '' : `<td>${esc(own ? own.name : 'Unknown')}</td>`}
                    <td class="mut">${fmtDate(x.date)}</td>
                    <td><span class="pill" style="background:${b.bg};color:${b.c};">${sc}% · ${b.n}</span></td>
                    ${isAdmin ? '' : `
                    <td>
                      <div class="row" style="gap:10px;align-items:center;">
                        <button class="btn-action-open ${isFirst ? 'featured' : ''}" data-open-scan="${x.id}">Open</button>
                        <button class="btn-action-delete" data-archive-scan="${x.id}" title="Moves to Archive. Restorable for ${COOLDOWN_DAYS} days.">Archive</button>
                      </div>
                    </td>`}
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }).join('');

  return `
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px;flex-wrap:wrap;gap:12px;">
      <div>
        <h1 class="h1">Dashboard</h1>
        <p class="mut" style="margin:0;">Welcome, ${esc(me ? me.name : '')}. A score is a <span class="gold-text" style="font-weight:700;">signal</span>, not a finding.</p>
      </div>
    </div>

    <div class="row" style="align-items:stretch;margin-bottom:24px;">
      <section class="card" style="flex:1 1 380px;">
        <h2 class="h2">Upload a document</h2>
        ${canUpload ? `
          <label class="lbl" for="up-subject" style="margin-top:0;">Subject</label>
          <select id="up-subject" class="sel" style="width:100%;margin-bottom:14px;">${subjectOptions(subs, state.subjectSel)}</select>
          <div style="border:2px dashed var(--color-border-dashed);border-radius:12px;padding:28px 20px;text-align:center;background:#FAF8F8;" id="drop-area">
            <p style="margin:0 0 6px;font-weight:700;font-size:16px;color:var(--color-text-main);" id="file-label">
              ${state.file ? esc(state.file) : 'No file chosen'}
            </p>
            <p class="mut" style="margin:0 0 16px;font-size:13px;">PDF, DOC, DOCX, TXT, RTF or ODT · up to 100 MB</p>
            <div class="row" style="justify-content:center;gap:12px;align-items:center;">
              <input type="file" id="file-input" accept=".pdf,.doc,.docx,.txt,.rtf,.odt" style="display:none;">
              <button class="btn ghost" id="btn-choose-file" type="button">Choose file</button>
              <button class="lnk" id="btn-try-zip" type="button">Try a .zip</button>
            </div>
          </div>
          ${state.upErr ? `<div class="note" style="background:#FFE4E8;color:#9F1239;border-left-color:#9F1239;" role="alert" id="up-err">${esc(state.upErr)}</div>` : ''}
          <button class="btn" id="btn-scan" style="width:100%;margin-top:18px;">
            ${state.busy ? 'Scanning with 4 layers…' : 'Scan document'}
          </button>
        ` : `
          <div class="note" id="no-upload">Admin accounts cannot upload documents (403). Log in as a Student or Faculty / Instructor to scan.</div>
        `}
      </section>
      ${sideCard}
    </div>

    ${facultyCards}
    ${studentProgress}

    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
        <h2 class="h2" style="margin:0;">${isStudent ? 'My documents by subject' : isAdmin ? 'All scans (metadata only)' : 'Student documents by subject'}</h2>
        <span class="mut" style="font-size:13px;" id="doc-count">Showing ${rows.length} of ${total} documents</span>
      </div>

      <div class="filters">
        <input id="dash-q" class="inp" style="flex:1 1 260px;max-width:380px;" type="search" placeholder="Search document, subject${isStudent ? '' : ' or student'}…" value="${esc(state.q)}" aria-label="Search documents">
        <select id="dash-sub" class="sel" aria-label="Filter by subject">${subjectOptions(isFaculty || isStudent ? subs : SUBJECTS, state.subF, 'All subjects')}</select>
        <select id="dash-band" class="sel" aria-label="Filter by score">
          <option value="">All scores</option>
          ${['High', 'Moderate', 'Low to moderate', 'Low'].map(n => `<option value="${n}" ${state.bandF === n ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
        ${filtersOn ? '<button class="lnk" id="dash-clear">Clear filters</button>' : ''}
      </div>

      ${state.dashMsg ? `<div class="note" role="status" id="dash-msg" style="margin:0 0 14px;">${esc(state.dashMsg)}</div>` : ''}

      ${groups}
      ${rows.length === 0 ? `<p class="mut" id="no-docs" style="margin-top:16px;">${filtersOn ? 'No documents match your search or filters.' : (isAdmin ? 'No scans yet.' : 'No scans yet. Upload a document to begin.')}</p>` : ''}
    </section>
  `;
}

// ---------- Button and input actions ----------
function attachDashboardHandlers() {
  const sel = document.getElementById('up-subject');
  if (sel) sel.onchange = (e) => { state.subjectSel = e.target.value; };

  const fileInput = document.getElementById('file-input');
  const btnChooseFile = document.getElementById('btn-choose-file');
  const dropArea = document.getElementById('drop-area');

  function handlePickedFile(f) {
    if (!f) return;
    const err = fileError(f.name);
    if (err) {
      state.file = '';
      state.upErr = err;
    } else if (f.size > 100 * 1024 * 1024) {
      state.file = '';
      state.upErr = 'File is too large. Maximum size is 100 MB.';
    } else {
      state.file = f.name;
      state.upErr = '';
    }
    render();
  }

  if (btnChooseFile && fileInput) {
    btnChooseFile.onclick = () => {
      fileInput.value = '';
      fileInput.click();
    };
    fileInput.onchange = (e) => {
      handlePickedFile(e.target.files && e.target.files[0]);
    };
  }

  if (dropArea) {
    dropArea.ondragover = (e) => { e.preventDefault(); };
    dropArea.ondrop = (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handlePickedFile(f);
    };
  }

  const btnTryZip = document.getElementById('btn-try-zip');
  if (btnTryZip) {
    btnTryZip.onclick = () => {
      state.file = '';
      state.upErr = fileError('sample.zip');
      render();
    };
  }

  const btnScan = document.getElementById('btn-scan');
  if (btnScan) {
    btnScan.onclick = () => {
      if (state.busy) return;
      const fe = fileError(state.file);
      if (fe) { state.upErr = fe; render(); return; }
      if (!mySubjects().some(s => s.id === state.subjectSel)) { state.upErr = 'Select one of your subjects first.'; render(); return; }

      const sub = subjectById(state.subjectSel);
      openConfirm({
        title: 'Scan document?',
        message: `Scan “${state.file}” for ${sub ? sub.code + ' — ' + sub.name : 'the selected subject'}?`,
        yesLabel: 'Yes, scan',
        noLabel: 'No',
        onYes: () => {
          state.busy = true;
          state.upErr = '';
          render();

          setTimeout(() => {
            state.busy = false;
            const r = createScan(state.file, state.subjectSel);
            if (!r.ok) { state.upErr = r.msg; render(); return; }
            state.file = '';
            state.scanId = r.scan.id;
            state.from = 'dash';
            go('scan');
          }, 1200);
        }
      });
    };
  }

  // Search and filters
  bindSearch('dash-q', 'q');
  const fs = document.getElementById('dash-sub');
  if (fs) fs.onchange = (e) => { state.subF = e.target.value; render(); };
  const fb = document.getElementById('dash-band');
  if (fb) fb.onchange = (e) => { state.bandF = e.target.value; render(); };
  const fc = document.getElementById('dash-clear');
  if (fc) fc.onclick = () => { state.q = ''; state.subF = ''; state.bandF = ''; render(); };

  document.querySelectorAll('[data-pick-subject]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-pick-subject');
      state.subF = state.subF === id ? '' : id;
      render();
    };
  });

  // Documents table
  document.querySelectorAll('[data-open-scan]').forEach(el => {
    el.onclick = () => openScan(el.getAttribute('data-open-scan'), 'dash');
  });

  document.querySelectorAll('[data-archive-scan]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-archive-scan');
      const s = state.scans.find(y => y.id === id);
      const nm = s ? s.name : 'this document';
      openConfirm({
        title: 'Archive document?',
        message: `Move “${nm}” to the Archive? You can restore it for ${COOLDOWN_DAYS} days before it is permanently deleted.`,
        yesLabel: 'Yes, archive',
        noLabel: 'No',
        danger: true,
        onYes: () => {
          state.dashMsg = archiveScan(id) ? `“${nm}” was moved to the Archive. You can restore it for ${COOLDOWN_DAYS} days, then it is permanently deleted.` : 'That document could not be archived.';
          render();
        }
      });
    };
  });
}
