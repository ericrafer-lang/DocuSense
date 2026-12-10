// Top navigation bar. Tabs shown depend on the logged-in role.

function renderBar() {
  const n = archiveCount();
  const tab = (id, label, active) => `<button class="${active ? 'nav-tab-gold' : 'nav-btn-ghost'}" id="${id}">${label}</button>`;
  return `
    <header class="bar">
      <div class="brand" id="brand-logo-home" title="DocuSense Home">
        <span>Docu<span class="brand-gold">Sense</span></span>
      </div>
      <nav class="row" style="gap:14px;align-items:center;">
        ${tab('btn-nav-dash', 'Dashboard', state.screen === 'dash' || state.screen === 'scan')}
        ${can('students') ? tab('btn-nav-students', 'Students', state.screen === 'students' || state.screen === 'student') : ''}
        ${tab('btn-nav-archive', `Archive${n ? ' (' + n + ')' : ''}`, state.screen === 'archive')}
        ${can('users') ? tab('btn-nav-admin', 'Admin', state.screen === 'admin') : ''}
        <button class="nav-btn-ghost" id="btn-sign-out">Sign out</button>
      </nav>
    </header>
  `;
}

// ---------- Button and input actions ----------
function attachNavbarHandlers() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('brand-logo-home', () => go('dash'));
  on('btn-nav-dash', () => go('dash'));
  on('btn-nav-students', () => go('students'));
  on('btn-nav-archive', () => go('archive'));
  on('btn-nav-admin', () => go('admin'));
  on('btn-sign-out', () => {
    openConfirm({
      title: 'Sign out?',
      message: 'Are you sure you want to sign out of your account?',
      yesLabel: 'Yes, sign out',
      noLabel: 'No',
      onYes: () => signOut()
    });
  });
}
