// Archive: everything "deleted" waits here for 30 days, can be restored, then is permanently removed.

function daysBadge(item) {
  const d = daysLeft(item);
  const cls = d <= 7 ? 'dl warn' : 'dl';
  return `<span class="${cls}" title="Permanently deleted on ${fmtDate(new Date(item.archivedAt + COOLDOWN_DAYS * DAY_MS).toISOString().slice(0, 10))}">${d} day${d === 1 ? '' : 's'} left</span>`;
}

function renderArchiveView() {
  const isAdmin = state.role === 'admin';
  const docs = archivedScansInScope().sort((a, b) => b.archivedAt - a.archivedAt);
  const accts = archivedUsers().sort((a, b) => b.archivedAt - a.archivedAt);

  return `
    <h1 class="h1">Archive</h1>
    <p class="mut" style="margin:0 0 6px;">Nothing is deleted straight away. Archived items can be restored for <strong>${COOLDOWN_DAYS} days</strong>, then they are permanently deleted.</p>
    ${state.arMsg ? `<div class="note" role="status" id="archive-msg">${esc(state.arMsg)}</div>` : ''}

    <section class="card" style="margin-top:20px;">
      <h2 class="h2">${isAdmin ? 'Archived accounts' : 'Archived documents'}</h2>
      ${isAdmin ? `
        <div class="tw"><table id="archive-users">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Archived on</th><th>Time left</th><th></th></tr></thead>
          <tbody>
            ${accts.map(u => `
              <tr data-archived-user="${u.id}">
                <td style="font-weight:600;">${esc(u.name)}</td>
                <td class="mut">${esc(u.email)}</td>
                <td>${esc(ROLE_LABEL[u.role] || u.role)}</td>
                <td class="mut">${fmtStamp(u.archivedAt)}</td>
                <td>${daysBadge(u)}</td>
                <td><button class="btn-action-open" data-restore-user="${u.id}">Restore</button></td>
              </tr>`).join('')}
          </tbody>
        </table></div>
        ${accts.length === 0 ? '<p class="mut" id="archive-empty" style="margin-top:12px;">No archived accounts.</p>' : ''}
      ` : `
        <div class="tw"><table id="archive-docs">
          <thead><tr><th>Document</th><th>Subject</th>${state.role === 'faculty' ? '<th>Student</th>' : ''}<th>Archived on</th><th>Time left</th><th></th></tr></thead>
          <tbody>
            ${docs.map(s => {
              const sub = subjectById(s.subjectId), own = userById(s.ownerId);
              return `
                <tr data-archived-scan="${s.id}">
                  <td style="font-weight:600;color:var(--color-primary);">${esc(s.name)}</td>
                  <td>${sub ? `<span class="chip">${esc(sub.code)}</span>` : ''}</td>
                  ${state.role === 'faculty' ? `<td>${esc(own ? own.name : 'Unknown')}</td>` : ''}
                  <td class="mut">${fmtStamp(s.archivedAt)}</td>
                  <td>${daysBadge(s)}</td>
                  <td><button class="btn-action-open" data-restore-scan="${s.id}">Restore</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table></div>
        ${docs.length === 0 ? '<p class="mut" id="archive-empty" style="margin-top:12px;">No archived documents.</p>' : ''}
      `}
    </section>
  `;
}

// ---------- Button and input actions ----------
function attachArchiveHandlers() {
  document.querySelectorAll('[data-restore-scan]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-restore-scan');
      const s = state.scans.find(y => y.id === id);
      const nm = s ? s.name : 'this document';
      openConfirm({
        title: 'Restore document?',
        message: `Restore “${nm}” back to your dashboard?`,
        yesLabel: 'Yes, restore',
        noLabel: 'No',
        onYes: () => {
          state.arMsg = restoreScan(id) ? `“${nm}” was restored to your dashboard.` : 'That document could not be restored.';
          render();
        }
      });
    };
  });

  document.querySelectorAll('[data-restore-user]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-restore-user');
      const u = userById(id);
      const label = u ? `${u.name} (${u.email})` : 'this account';
      openConfirm({
        title: 'Restore account?',
        message: `Restore ${label} back to active accounts?`,
        yesLabel: 'Yes, restore',
        noLabel: 'No',
        onYes: () => {
          state.arMsg = restoreUser(id).msg;
          render();
        }
      });
    };
  });
}
