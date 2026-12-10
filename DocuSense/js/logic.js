// The rules of the system: who can see what, log-in, archive and 30-day cooldown, progress tracking.
// No HTML in this file, so every rule can be tested on its own.

// ---------- Who is logged in, and what they may do ----------
function currentUser() { return state.users.find(u => u.id === state.userId) || null; }
function userById(id) { return state.users.find(u => u.id === id) || null; }
function subjectById(id) { return SUBJECTS.find(s => s.id === id) || null; }

function can(key) {
  const p = PERMS.find(x => x.key === key);
  return !!(p && state.role && p.roles.includes(state.role));
}

function screenAllowed(screen) {
  switch (screen) {
    case 'dash': case 'archive': return !!state.userId;
    case 'scan': return can('scanview');
    case 'students': case 'student': return can('students');
    case 'admin': return can('users');
    default: return false;
  }
}

// ---------- Audit log ----------
function logAudit(action, target, actor) {
  const me = currentUser();
  state.audit.unshift({ t: Date.now(), actor: actor || (me ? me.email : 'anonymous'), action: action, target: target || '' });
  if (state.audit.length > 200) state.audit.length = 200;
}

// ---------- Log in, sign out, register ----------
function normEmail(e) { return String(e || '').trim().toLowerCase(); }

function attemptLogin(emailRaw, pw, now) {
  now = now || Date.now();
  const email = normEmail(emailRaw);
  if (!email || !pw) return { ok: false, msg: 'Enter your email and password.' };

  const rec = state.fails[email] || { n: 0, until: 0 };
  if (rec.until > now) {
    return { ok: false, msg: `Too many failed attempts. Try again in ${Math.ceil((rec.until - now) / 60000)} minute(s).` };
  }

  const u = state.users.find(x => x.email === email && !x.archivedAt);
  const good = !!u && hashPw(u.salt, pw) === u.hash;

  if (!good) {
    rec.n += 1;
    let locked = false;
    if (rec.n >= MAX_FAILS) { rec.until = now + LOCK_MINUTES * 60000; rec.n = 0; locked = true; }
    state.fails[email] = rec;
    logAudit('login.failed', email, email);
    // Same message whether the email exists or not, so attackers cannot discover valid accounts.
    return { ok: false, msg: locked ? `Too many failed attempts. Try again in ${LOCK_MINUTES} minute(s).` : 'Invalid email or password.' };
  }

  delete state.fails[email];
  state.userId = u.id;
  state.role = u.role; // the role comes from the account, never from a button on the form
  logAudit('login.ok', ROLE_LABEL[u.role]);
  return { ok: true };
}

function resetSessionView() {
  state.file = ''; state.upErr = ''; state.busy = false; state.subjectSel = '';
  state.q = ''; state.subF = ''; state.bandF = ''; state.sq = ''; state.sSub = ''; state.aq = '';
  state.studentId = ''; state.scanId = ''; state.layer = -1; state.seg = -1; state.from = 'dash';
  state.adminTab = 'users'; state.adminMsg = ''; state.arMsg = ''; state.dashMsg = '';
}

function signOut(doRender) {
  if (state.userId) logAudit('logout', '');
  state.userId = null;
  state.role = null;
  state.pass = '';
  state.email = '';
  state.authErr = '';
  state.authOk = '';
  resetSessionView();
  state.screen = 'login';
  if (doRender !== false) render();
}

