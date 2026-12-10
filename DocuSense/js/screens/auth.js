// Log in, Create account and Reset password screens.


function renderAuthView() {
  const regSubs = state.reg.subjects;
  return `
    <div class="app">
      <div class="row" style="min-height:100vh;align-items:stretch;gap:0;">
        <!-- Left hero: purpose and significance of the study -->
        <div style="flex:1 1 500px;background:var(--color-hero-bg);color:#FFFFFF;padding:44px 48px;display:flex;flex-direction:column;justify-content:space-between;gap:24px;border-right:1px solid rgba(0,0,0,0.1);">
          <div>
            <div class="brand" style="color:#FFFFFF;margin-bottom:28px;font-size:26px;font-weight:800;letter-spacing:-0.5px;">
              <span>Docu<span style="color:#D99B26;">Sense</span></span>
            </div>

            <div class="eyebrow-pill">
              <span class="dot"></span>
              <span class="text">Exploring Identifying Tool</span>
            </div>

            <div style="margin-bottom:22px;">
              <h1 style="font-size:40px;line-height:1.2;margin:0 0 0;font-weight:800;letter-spacing:-0.5px;color:#FFFFFF;">
                AI is one of the most<br>
                significant<br>
                <span style="color:#D99B26;">technological</span><br>
                <span style="color:#D99B26;">advancements.</span>
              </h1>

              <div style="width:100%;max-width:480px;height:3px;background:linear-gradient(90deg, #D99B26 0%, #D99B26 68%, rgba(217, 155, 38, 0.05) 100%);border-radius:2px;margin:20px 0 20px;"></div>

              <p style="font-size:15.5px;line-height:1.6;margin:0;color:var(--color-text-sub-on-maroon);max-width:500px;">
                Difficulty of accurately and efficiently identifying AI-generated content in academic documents using existing plagiarism detection.
              </p>
            </div>

            <!-- Significance of the study -->
            <div id="significance" style="max-width:520px;">
              <div style="font-size:12.5px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase;color:#D99B26;margin-bottom:10px;"></div>
              <div class=""><strong></strong><span></span></div>
              <div class=""><strong></strong><span></span></div>
              <div class=""><strong></strong><span></span></div>
            </div>
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.14);padding-top:18px;">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px;">
              <span style="font-size:15px;color:var(--color-gold);font-weight:800;letter-spacing:0.2px;">City College of Tagaytay</span>
              <span style="color:rgba(255,255,255,0.3);font-size:12px;">&bull;</span>
              <span style="font-size:13.5px;color:var(--color-text-sub-on-maroon);">School of Computer Studies</span>
            </div>
            <div style="font-size:13px;color:rgba(235, 216, 220, 0.8);">
              Researchers: Bartiana, Elloso, Flores, Rafer &nbsp;|&nbsp; Adviser: Mr. Angelito Caraan &nbsp;|&nbsp; 2026
            </div>
          </div>
        </div>

        <!-- Right form section -->
        <div style="flex:1 1 420px;display:flex;align-items:center;justify-content:center;padding:36px 24px;background:var(--color-bg-page);">
          <div class="auth-card">
            ${state.screen === 'login' ? `
              <h2 class="auth-title">Log in</h2>
              <p class="auth-subtitle">Use your school account. Your role is assigned by an Admin.</p>

              <label class="auth-lbl" for="em">Email</label>
              <input id="em" class="auth-inp" type="email" autocomplete="username" maxlength="120" placeholder="you@school.edu" value="${esc(state.email)}">

              <label class="auth-lbl" for="pw">Password</label>
              <input id="pw" class="auth-inp" type="password" autocomplete="current-password" maxlength="128" placeholder="Password" value="${esc(state.pass)}">

              ${state.authErr ? `<div class="note" style="background:#FFE4E8;color:#9F1239;border-left-color:#9F1239;margin-top:14px;" role="alert" id="auth-err">${esc(state.authErr)}</div>` : ''}
              ${state.authOk ? `<div class="note" role="status" style="margin-top:14px;" id="auth-ok">${esc(state.authOk)}</div>` : ''}

              <button class="auth-btn-primary" id="btn-do-login">Log in</button>

              <div class="auth-links">
                <button class="auth-link" id="link-to-forgot">Forgot password?</button>
                <button class="auth-link" id="link-to-register">Create account</button>
              </div>

              <!-- DEMO Accounts: delete this block before real use -->
              <details class="demo-box" id="demo-accounts">
                
                <div>Admin: admin@school.edu / 12345678</div>
                <div>Faculty / Instructor: instructor@school.edu / 12345678</div>
                <div>Student: student@school.edu / 12345678</div>
              </details>
            ` : ''}

            ${state.screen === 'register' ? `
              <h2 class="auth-title">Create account</h2>
              <p class="auth-subtitle">New accounts are always Students. Faculty / Instructors are assigned by an Admin.</p>

              <label class="auth-lbl" for="rn">Full name</label>
              <input id="rn" class="auth-inp" type="text" autocomplete="name" maxlength="80" placeholder="Juan Dela Cruz" value="${esc(state.reg.name)}">

              <label class="auth-lbl" for="re">Email</label>
              <input id="re" class="auth-inp" type="email" autocomplete="username" maxlength="120" placeholder="you@school.edu" value="${esc(state.reg.email)}">

              <label class="auth-lbl" for="rp">Password</label>
              <input id="rp" class="auth-inp" type="password" autocomplete="new-password" maxlength="128" placeholder="At least ${MIN_PW} characters, with a letter and a number" value="">

              
               
              

              ${state.authErr ? `<div class="note" style="background:#FFE4E8;color:#9F1239;border-left-color:#9F1239;margin-top:14px;" role="alert" id="auth-err">${esc(state.authErr)}</div>` : ''}

              <button class="auth-btn-primary" id="btn-do-register">Register</button>
              <div class="auth-links" style="justify-content:flex-start;">
                <button class="auth-link" id="link-to-login-1">Back to log in</button>
              </div>
            ` : ''}

            ${state.screen === 'forgot' ? `
              <h2 class="auth-title">Reset password</h2>
              <p class="auth-subtitle">A one-time token is issued and expires after 1 hour.</p>

              <label class="auth-lbl" for="fe">Email</label>
              <input id="fe" class="auth-inp" type="email" maxlength="120" placeholder="you@school.edu" value="${esc(state.email)}">

              ${state.authOk ? `<div class="note" role="status" style="margin-top:14px;" id="auth-ok">${esc(state.authOk)}</div>` : ''}

              <button class="auth-btn-primary" id="btn-do-forgot">Send reset token</button>
              <div class="auth-links" style="justify-content:flex-start;">
                <button class="auth-link" id="link-to-login-2">Back to log in</button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---------- Button and input actions ----------
function attachAuthHandlers() {
  const emInput = document.getElementById('em');
  if (emInput) emInput.oninput = (e) => state.email = e.target.value;

  const pwInput = document.getElementById('pw');
  if (pwInput) pwInput.oninput = (e) => state.pass = e.target.value;

  // Pressing Enter submits the form.
  ['em', 'pw'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onkeydown = (e) => { if (e.key === 'Enter') document.getElementById('btn-do-login').click(); };
  });

  const btnDoLogin = document.getElementById('btn-do-login');
  if (btnDoLogin) {
    btnDoLogin.onclick = () => {
      const email = document.getElementById('em').value;
      const pw = document.getElementById('pw').value;
      const r = attemptLogin(email, pw);
      state.pass = ''; // never keep the password in memory longer than needed
      if (!r.ok) {
        state.email = email;
        state.authErr = r.msg;
        render();
      } else {
        go('dash');
      }
    };
  }

  const linkToForgot = document.getElementById('link-to-forgot');
  if (linkToForgot) linkToForgot.onclick = () => go('forgot');

  const linkToRegister = document.getElementById('link-to-register');
  if (linkToRegister) linkToRegister.onclick = () => go('register');

  const linkToLogin1 = document.getElementById('link-to-login-1');
  if (linkToLogin1) linkToLogin1.onclick = () => go('login');

  const linkToLogin2 = document.getElementById('link-to-login-2');
  if (linkToLogin2) linkToLogin2.onclick = () => go('login');

  // Register
  const rn = document.getElementById('rn');
  if (rn) rn.oninput = (e) => state.reg.name = e.target.value;
  const re = document.getElementById('re');
  if (re) re.oninput = (e) => state.reg.email = e.target.value;

  document.querySelectorAll('[data-reg-sub]').forEach(el => {
    el.onchange = () => {
      const id = el.getAttribute('data-reg-sub');
      const set = new Set(state.reg.subjects);
      if (el.checked) set.add(id); else set.delete(id);
      state.reg.subjects = Array.from(set);
    };
  });

  const btnDoRegister = document.getElementById('btn-do-register');
  if (btnDoRegister) {
    btnDoRegister.onclick = () => {
      const pw = document.getElementById('rp').value;
      const r = registerStudent(state.reg.name, state.reg.email, pw, state.reg.subjects);
      if (!r.ok) {
        state.authErr = r.msg;
        render();
      } else {
        const email = normEmail(state.reg.email);
        state.reg = { name: '', email: '', subjects: [] };
        go('login');
        state.email = email;
        state.authOk = 'Account created as a Student. Log in to continue.';
        render();
      }
    };
  }

  const btnDoForgot = document.getElementById('btn-do-forgot');
  if (btnDoForgot) {
    btnDoForgot.onclick = () => {
      const v = document.getElementById('fe').value;
      state.email = v;
      logAudit('reset.requested', normEmail(v), normEmail(v) || 'anonymous');
      // Same message whether or not the email has an account.
      state.authOk = 'If that email belongs to an account, a one-time reset token was issued (demo only, no email is sent). It expires in 1 hour.';
      render();
    };
  }
}
