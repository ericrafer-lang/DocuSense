// Starts the app and decides which screen to show. Must load last.

function render() {
  const root = document.getElementById('root');
  const authScreens = ['login', 'register', 'forgot'];

  // Safety net: nobody can be shown a screen their role is not allowed to see.
  if (!authScreens.includes(state.screen)) {
    if (!state.userId) state.screen = 'login';
    else if (!screenAllowed(state.screen)) state.screen = 'dash';
    else if (state.screen === 'scan') {
      const x = state.scans.find(y => y.id === state.scanId);
      if (!x || x.archivedAt || !scanInScope(x)) state.screen = 'dash';
    } else if (state.screen === 'student' && !facultyStudents().some(u => u.id === state.studentId)) {
      state.screen = 'students';
    }
  }

  if (authScreens.includes(state.screen)) {
    root.innerHTML = renderAuthView();
  } else {
    root.innerHTML = `
      <div class="app">
        ${renderBar()}
        <main class="wrap">
          ${state.screen === 'dash' ? renderDashboard() : ''}
          ${state.screen === 'scan' ? renderScanView() : ''}
          ${state.screen === 'students' ? renderStudentsView() : ''}
          ${state.screen === 'student' ? renderStudentDetail() : ''}
          ${state.screen === 'archive' ? renderArchiveView() : ''}
          ${state.screen === 'admin' ? renderAdminView() : ''}
        </main>
      </div>
    `;
  }

  attachHandlers();
}

// Text box that filters as you type and keeps the cursor in place after the screen redraws.
function bindSearch(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
  el.oninput = (e) => {
    const pos = e.target.selectionStart;
    state[key] = e.target.value;
    render();
    const again = document.getElementById(id);
    if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (_) { } }
  };
}

function attachHandlers() {
  attachNavbarHandlers();
  attachAuthHandlers();
  attachDashboardHandlers();
  attachScanHandlers();
  attachStudentsHandlers();
  attachArchiveHandlers();
  attachAdminHandlers();
}

// Initial render
render();