function registerStudent(name, emailRaw, pw, subjects) {
  name = String(name || '').trim();
  const email = normEmail(emailRaw);
  subjects = Array.isArray(subjects) ? subjects : [];
  if (name.length < 2 || name.length > 80) return { ok: false, msg: 'Enter your full name (2 to 80 characters).' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { ok: false, msg: 'Enter a valid email address.' };
  if (String(pw || '').length < MIN_PW || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return { ok: false, msg: `Password must be at least ${MIN_PW} characters and include a letter and a number.` };
  }
  const valid = subjects.filter(id => subjectById(id));
  if (valid.length === 0) return { ok: false, msg: 'Select at least one subject you are enrolled in.' };
  if (state.users.some(u => u.email === email)) {
    return { ok: false, msg: 'That email cannot be registered. Try logging in or resetting your password.' };
  }
  const salt = newSalt();
  state.users.push({
    id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
    name: name, email: email, role: 'student', subjects: valid, salt: salt, hash: hashPw(salt, pw), archivedAt: null
  });
  logAudit('register', email, email);
  return { ok: true };
}

// ---------- What each person may see ----------
function activeScans() { return state.scans.filter(s => !s.archivedAt); }

// A scan is "in scope" when this person is allowed to see it.
function scanInScope(s) {
  if (!state.userId) return false;
  if (state.role === 'student') return s.ownerId === state.userId;
  if (state.role === 'faculty') {
    const sub = subjectById(s.subjectId);
    return s.ownerId === state.userId || (!!sub && sub.facultyId === state.userId);
  }
  return state.role === 'admin'; // admin: metadata only (the screens never show content)
}

function visibleScans() { return activeScans().filter(scanInScope); }
function archivedScansInScope() { return state.scans.filter(s => s.archivedAt && scanInScope(s) && state.role !== 'admin'); }
function archivedUsers() { return can('users') ? state.users.filter(u => u.archivedAt) : []; }
function archiveCount() { return archivedScansInScope().length + archivedUsers().length; }

// Subjects this person can choose when uploading.
function mySubjects() {
  const me = currentUser();
  if (!me) return [];
  if (state.role === 'student') return SUBJECTS.filter(s => me.subjects.includes(s.id));
  if (state.role === 'faculty') return SUBJECTS.filter(s => s.facultyId === me.id);
  return [];
}

function openScan(id, from) {
  const s = state.scans.find(x => x.id === id);
  if (!can('scanview') || !s || s.archivedAt || !scanInScope(s)) return false;
  state.scanId = id;
  state.from = from || 'dash';
  go('scan');
  return true;
}

// ---------- Upload and scan ----------
const ALLOWED_EXT = ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt'];
function fileError(name) {
  if (!name) return 'Choose a file first. Empty uploads are rejected.';
  const ext = String(name).split('.').pop().toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) return 'That file type is not supported. Accepted types: PDF, DOC, DOCX, TXT, RTF, ODT.';
  return '';
}

function createScan(fileName, subjectId) {
  if (!can('upload')) return { ok: false, msg: 'Admin accounts cannot upload documents (403).' };
  const fe = fileError(fileName);
  if (fe) return { ok: false, msg: fe };
  if (!mySubjects().some(s => s.id === subjectId)) return { ok: false, msg: 'Select one of your subjects first.' };
  const pre = [[68, 76, 30, 62], [42, 48, 25, 38], [80, 85, 50, 75]][state.scans.length % 3];
  const scan = {
    id: 'n' + state.scans.length + Date.now(),
    name: fileName, ownerId: state.userId, subjectId: subjectId,
    date: todayISO(), at: Date.now(), words: 1450, layers: pre,
    flags: overall(pre) > 50 ? [1, 3, 5] : [3], archivedAt: null
  };
  state.scans.unshift(scan);
  logAudit('scan.created', fileName);
  return { ok: true, scan: scan };
}

// ---------- Archive and the 30-day cooldown ----------
const DAY_MS = 86400000;

function daysLeft(item, now) {
  now = now || Date.now();
  return Math.max(0, Math.ceil((item.archivedAt + COOLDOWN_DAYS * DAY_MS - now) / DAY_MS));
}

function archiveScan(id) {
  const s = state.scans.find(x => x.id === id);
  if (!can('archive') || state.role === 'admin' || !s || s.archivedAt || !scanInScope(s)) return false;
  s.archivedAt = Date.now();
  s.archivedBy = state.userId;
  logAudit('scan.archived', s.name);
  return true;
}

function restoreScan(id) {
  const s = state.scans.find(x => x.id === id);
  if (!can('archive') || state.role === 'admin' || !s || !s.archivedAt || !scanInScope(s)) return false;
  s.archivedAt = null;
  s.archivedBy = null;
  logAudit('scan.restored', s.name);
  return true;
}

// Permanently removes anything archived for COOLDOWN_DAYS or more. Runs on every screen change.
function purgeExpired(now) {
  now = now || Date.now();
  const expired = x => x.archivedAt && now - x.archivedAt >= COOLDOWN_DAYS * DAY_MS;
  const goneUsers = state.users.filter(expired);
  goneUsers.forEach(u => logAudit('purge.account', u.email, 'system'));
  state.users = state.users.filter(u => !expired(u));
  const goneIds = goneUsers.map(u => u.id);
  const goneScans = state.scans.filter(s => expired(s) || goneIds.includes(s.ownerId));
  goneScans.forEach(s => logAudit('purge.scan', s.name, 'system'));
  state.scans = state.scans.filter(s => !goneScans.includes(s));
  return goneUsers.length + goneScans.length;
}

// ---------- Admin: accounts ----------
function activeAdmins() { return state.users.filter(u => u.role === 'admin' && !u.archivedAt).length; }

function renameUser(id, name) {
  if (!can('users')) return { ok: false, msg: 'Not allowed.' };
  const u = userById(id);
  name = String(name || '').trim();
  if (!u) return { ok: false, msg: 'Account not found.' };
  if (!name) return { ok: false, msg: 'Name cannot be empty.' };
  if (name.length > 80) return { ok: false, msg: 'Name is too long (80 characters max).' };
  u.name = name;
  logAudit('user.renamed', u.email);
  return { ok: true, msg: 'Name updated.' };
}

