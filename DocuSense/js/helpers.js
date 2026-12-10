// Score bands, overall score formula, text safety, password hashing and screen switching.

function band(s) {
  if (s > 70) return { n: 'High', c: '#9F1239', bg: '#FFE4E8', t: 'This warrants a conversation with the author, not a finding on its own.' };
  if (s > 50) return { n: 'Moderate', c: '#9A3412', bg: '#FFEDD5', t: 'Read all four layers before drawing conclusions.' };
  if (s > 30) return { n: 'Low to moderate', c: '#854D0E', bg: '#FEF9C3', t: 'Some flags, but most patterns resemble human writing.' };
  return { n: 'Low', c: '#166534', bg: '#DCFCE7', t: 'Consistent with a human-written paper.' };
}

// Weighted overall score. Weights come from LY in data.js.
function rawOverall(l) {
  return LY.reduce((sum, layer, i) => sum + l[i] * layer.w, 0) / 100;
}
function overall(l) {
  return Math.round(rawOverall(l));
}

// ---------- Text safety ----------
// Every user-typed value (names, emails, file names) goes through esc() before it is put on the page.
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Dates ----------
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(iso) {
  const p = String(iso).split('-');
  if (p.length !== 3) return iso;
  return `${MONTHS[parseInt(p[1], 10) - 1]} ${parseInt(p[2], 10)}, ${p[0]}`;
}
function fmtStamp(ms) {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${hh}:${mm}`;
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------- Password hashing (SHA-256, works offline, no library needed) ----------
const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function sha256(msg) {
  const bytes = Array.from(new TextEncoder().encode(msg));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
  for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 255);
  for (let i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 255);

  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < bytes.length; i += 64) {
    const w = new Array(64);
    for (let t = 0; t < 16; t++) {
      w[t] = (bytes[i + 4 * t] << 24) | (bytes[i + 4 * t + 1] << 16) | (bytes[i + 4 * t + 2] << 8) | bytes[i + 4 * t + 3];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[t] + w[t]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H = [(H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0, (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0];
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

function hashPw(salt, pw) { return sha256(salt + ':' + pw); }

function newSalt() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    return Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(16).slice(2, 10) + Date.now().toString(16);
}

// ---------- Screen switching ----------
// Every screen change passes through here, so access rules cannot be skipped by a button.
function go(screen) {
  const authScreens = ['login', 'register', 'forgot'];
  if (authScreens.includes(screen)) {
    if (state.userId) signOut(false); // reaching an auth screen while logged in ends the session
  } else if (!state.userId) {
    screen = 'login';
  } else if (!screenAllowed(screen)) {
    screen = 'dash';
  }
  purgeExpired();
  state.screen = screen;
  state.authErr = '';
  state.authOk = '';
  state.adminMsg = '';
  state.arMsg = '';
  state.dashMsg = '';
  state.seg = -1;
  state.layer = -1;
  render();
}

// ---------- Confirmation modal (Yes / No) ----------
function openConfirm({ title, message, yesLabel = 'Yes', noLabel = 'No', danger = false, onYes, onNo }) {
  const existing = document.getElementById('confirm-modal');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'confirm-modal';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'confirm-title');

  backdrop.innerHTML = `
    <div class="modal-box">
      <h2 class="h2" id="confirm-title" style="margin:0 0 8px;">${esc(title)}</h2>
      <p class="mut" style="margin:0 0 20px;line-height:1.5;">${esc(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn ghost" id="confirm-no">${esc(noLabel)}</button>
        <button type="button" class="btn ${danger ? 'danger' : ''}" id="confirm-yes">${esc(yesLabel)}</button>
      </div>
    </div>
  `;

  const close = (confirmed) => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
    if (confirmed && onYes) onYes();
    else if (!confirmed && onNo) onNo();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close(false);
  };

  document.body.appendChild(backdrop);
  document.addEventListener('keydown', onKey);
  backdrop.onclick = (e) => { if (e.target === backdrop) close(false); };
  document.getElementById('confirm-no').onclick = () => close(false);
  document.getElementById('confirm-yes').onclick = () => close(true);
  document.getElementById('confirm-no').focus();
}
