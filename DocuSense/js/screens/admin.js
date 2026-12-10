// Admin: user directory, audit log, and the role-permission matrix (role-based access control).

function renderAdminView() {
  const tabs = [['users', 'Users'], ['audit', 'Audit log'], ['access', 'Access']];
  const title = (tabs.find(t => t[0] === state.adminTab) || tabs[0])[1];
  const users = state.users.filter(u => !u.archivedAt && (!state.aq || matches(u.name + ' ' + u.email + ' ' + ROLE_LABEL[u.role], state.aq)));
  const pending = state.users.filter(u => u.archivedAt).length;

  return `
    <div class="admin-banner">
      <span>Docu<span class="brand-gold">Sense</span></span>
      <span class="admin-banner-sep">•</span>
      <span>${title}</span>
    </div>

    <div class="row" style="gap:8px;margin-bottom:16px;">
      ${tabs.map(t => `<button class="tab ${state.adminTab === t[0] ? 'active-maroon' : ''}" data-admin-tab="${t[0]}">${t[1]}</button>`).join('')}
    </div>

    ${state.adminTab === 'users' ? `
      <p class="mut" style="margin:0 0 14px;font-size:14.5px;">Role changes take effect at the user’s next login. “Archive” disables the account for ${COOLDOWN_DAYS} days before it is permanently deleted${pending ? ` (${pending} waiting in the Archive tab)` : ''}.</p>

      ${state.adminMsg ? `<div class="note" role="status" id="admin-msg" style="margin:0 0 16px;">${esc(state.adminMsg)}</div>` : ''}

      <div class="filters">
        <input id="adm-q" class="inp" style="flex:1 1 260px;max-width:380px;" type="search" placeholder="Search name, email or role…" value="${esc(state.aq)}" aria-label="Search users">
        <span class="mut" style="font-size:13px;" id="adm-count">Showing ${users.length} of ${state.users.filter(u => !u.archivedAt).length} accounts</span>
      </div>

      <section class="admin-table-card">
        <div class="tw">
          <table id="users-table">
            <thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th>ACTIONS</th></tr></thead>
            <tbody>
              ${users.map(u => `
                <tr data-user-row="${u.id}">
                  <td><input class="admin-inp" aria-label="Name" maxlength="80" value="${esc(u.name)}" data-user-name="${u.id}"></td>
                  <td class="mut" style="font-size:14px;">${esc(u.email)}</td>
                  <td>
                    <select class="admin-sel" aria-label="Role" data-user-role="${u.id}">
                      ${Object.keys(ROLE_LABEL).map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${ROLE_LABEL[r]}</option>`).join('')}
                    </select>
                  </td>
                  <td><button class="btn-action-delete" data-user-archive="${u.id}">Archive</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${users.length === 0 ? '<p class="mut" id="no-users" style="margin-top:12px;">No accounts match your search.</p>' : ''}
      </section>
    ` : ''}

    ${state.adminTab === 'audit' ? `
      <p class="mut" style="margin:0 0 14px;font-size:14.5px;">Every log-in, scan, role change, archive, restore and automatic purge is recorded here for accountability. (This session only in the prototype.)</p>
      <section class="admin-table-card">
        <div class="tw">
          <table id="audit-table">
            <thead><tr><th>WHEN</th><th>WHO</th><th>ACTION</th><th>DETAIL</th></tr></thead>
            <tbody>
              ${state.audit.map(a => `
                <tr>
                  <td class="mut mono" style="font-size:13px;white-space:nowrap;">${fmtStamp(a.t)}</td>
                  <td>${esc(a.actor)}</td>
                  <td><span class="chip">${esc(a.action)}</span></td>
                  <td class="mut">${esc(a.target)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${state.audit.length === 0 ? '<p class="mut" id="no-audit" style="margin-top:12px;">Nothing recorded yet.</p>' : ''}
      </section>
    ` : ''}

    ${state.adminTab === 'access' ? `
      <p class="mut" style="margin:0 0 14px;font-size:14.5px;line-height:1.6;">
        <strong>Role-based access control (RBAC) with least privilege.</strong> Permissions are granted by the role on the account, never by what someone selects at log-in.
        This table is generated from the same rules the system enforces.
      </p>
      <section class="admin-table-card">
        <div class="tw">
          <table id="access-table">
            <thead><tr><th>PERMISSION</th>${Object.keys(ROLE_LABEL).map(r => `<th style="text-align:center;">${ROLE_LABEL[r].toUpperCase()}</th>`).join('')}</tr></thead>
            <tbody>
              ${PERMS.map(p => `
                <tr data-perm="${p.key}">
                  <td>${esc(p.label)}</td>
                  ${Object.keys(ROLE_LABEL).map(r => `<td style="text-align:center;" data-cell="${p.key}:${r}">${p.roles.includes(r) ? '<span class="yes">✓</span>' : '<span class="no">—</span>'}</td>`).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    ` : ''}
  `;
}

// ---------- Button and input actions ----------
function attachAdminHandlers() {
  document.querySelectorAll('[data-admin-tab]').forEach(el => {
    el.onclick = () => {
      if (!can('users')) return;
      state.adminTab = el.getAttribute('data-admin-tab');
      state.adminMsg = '';
      render();
    };
  });

  bindSearch('adm-q', 'aq');

  document.querySelectorAll('[data-user-name]').forEach(el => {
    el.onchange = (e) => {
      state.adminMsg = renameUser(el.getAttribute('data-user-name'), e.target.value).msg;
      render();
    };
  });

  document.querySelectorAll('[data-user-role]').forEach(el => {
    el.onchange = (e) => {
      const id = el.getAttribute('data-user-role');
      const newRole = e.target.value;
      const u = userById(id);
      const name = u ? u.name : 'this user';
      const oldLabel = u ? (ROLE_LABEL[u.role] || u.role) : '';
      const newLabel = ROLE_LABEL[newRole] || newRole;
      openConfirm({
        title: 'Change account role?',
        message: `Change ${name}'s role from ${oldLabel} to ${newLabel}?`,
        yesLabel: 'Yes, change role',
        noLabel: 'No',
        onYes: () => {
          state.adminMsg = setUserRole(id, newRole).msg;
          render();
        },
        onNo: () => render()
      });
    };
  });

  document.querySelectorAll('[data-user-archive]').forEach(el => {
    el.onclick = () => {
      const id = el.getAttribute('data-user-archive');
      const u = userById(id);
      const label = u ? `${u.name} (${u.email})` : 'this account';
      openConfirm({
        title: 'Archive account?',
        message: `Move ${label} to the Archive? It can be restored for ${COOLDOWN_DAYS} days before permanent deletion.`,
        yesLabel: 'Yes, archive',
        noLabel: 'No',
        danger: true,
        onYes: () => {
          state.adminMsg = archiveUser(id).msg;
          render();
        }
      });
    };
  });
}
