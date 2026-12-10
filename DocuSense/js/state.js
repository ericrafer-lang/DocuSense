// What the app currently remembers (who is logged in, screen, scans, users...).

const state = {
  screen: 'login', // 'login' | 'register' | 'forgot' | 'dash' | 'scan' | 'students' | 'student' | 'archive' | 'admin'

  // --- Session. Set ONLY by a successful log-in. The role always comes from the account. ---
  userId: null,
  role: null, // 'student' | 'faculty' | 'admin' (read from the account at log-in)

  // --- Log in / register form values ---
  email: '',
  pass: '',
  reg: { name: '', email: '', subjects: [] },
  authErr: '',
  authOk: '',
  fails: {}, // failed log-in counter per email: { 'a@b.com': { n: 2, until: 0 } }

  // --- Upload ---
  file: '',
  subjectSel: '',
  upErr: '',
  busy: false,

  // --- Scan view ---
  scanId: 's1',
  layer: -1,
  seg: -1,
  from: 'dash', // where the Back button on the scan screen returns to

  // --- Search and filters ---
  q: '',        // dashboard search
  subF: '',     // dashboard subject filter ('' = all)
  bandF: '',    // dashboard score filter ('' = all)
  sq: '',       // students screen search
  sSub: '',     // students screen subject filter
  aq: '',       // admin user search
  studentId: '',

  // --- Admin ---
  adminTab: 'users', // 'users' | 'audit' | 'access'
  adminMsg: '',
  arMsg: '',
  dashMsg: '',

  audit: [], // { t, actor, action, target }

  // Sample scans. ownerId = student's user id. date is YYYY-MM-DD.
  // archivedAt = null while active; a timestamp once archived (30-day cooldown starts).
  scans: [
    { id: 's1', name: 'Chapter2_Literature_Review.docx', ownerId: 'u3', subjectId: 'sub1', date: '2026-10-21', words: 1284, layers: [72, 81, 30, 64], flags: [1, 3, 5], archivedAt: null },
    { id: 's2', name: 'Intro_Draft.txt', ownerId: 'u5', subjectId: 'sub2', date: '2026-10-19', words: 842, layers: [28, 35, 30, 22], flags: [], archivedAt: null },
    { id: 's3', name: 'Methodology_v2.pdf', ownerId: 'u3', subjectId: 'sub1', date: '2026-10-17', words: 2310, layers: [48, 55, 30, 41], flags: [3], archivedAt: null },
    { id: 's4', name: 'Reflection_Essay.docx', ownerId: 'u3', subjectId: 'sub4', date: '2026-10-14', words: 956, layers: [85, 88, 60, 79], flags: [1, 3, 5], archivedAt: null },
    { id: 's5', name: 'Chapter1_Introduction.docx', ownerId: 'u3', subjectId: 'sub1', date: '2026-10-05', words: 1120, layers: [30, 36, 25, 28], flags: [], archivedAt: null },
    { id: 's6', name: 'Chapter1_Introduction.docx', ownerId: 'u5', subjectId: 'sub1', date: '2026-10-08', words: 1010, layers: [44, 52, 30, 40], flags: [3], archivedAt: null },
    { id: 's7', name: 'Technical_Report_Draft.pdf', ownerId: 'u5', subjectId: 'sub2', date: '2026-10-24', words: 1730, layers: [58, 66, 40, 55], flags: [3], archivedAt: null },
    { id: 's8', name: 'Process_Description.docx', ownerId: 'u6', subjectId: 'sub2', date: '2026-10-22', words: 690, layers: [36, 41, 30, 33], flags: [], archivedAt: null },
    { id: 's9', name: 'Risk_Assessment.docx', ownerId: 'u6', subjectId: 'sub3', date: '2026-10-25', words: 1520, layers: [76, 83, 35, 70], flags: [1, 3, 5], archivedAt: null },
    { id: 's10', name: 'Security_Policy_Paper.pdf', ownerId: 'u7', subjectId: 'sub3', date: '2026-10-20', words: 1980, layers: [25, 30, 20, 22], flags: [], archivedAt: null }
  ],

  // Sample accounts. Passwords are stored as salted SHA-256 hashes, never as plain text.
  // Demo log-ins are listed in README.md. subjects = subjects a student is enrolled in.
  users: [
    { id: 'u1', name: 'System Admin', email: 'admin@school.edu', role: 'admin', subjects: [], salt: 'a1f3c9d2', hash: '55730bf903440f5c036114d56a9d1c9f7626c292aecb38910b790da20fcd2e18', archivedAt: null },
    { id: 'u2', name: 'Prof. R. Dela Cruz', email: 'instructor@school.edu', role: 'faculty', subjects: [], salt: 'b7e41a05', hash: '97ad6ae959360f796b744a02b1174b8e4b8911982fac31c22cabe1ed0277f2d0', archivedAt: null },
    { id: 'u3', name: 'Sample Student', email: 'student@school.edu', role: 'student', subjects: ['sub1', 'sub4'], salt: 'c93d2e18', hash: '87a4c8068d3fac3ce19a6812094378f276baec99a01f15598d8d4bffa70a43c7', archivedAt: null },
    { id: 'u4', name: 'Prof. L. Mendoza', email: 'mendoza@school.edu', role: 'faculty', subjects: [], salt: 'd04b7f6a', hash: 'bc5cba0319ae96cda8303e1d522e6fdcbf7c17d0c72a94f89775042630a08229', archivedAt: null },
    { id: 'u5', name: 'Maria Santos', email: 'maria@school.edu', role: 'student', subjects: ['sub1', 'sub2'], salt: 'e5a8913c', hash: '3ccc39192f9ce730a38678c09ace0c26dfc9a2eeee9e9510be272dc7279ab512', archivedAt: null },
    { id: 'u6', name: 'Juan Reyes', email: 'juan@school.edu', role: 'student', subjects: ['sub2', 'sub3'], salt: 'f61c0d47', hash: '2efacdafc132da20171e988245443e7fb85929182e9a03d79c87319ca6add8ab', archivedAt: null },
    { id: 'u7', name: 'Ana Lim', email: 'ana@school.edu', role: 'student', subjects: ['sub3', 'sub4'], salt: '0a7be2d9', hash: 'fc205105954e0e2dfec425c1d53a2a8350c6769010fd6061854932abf16a1dc6', archivedAt: null }
  ]
};
