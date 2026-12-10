# DocuSense

Open `index.html` in a browser. No install needed. Keep all folders together.

## Demo log-ins (prototype only)

There is no role picker. Your role comes from the account.

| Role | Email | Password |
|---|---|---|
| Admin | admin@school.edu | Admin@2026 |
| Faculty / Instructor (IT 311, ENG 201) | instructor@school.edu | Faculty@2026 |
| Faculty / Instructor (IT 322, GE 105) | mendoza@school.edu | Faculty@2026 |
| Student (IT 311, GE 105) | student@school.edu | Student@2026 |
| Other students | maria@, juan@, ana@school.edu | Student@2026 |

Delete the "Demo accounts" box in `js/screens/auth.js` before any real use.

## Where to edit

| To change | Open |
|---|---|
| Colors and theme | `css/variables.css` |
| Layer names and **weights** (must total 100) | `js/data.js` |
| Subjects, required submissions, who handles each | `js/data.js` (`SUBJECTS`) |
| Who can do what (also shown in Admin > Access) | `js/data.js` (`PERMS`) |
| 30-day cooldown, lock-out limits, password length | `js/data.js` (bottom) |
| Sample scans and accounts | `js/state.js` |
| The rules (access, log-in, archive, progress) | `js/logic.js` |
| Score bands, text escaping, password hashing | `js/helpers.js` |
| Log in / register / significance text | `js/screens/auth.js` |
| Dashboard (grouped by subject, search, progress) | `js/screens/dashboard.js` |
| Scan result (weights, Reader) | `js/screens/scan.js` |
| Students tracking (Faculty / Instructor) | `js/screens/students.js` |
| Archive | `js/screens/archive.js` |
| Admin (users, audit log, access matrix) | `js/screens/admin.js` |
| Extra styles (progress, weights, archive) | `css/tracking.css` |

## Rules

- In each screen file, the top part is the layout and the bottom part is what the buttons do.
- Do not reorder the `<script>` lines in `index.html`; `app.js` must stay last.
- Never remove `esc()` around typed text (names, emails, file names). It stops injected HTML.
- This is a front-end prototype: data lives in the browser and resets on refresh. Real security
  (password storage, lock-outs, access checks) must be repeated on a server before deployment.
