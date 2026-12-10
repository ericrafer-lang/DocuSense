// Students (Faculty / Instructor only): who is enrolled, how they are doing per subject, and full history.

function studentsFiltered() {
  return facultyStudents().filter(u => {
    if (state.sSub && !u.subjects.includes(state.sSub)) return false;
    if (state.sq && !matches(u.name + ' ' + u.email, state.sq)) return false;
    return true;
  });
}

function renderStudentsView() {
  const mine = SUBJECTS.filter(s => s.facultyId === state.userId);
  const list = studentsFiltered();
  const filtersOn = !!(state.sq || state.sSub);

  return `
    <h1 class="h1">Students</h1>
    <p class="mut" style="margin:0 0 20px;">Students enrolled in the subjects you handle. Open a student for the full record.</p>

    <section class="card">
      <div class="filters">
        <input id="stu-q" class="inp" style="flex:1 1 260px;max-width:380px;" type="search" placeholder="Search student name or email…" value="${esc(state.sq)}" aria-label="Search students">
        <select id="stu-sub" class="sel" aria-label="Filter by subject">${subjectOptions(mine, state.sSub, 'All my subjects')}</select>
        ${filtersOn ? '<button class="lnk" id="stu-clear">Clear filters</button>' : ''}
        <span class="mut" style="font-size:13px;margin-left:auto;" id="stu-count">Showing ${list.length} of ${facultyStudents().length} students</span>
      </div>

      <div class="tw">
        <table id="students-table">
          <thead>
            <tr>
              <th>Student</th><th>Subjects</th><th>Documents</th><th>Average</th><th>Latest</th><th>High scores</th><th>Trend</th><th>Last submission</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${list.map(u => {
              const st = studentStats(u.id);
              const lb = st.latest == null ? null : band(st.latest);
              return `
                <tr data-student-row="${u.id}">
                  <td><div style="font-weight:700;color:var(--color-primary);">${esc(u.name)}</div><div class="mut" style="font-size:12.5px;">${esc(u.email)}</div></td>
                  <td>${progressSubjects(u.id).map(s => `<span class="chip">${esc(s.code)}</span>`).join('')}</td>
                  <td class="mono">${st.count}</td>
                  <td class="mono">${st.avg == null ? '–' : st.avg + '%'}</td>
                  <td>${lb ? `<span class="pill" style="background:${lb.bg};color:${lb.c};">${st.latest}%</span>` : '<span class="mut">–</span>'}</td>
                  <td class="mono" style="${st.high ? 'color:#9F1239;font-weight:700;' : ''}">${st.high}</td>
                  <td>${st.count ? trendTag(st.trend) : '<span class="mut">–</span>'}</td>
                  <td class="mut">${st.last ? fmtDate(st.last) : 'None yet'}</td>
                  <td><button class="btn-action-open" data-open-student="${u.id}">Details</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${list.length === 0 ? `<p class="mut" id="no-students" style="margin-top:16px;">${filtersOn ? 'No students match your search or filters.' : 'No students are enrolled in your subjects yet.'}</p>` : ''}
    </section>
  `;
}

function renderStudentDetail() {
  const u = userById(state.studentId);
  const st = studentStats(u.id);
  const subs = progressSubjects(u.id);
  const newestFirstList = st.scans.slice().sort(newestFirst);

  return `
    <button class="lnk" id="btn-back-students" style="margin-bottom:12px;font-size:15px;">← Back to students</button>
    <h1 class="h1" id="student-name">${esc(u.name)}</h1>
    <p class="mut" style="margin:0 0 20px;">${esc(u.email)} · ${subs.map(s => `<span class="chip">${esc(s.code)} ${esc(s.name)}</span>`).join('')}</p>

    <section class="card" style="margin-bottom:24px;">
      <div class="tiles">
        ${statTile('Documents', st.count)}
        ${statTile('Average score', st.avg == null ? '–' : st.avg + '%')}
        ${statTile('Latest score', st.latest == null ? '–' : st.latest + '%', st.count ? trendTag(st.trend) : '')}
        ${statTile('High scores (&gt;70%)', st.high)}
        ${statTile('Flagged passages', st.flagged)}
        ${statTile('Last submission', `<span style="font-size:17px;">${st.last ? fmtDate(st.last) : 'None yet'}</span>`)}
      </div>
    </section>

    <h2 class="h2">Progress by subject</h2>
    <div class="prog-grid" style="margin-bottom:24px;">
      ${subs.map(s => progressCardHtml(subjectProgress(u.id, s.id))).join('')}
    </div>

    <section class="card" style="margin-bottom:24px;">
      <h2 class="h2">Score history <span class="mut" style="font-weight:400;font-size:14px;">(oldest to newest)</span></h2>
      ${st.scans.length === 0 ? '<p class="mut">No submissions yet.</p>' : `
      <div class="hist" id="score-history">
        ${st.scans.map(s => {
          const v = overall(s.layers), b = band(v);
          return `<div class="hist-col" title="${esc(s.name)} · ${fmtDate(s.date)} · ${v}%"><span class="mono" style="font-size:12px;">${v}</span><div class="hist-bar" style="height:${Math.max(6, Math.round(v * 1.2))}px;background:${b.c};"></div><span class="mut" style="font-size:11px;">${fmtDate(s.date).replace(/, \d{4}/, '')}</span></div>`;
        }).join('')}
      </div>`}
    </section>

    <section class="card">
      <h2 class="h2">Submission history</h2>
      <div class="tw">
        <table id="history-table" class="compact">
          <thead>
            <tr>
              <th>Date</th><th>Document</th><th>Subject</th><th>Words</th>
              ${LY.map(l => `<th title="${esc(l.d)}">${l.n}<br><span class="wt-badge sm">${l.w}%</span></th>`).join('')}
              <th>Overall</th><th>Flags</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${newestFirstList.map(s => {
              const v = overall(s.layers), b = band(v), sub = subjectById(s.subjectId);
              return `
                <tr data-history-row="${s.id}">
                  <td class="mut" style="white-space:nowrap;">${fmtDate(s.date)}</td>
                  <td style="font-weight:600;color:var(--color-primary);overflow-wrap:anywhere;">${esc(s.name)}</td>
                  <td>${sub ? `<span class="chip">${esc(sub.code)}</span>` : ''}</td>
                  <td class="mono">${s.words.toLocaleString('en-US')}</td>
                  ${s.layers.map(v2 => `<td class="mono">${v2}%</td>`).join('')}
                  <td><span class="pill" style="background:${b.bg};color:${b.c};">${v}% · ${b.n}</span></td>
                  <td class="mono">${s.flags.length}</td>
                  <td><button class="btn-action-open" data-open-history="${s.id}">Open</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${st.scans.length === 0 ? '<p class="mut" style="margin-top:12px;">No submissions yet.</p>' : ''}
    </section>
  `;
}

// ---------- Button and input actions ----------
function attachStudentsHandlers() {
  bindSearch('stu-q', 'sq');
  const fs = document.getElementById('stu-sub');
  if (fs) fs.onchange = (e) => { state.sSub = e.target.value; render(); };
  const fc = document.getElementById('stu-clear');
  if (fc) fc.onclick = () => { state.sq = ''; state.sSub = ''; render(); };

  document.querySelectorAll('[data-open-student]').forEach(el => {
    el.onclick = () => {
      state.studentId = el.getAttribute('data-open-student');
      go('student');
    };
  });

  const back = document.getElementById('btn-back-students');
  if (back) back.onclick = () => go('students');

  document.querySelectorAll('[data-open-history]').forEach(el => {
    el.onclick = () => openScan(el.getAttribute('data-open-history'), 'student');
  });
}
