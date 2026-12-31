// What each write request means, in words, for the audit log.
// [method, path, action, category, model of the :id in the path, important?]
// The first line that matches wins. Any write request that is not listed still gets an entry
// ("Other change"), so a new route is never missed, but give it a line here.

const SA = '/api/super-admin';
const ST = '/api/students';
const T = '/api/teacher';

const RULES = [
  // Sign in and out
  ['POST', '/api/admin/auth/login', 'Signed in', 'login'],
  ['POST', '/api/admin/auth/oauth', 'Signed in', 'login'],
  ['POST', '/api/admin/auth/logout', 'Signed out', 'login'],
  ['POST', '/api/admin/auth/zora-popup-closed', 'Closed the Zora Solutions popup', 'teacher'],
  ['PUT', '/api/admin/auth/change-password', 'Changed own password', 'security', '', true],
  ['POST', '/api/admin/auth/register', 'Created admin account', 'admin', 'Admin', true],
  ['POST', '/api/admin/auth/register-teacher', 'Created teacher login', 'teacher', 'Employee', true],
  ['POST', `${ST}/auth/signin`, 'Signed in', 'login'],
  ['POST', `${ST}/auth/signout`, 'Signed out', 'login'],
  ['POST', `${ST}/auth/signup`, 'Signed up as a student', 'student', 'Student'],

  // Super admin: accounts, settings, approvals
  ['POST', `${SA}/admins`, 'Created admin account', 'admin', 'Admin', true],
  ['PUT', `${SA}/admins/:id`, 'Updated admin account', 'admin', 'Admin', true],
  ['DELETE', `${SA}/admins/:id`, 'Deleted admin account', 'admin', 'Admin', true],
  ['PUT', `${SA}/approvals/leaves/:id`, 'Decided a leave request', 'approval', 'LeaveRequest'],
  ['PUT', `${SA}/approvals/expenses/:id`, 'Decided an expense', 'finance', 'Expense', true],
  ['PUT', `${SA}/approvals/advances/:id`, 'Decided a salary advance', 'finance', 'Advance', true],
  ['PUT', `${SA}/settings`, 'Updated institute policies & settings', 'settings', 'Settings', true],
  ['POST', `${SA}/settings/logo`, 'Changed institute logo', 'settings', 'Settings'],
  ['DELETE', `${SA}/settings/logo`, 'Removed institute logo', 'settings', 'Settings'],
  ['PUT', `${SA}/enrollments/:id/approve`, 'Approved class request', 'approval', 'CourseEnrollment'],
  ['PUT', `${SA}/enrollments/:id/reject`, 'Rejected class request', 'approval', 'CourseEnrollment'],
  ['POST', `${SA}/enrollments/manual`, 'Added student to class', 'approval', 'CourseEnrollment'],
  ['POST', `${SA}/courses`, 'Created class', 'course', 'Course'],
  ['PUT', `${SA}/courses/:id`, 'Updated class', 'course', 'Course'],
  ['DELETE', `${SA}/courses/:id`, 'Deleted class', 'course', 'Course', true],
  ['PUT', `${SA}/registrations/:id/approve`, 'Approved student registration', 'approval', 'Student'],
  ['PUT', `${SA}/registrations/:id/reject`, 'Rejected student registration', 'approval', 'Student'],
  ['POST', `${SA}/registrations/:id/send-credentials`, 'Sent login details SMS', 'communication', 'Student', true],
  ['PUT', `${SA}/registrations/:id`, 'Updated student', 'student', 'Student'],
  ['POST', `${SA}/teacher-accounts`, 'Created teacher login', 'teacher', 'Employee', true],
  ['PUT', `${SA}/teacher-accounts/:id/bank-accounts`, 'Updated teacher bank accounts', 'finance', 'Employee', true],
  ['PUT', `${SA}/teacher-accounts/:id`, 'Updated teacher account', 'teacher', 'Employee'],
  ['POST', `${SA}/teacher-accounts/:id/reset-password`, 'Reset teacher password', 'teacher', 'Employee', true],
  ['POST', `${SA}/teacher-accounts/:id/send-credentials`, 'Sent teacher login SMS', 'communication', 'Employee', true],
  ['POST', `${SA}/academic/grades`, 'Added grade', 'course', 'Grade'],
  ['PUT', `${SA}/academic/grades/:id`, 'Updated grade', 'course', 'Grade'],
  ['DELETE', `${SA}/academic/grades/:id`, 'Deleted grade', 'course', 'Grade', true],
  ['POST', `${SA}/academic/subjects`, 'Added subject', 'course', 'GradeSubject'],
  ['PUT', `${SA}/academic/subjects/:id`, 'Updated subject', 'course', 'GradeSubject'],
  ['POST', `${SA}/academic/subjects/:id/cover`, 'Changed subject picture', 'course', 'GradeSubject'],
  ['DELETE', `${SA}/academic/subjects/:id`, 'Deleted subject', 'course', 'GradeSubject', true],
  ['POST', `${SA}/academic/subjects/:id/teachers`, 'Assigned teacher to subject', 'teacher', 'GradeSubject'],
  ['DELETE', `${SA}/academic/subjects/:id/teachers/:x`, 'Removed teacher from subject', 'teacher', 'GradeSubject', true],
  ['POST', `${SA}/academic/promote-students`, 'Moved students to the next grade', 'student', '', true],
  ['POST', `${SA}/academic-years`, 'Added academic year', 'settings', 'AcademicYear'],
  ['PUT', `${SA}/academic-years/:id/activate`, 'Made academic year current', 'settings', 'AcademicYear', true],
  ['PUT', `${SA}/academic-years/:id`, 'Updated academic year', 'settings', 'AcademicYear'],
  ['DELETE', `${SA}/academic-years/:id`, 'Deleted academic year', 'settings', 'AcademicYear', true],
  ['POST', `${SA}/video-grants`, 'Granted special video access', 'video', 'VideoAccessGrant'],
  ['DELETE', `${SA}/video-grants/:id`, 'Revoked special video access', 'video', 'VideoAccessGrant'],

  // Money
  ['POST', `${ST}/finance/collect`, 'Recorded a payment', 'finance', 'Payment', true],
  ['POST', `${ST}/finance/expenses`, 'Added expense', 'finance', 'Expense', true],
  ['DELETE', `${ST}/finance/expenses/:id`, 'Deleted expense', 'finance', 'Expense', true],
  ['PUT', `${ST}/finance/slips/:id/approve`, 'Approved payment slip', 'finance', 'Payment', true],
  ['PUT', `${ST}/finance/slips/:id/reject`, 'Rejected payment slip', 'finance', 'Payment', true],

  // Staff working on students
  ['POST', `${ST}/invitations/:id/accept`, 'Approved student registration', 'approval', 'Student'],
  ['POST', `${ST}/invitations/:id/reject`, 'Rejected student registration', 'approval', 'Student'],
  ['POST', `${ST}/manage`, 'Added student', 'student', 'Student'],
  ['PUT', `${ST}/manage/:id`, 'Updated student', 'student', 'Student'],
  ['DELETE', `${ST}/manage/:id`, 'Deleted student', 'student', 'Student', true],
  ['POST', `${ST}/:id/add-subject`, 'Added subject to student', 'student', 'Student'],
  ['POST', `${ST}/:id/remove-subject`, 'Removed subject from student', 'student', 'Student'],
  ['PUT', `${ST}/:id/id-card-status`, 'Updated ID card status', 'student', 'Student'],

  // Students themselves
  ['PUT', `${ST}/me`, 'Updated own profile', 'student'],
  ['POST', `${ST}/me/profile-image`, 'Changed own photo', 'student'],
  ['POST', `${ST}/enroll-subject`, 'Asked to join a subject', 'student'],
  ['POST', `${ST}/request-id-card`, 'Asked for an ID card', 'student'],
  ['POST', `${ST}/reset-id-card`, 'Cancelled ID card request', 'student'],
  ['POST', `${ST}/payments/upload-slip`, 'Uploaded a payment slip', 'finance', 'Payment'],
  ['POST', `${ST}/courses/:id/enroll`, 'Asked to join a class', 'student', 'Course'],
  ['POST', `${ST}/lessons/:id/complete`, 'Finished a lesson', 'content', 'Lesson'],
  ['POST', `${ST}/assignments/:id/submit`, 'Handed in an assignment', 'content', 'Assignment'],
  ['POST', `${ST}/quizzes/:id/submit`, 'Did a quiz', 'content', 'Quiz'],
  ['POST', `${ST}/live-classes/:id/join`, 'Joined a live class', 'content', 'LiveClass'],
  ['POST', `${ST}/videos/:id/session`, 'Opened a video', 'video', 'Lesson'],

  // Teachers
  ['POST', `${T}/materials/upload`, 'Uploaded a file', 'content'],
  ['PUT', `${T}/profile`, 'Updated own profile', 'teacher'],
  ['POST', `${T}/profile/image`, 'Changed own photo', 'teacher'],
  ['PUT', `${T}/bank-accounts`, 'Updated own bank accounts', 'finance', 'Employee', true],
  ['POST', `${T}/lesson-builder`, 'Added lesson', 'content', 'Lesson'],
  ['DELETE', `${T}/lesson-builder/grants/:id`, 'Revoked special video access', 'video', 'VideoAccessGrant'],
  ['PUT', `${T}/lesson-builder/:id`, 'Updated lesson', 'content', 'Lesson'],
  ['DELETE', `${T}/lesson-builder/:id`, 'Deleted lesson', 'content', 'Lesson', true],
  ['POST', `${T}/lesson-builder/:id/grants`, 'Granted special video access', 'video', 'Lesson'],
  ['POST', `${T}/courses`, 'Created class', 'course', 'Course'],
  ['POST', `${T}/courses/upload-cover`, 'Uploaded a class picture', 'course'],
  ['POST', `${T}/courses/:id/cover`, 'Changed class picture', 'course', 'Course'],
  ['PUT', `${T}/courses/:id`, 'Updated class', 'course', 'Course'],
  ['DELETE', `${T}/courses/:id`, 'Deleted class', 'course', 'Course', true],
  ['POST', `${T}/courses/:id/lessons`, 'Added lesson', 'content', 'Lesson'],
  ['PUT', `${T}/lessons/:id`, 'Updated lesson', 'content', 'Lesson'],
  ['DELETE', `${T}/lessons/:id`, 'Deleted lesson', 'content', 'Lesson', true],
  ['POST', `${T}/assignments`, 'Added assignment', 'content', 'Assignment'],
  ['PUT', `${T}/assignments/:id`, 'Updated assignment', 'content', 'Assignment'],
  ['DELETE', `${T}/assignments/:id`, 'Deleted assignment', 'content', 'Assignment', true],
  ['PUT', `${T}/assignment-submissions/:id/grade`, 'Marked an assignment', 'content', 'AssignmentSubmission'],
  ['POST', `${T}/quizzes`, 'Added quiz', 'content', 'Quiz'],
  ['PUT', `${T}/quizzes/:id`, 'Updated quiz', 'content', 'Quiz'],
  ['DELETE', `${T}/quizzes/:id`, 'Deleted quiz', 'content', 'Quiz', true],
  ['PUT', `${T}/enrollments/:id/approve`, 'Approved class request', 'approval', 'CourseEnrollment'],
  ['PUT', `${T}/enrollments/:id/reject`, 'Rejected class request', 'approval', 'CourseEnrollment'],
  ['POST', `${T}/courses/:id/videos`, 'Added video lesson', 'content', 'Lesson'],
  ['PUT', `${T}/videos/:id`, 'Updated video lesson', 'content', 'Lesson'],
  ['DELETE', `${T}/videos/:id`, 'Removed video from lesson', 'content', 'Lesson', true],
  ['POST', `${T}/live-classes`, 'Scheduled live class', 'content', 'LiveClass'],
  ['PUT', `${T}/live-classes/:id`, 'Updated live class', 'content', 'LiveClass'],
  ['DELETE', `${T}/live-classes/:id`, 'Deleted live class', 'content', 'LiveClass', true],
  ['POST', `${T}/scheduled-classes`, 'Added class to timetable', 'course', 'Class'],
  ['PUT', `${T}/scheduled-classes/:id`, 'Updated timetable class', 'course', 'Class'],
  ['DELETE', `${T}/scheduled-classes/:id`, 'Deleted timetable class', 'course', 'Class', true],

  // Shared
  ['POST', '/api/subjects', 'Added subject', 'course', 'Subject'],
  ['PUT', '/api/subjects/:id', 'Updated subject', 'course', 'Subject'],
  ['DELETE', '/api/subjects/:id', 'Deleted subject', 'course', 'Subject', true],
  ['POST', '/api/classes', 'Added class to timetable', 'course', 'Class'],
  ['PUT', '/api/classes/:id', 'Updated timetable class', 'course', 'Class'],
  ['DELETE', '/api/classes/:id', 'Deleted timetable class', 'course', 'Class', true],
  ['POST', '/api/marks', 'Added marks', 'content', 'Marks'],
  ['PUT', '/api/marks/:id', 'Changed marks', 'content', 'Marks', true],
  ['DELETE', '/api/marks/:id', 'Deleted marks', 'content', 'Marks', true],
  ['POST', '/api/study-materials', 'Added study material', 'content', 'StudyMaterial'],
  ['PUT', '/api/study-materials/:id', 'Updated study material', 'content', 'StudyMaterial'],
  ['DELETE', '/api/study-materials/:id', 'Deleted study material', 'content', 'StudyMaterial', true],
  ['POST', '/api/notifications', 'Sent a notice', 'communication', 'Notification'],
  ['PUT', '/api/notifications/:id', 'Updated a notice', 'communication', 'Notification'],
  ['DELETE', '/api/notifications/:id', 'Deleted a notice', 'communication', 'Notification'],

  // Looking at private data is recorded too. Other pages that only show data are not.
  ['GET', `${ST}/finance/slips/:id/file`, 'Opened a payment slip', 'security', 'Payment'],
  ['GET', `${SA}/teacher-accounts/:id/bank-accounts`, 'Looked at teacher bank accounts', 'security', 'Employee'],
  ['GET', `${SA}/audit/export`, 'Downloaded the audit log', 'security', '', true]
];

// Sent by the video player and the bell every few seconds: not something a person decided to do
const IGNORED = [
  ['POST', `${ST}/videos/:id/source`],
  ['POST', `${ST}/videos/:id/refresh-token`],
  ['POST', `${ST}/videos/:id/events`],
  ['PUT', '/api/notifications/:id/read']
];

const toPattern = (path) => new RegExp(`^${path.replace(/:\w+/g, '([^/]+)')}/?$`, 'i');
const byMethod = {};
for (const [method, path, action, category, model = '', important = false] of RULES) {
  (byMethod[method] ||= []).push({ pattern: toPattern(path), action, category, model, important });
}
const ignored = IGNORED.map(([method, path]) => ({ method, pattern: toPattern(path) }));

// null: not recorded. Otherwise the rule, with the id found in the path.
export const findAuditRule = (method, path) => {
  for (const rule of byMethod[method] || []) {
    const match = rule.pattern.exec(path);
    if (match) return { ...rule, known: true, id: match[1] || '' };
  }
  if (method === 'GET' || ignored.some((r) => r.method === method && r.pattern.test(path))) return null;
  return { action: `Other change (${method})`, category: 'admin', model: '', important: false, known: false, id: '' };
};
