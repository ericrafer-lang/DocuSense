// SAMPLE DATA and SYSTEM RULES. Edit layer names/weights, subjects, sample text and permissions here.

// ---------- Detection layers (weights must add up to 100) ----------
const LY = [
  { n: 'Stylometric', w: 30, d: 'Sentence-length variation and lexical diversity.' },
  { n: 'Semantic', w: 35, d: 'Hedging phrases, boilerplate openers, transition cadence.' },
  { n: 'Metadata', w: 15, d: 'Author field and timestamp gap. Circumstantial only.' },
  { n: 'Classifier', w: 20, d: 'AI-signature phrases and starter repetition (rule-based).' }
];

// ---------- Sample passages used by the Reader (faculty only) ----------
const SEG = [
  { t: 'Digital learning platforms have changed how students submit and revise coursework across the college.' },
  { t: 'It is important to note that technology plays a crucial role in modern education, and it is worth noting that outcomes may vary.', ly: 1, why: 'Hedging phrases and a boilerplate sentence opener.' },
  { t: 'In our survey of three sections, most respondents reported using the portal at least twice a week.' },
  { t: 'Furthermore, this comprehensive approach underscores the multifaceted nature of student engagement. Moreover, it fosters a holistic understanding.', ly: 3, why: 'Dense AI-signature phrases and repeated sentence starters.' },
  { t: 'We did not control for course load, so these figures should be read as a rough indication only.' },
  { t: 'The system improves efficiency. The system improves accuracy. The system improves outcomes for every learner involved.', ly: 0, why: 'Uniform sentence length and low lexical diversity.' }
];

const WK = [34, 41, 38, 52, 47, 58, 44, 49];

// ---------- Roles ----------
// Role keys are what the code checks. Labels are what people read.
const ROLE_LABEL = { student: 'Student', faculty: 'Faculty / Instructor', admin: 'Admin' };

// ---------- Subjects ----------
// required = how many documents a student is expected to submit for the subject.
// facultyId = the Faculty / Instructor who handles it.
const SUBJECTS = [
  { id: 'sub1', code: 'IT 311', name: 'Research Methods', facultyId: 'u2', required: 3 },
  { id: 'sub2', code: 'ENG 201', name: 'Technical Writing', facultyId: 'u2', required: 3 },
  { id: 'sub3', code: 'IT 322', name: 'Information Assurance', facultyId: 'u4', required: 2 },
  { id: 'sub4', code: 'GE 105', name: 'Ethics', facultyId: 'u4', required: 2 }
];

// ---------- Permissions (single source of truth) ----------
// The code enforces these AND the Admin > Access tab displays them, so they can never disagree.
const PERMS = [
  { key: 'upload', label: 'Upload and scan a document', roles: ['student', 'faculty'] },
  { key: 'scanview', label: 'Open a scan result (scores and weighted breakdown)', roles: ['student', 'faculty'] },
  { key: 'reader', label: 'Passage-level Reader and flag explanations', roles: ['faculty'] },
  { key: 'students', label: 'Track students (detailed records and subject progress)', roles: ['faculty'] },
  { key: 'archive', label: 'Archive and restore records in their own scope', roles: ['student', 'faculty', 'admin'] },
  { key: 'overview', label: 'System overview (scan metadata only, no document content)', roles: ['admin'] },
  { key: 'users', label: 'Manage accounts and roles', roles: ['admin'] },
  { key: 'audit', label: 'View the audit log', roles: ['admin'] }
];

// ---------- Safety rules ----------
const COOLDOWN_DAYS = 30; // archived items are permanently deleted after this many days
const MAX_FAILS = 5;      // failed log-ins before a temporary lock
const LOCK_MINUTES = 15;  // how long the lock lasts
const MIN_PW = 8;         // minimum password length