function setUserRole(id, role) {
  if (!can('users')) return { ok: false, msg: 'Not allowed.' };
  const u = userById(id);
  if (!u || !ROLE_LABEL[role]) return { ok: false, msg: 'Account or role not found.' };
  if (id === state.userId && role !== 'admin') return { ok: false, msg: 'You cannot demote yourself.' };
  if (u.role === 'admin' && role !== 'admin' && activeAdmins() < 2) return { ok: false, msg: 'You cannot demote the last remaining Admin.' };
  const old = u.role;
  u.role = role;
  logAudit('user.role', `${u.email}: ${ROLE_LABEL[old]} -> ${ROLE_LABEL[role]}`);
  return { ok: true, msg: `Role updated. It takes effect at ${u.name}’s next login.` };
}

function archiveUser(id) {
  if (!can('users')) return { ok: false, msg: 'Not allowed.' };
  const u = userById(id);
  if (!u || u.archivedAt) return { ok: false, msg: 'Account not found.' };
  if (id === state.userId) return { ok: false, msg: 'You cannot archive your own account.' };
  if (u.role === 'admin' && activeAdmins() < 2) return { ok: false, msg: 'You cannot archive the last remaining Admin.' };
  u.archivedAt = Date.now();
  logAudit('user.archived', u.email);
  return { ok: true, msg: `Account archived. ${u.name} can no longer log in. It can be restored for ${COOLDOWN_DAYS} days, then it is permanently deleted.` };
}

function restoreUser(id) {
  if (!can('users')) return { ok: false, msg: 'Not allowed.' };
  const u = userById(id);
  if (!u || !u.archivedAt) return { ok: false, msg: 'Account not found.' };
  u.archivedAt = null;
  logAudit('user.restored', u.email);
  return { ok: true, msg: `${u.name}’s account was restored.` };
}

// ---------- Tracking and progress (per subject, per student) ----------
function sortedByTime(list) {
  return list.slice().sort((a, b) => (a.at || Date.parse(a.date)) - (b.at || Date.parse(b.date)));
}

// A student's active scans, oldest first. Only what the current person is allowed to see.
function scansOf(userId, subjectId) {
  return sortedByTime(activeScans().filter(s => s.ownerId === userId && (!subjectId || s.subjectId === subjectId) && scanInScope(s)));
}

// Higher score = more AI-like signals, so "rising" is the direction to watch.
function trendOf(scores) {
  if (scores.length < 2) return 'new';
  const d = scores[scores.length - 1] - scores[scores.length - 2];
  return d >= 5 ? 'rising' : d <= -5 ? 'falling' : 'steady';
}

function subjectProgress(userId, subjectId) {
  const sub = subjectById(subjectId);
  const list = scansOf(userId, subjectId);
  const scores = list.map(s => overall(s.layers));
  const submitted = list.length;
  const latest = submitted ? scores[submitted - 1] : null;
  const avg = submitted ? Math.round(scores.reduce((a, b) => a + b, 0) / submitted) : null;
  let status = 'In progress';
  if (submitted === 0) status = 'Not started';
  else if (latest > 70) status = 'Needs attention';
  else if (submitted >= sub.required) status = 'Complete';
  return {
    subject: sub, submitted: submitted, required: sub.required,
    pct: Math.min(100, Math.round(submitted / sub.required * 100)),
    latest: latest, avg: avg, trend: trendOf(scores), status: status, scores: scores, scans: list
  };
}

// Subjects to show progress for, for one student, limited to what the viewer may see.
function progressSubjects(userId) {
  const u = userById(userId);
  if (!u) return [];
  const mine = state.role === 'faculty' ? SUBJECTS.filter(s => s.facultyId === state.userId) : SUBJECTS;
  return mine.filter(s => u.subjects.includes(s.id));
}

function studentStats(userId) {
  const list = scansOf(userId);
  const scores = list.map(s => overall(s.layers));
  return {
    count: list.length,
    avg: list.length ? Math.round(scores.reduce((a, b) => a + b, 0) / list.length) : null,
    latest: list.length ? scores[scores.length - 1] : null,
    high: scores.filter(v => v > 70).length,
    flagged: list.reduce((n, s) => n + s.flags.length, 0),
    last: list.length ? list[list.length - 1].date : null,
    trend: trendOf(scores),
    scans: list
  };
}

// Students a Faculty / Instructor can track: enrolled in at least one of their subjects.
function facultyStudents() {
  if (!can('students')) return [];
  const mine = SUBJECTS.filter(s => s.facultyId === state.userId).map(s => s.id);
  return state.users
    .filter(u => u.role === 'student' && !u.archivedAt && u.subjects.some(id => mine.includes(id)))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function matches(text, q) {
  return String(text).toLowerCase().includes(String(q || '').trim().toLowerCase());
}
