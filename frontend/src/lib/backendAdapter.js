/**
 * Backend data adapter for AKTIBO LMS.
 *
 * The adapter is the frontend's single boundary to the live backend API.
 */
/** API/transport failure exposing HTTP `status` and normalized `fieldErrors`. */
export class BackendRequestError extends Error {
  status
  fieldErrors
  constructor(message, status, fieldErrors = {}) {
    super(message)
    this.name = 'BackendRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(
  /\/+$/,
  '',
)
const SESSION_KEY = 'aktibo.session'

function readSession() {
  const serialized = window.sessionStorage.getItem(SESSION_KEY)

  if (!serialized) return null

  try {
    const session = JSON.parse(serialized)

    if (
      session &&
      typeof session.accessToken === 'string' &&
      session.user &&
      ['STUDENT', 'INSTRUCTOR'].includes(session.role)
    ) {
      return session
    }
  } catch {
    window.sessionStorage.removeItem(SESSION_KEY)
    return null
  }

  window.sessionStorage.removeItem(SESSION_KEY)
  return null
}

function saveSession(session) {
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

/** Returns the validated session currently stored for this tab, or null. */
export function getSession() {
  return readSession()
}

/** Clear the tab-scoped session; this does not navigate or dispatch an event. */
export function logout() {
  window.sessionStorage.removeItem(SESSION_KEY)
}

function readFieldErrors(payload) {
  const details =
    payload?.details &&
    typeof payload.details === 'object' &&
    !Array.isArray(payload.details)
      ? payload.details
      : {}

  return Object.fromEntries(Object.entries(details).filter((entry) => typeof entry[1] === 'string'))
}

/** Spring `Page` responses wrap the records in `content`. */
function readPageContent(payload) {
  if (Array.isArray(payload)) return payload

  if (payload && typeof payload === 'object' && 'content' in payload) {
    const content = payload.content

    if (Array.isArray(content)) return content
  }

  return []
}

/** Attach the current bearer token and signal a still-current session's 401. */
async function sendRequest(path, init) {
  const failureMessage = init.failureMessage
  const headers = init.headers
  const requestInit = {}
  for (const key of Object.keys(init)) {
    if (key !== 'failureMessage' && key !== 'headers') {
      requestInit[key] = init[key]
    }
  }
  const session = path === '/api/auth/login' ? null : readSession()

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestInit,
      headers: {
        'Content-Type': 'application/json',
        ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
        ...(headers ?? {}),
      },
    })

    if (
      response.status === 401 &&
      session &&
      readSession()?.accessToken === session.accessToken
    ) {
      // Do not clear a newer login if an older in-flight request expires.
      logout()
      window.dispatchEvent(
        new CustomEvent('aktibo:session-expired', {
          detail: { email: session.user.email ?? '', userId: session.user.id ?? null },
        }),
      )
    }

    return response
  } catch {
    throw new BackendRequestError(failureMessage, 0)
  }
}

async function readJson(response) {
  return response.json().catch(() => null)
}

/**
 * Send a JSON request, parse the body once, and translate a non-ok response
 * into a `BackendRequestError`. `errorMessage` may be a static string or a
 * `(payload) => string` resolver so callers keep their own copy defaults.
 */
async function requestJson(path, init, errorMessage) {
  const response = await sendRequest(path, init)
  const payload = await readJson(response)

  if (!response.ok) {
    const message =
      typeof errorMessage === 'function' ? errorMessage(payload) : errorMessage
    throw new BackendRequestError(message, response.status, readFieldErrors(payload))
  }

  return payload
}

async function login(credentials) {
  const response = await sendRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
    failureMessage: 'We couldn\'t connect to sign-in. Please try again.',
  })
  const payload = await readJson(response)

  if (!response.ok) {
    throw new BackendRequestError(
      payload?.error || payload?.message || 'We couldn\'t sign you in. Check your email and password.',
      response.status,
      readFieldErrors(payload),
    )
  }

  if (
    !payload ||
    typeof payload.accessToken !== 'string' ||
    !payload.user ||
    !['STUDENT', 'INSTRUCTOR'].includes(payload.role)
  ) {
    throw new BackendRequestError('The sign-in service returned an invalid response.', response.status)
  }

  const session = {
    accessToken: payload.accessToken,
    tokenType: payload.tokenType || 'Bearer',
    role: payload.role,
    user: payload.user,
  }
  saveSession(session)

  return session
}

async function registerStudent(request) {
  const response = await sendRequest('/api/students', {
    method: 'POST',
    body: JSON.stringify(request),
    failureMessage: 'We couldn\'t connect to the registration service. Please try again.',
  })
  const payload = await readJson(response)

  if (!response.ok) {
    throw new BackendRequestError(
      'Your account could not be created. Review the details and try again.',
      response.status,
      readFieldErrors(payload),
    )
  }

  if (!payload || typeof payload !== 'object') {
    throw new BackendRequestError(
      'The registration service returned an invalid response.',
      response.status,
    )
  }

  return payload
}
/**
 * Updates an existing student record. `PUT /api/students/{id}` mirrors the
 * creation payload, so the student ID and description travel unchanged while
 * the editable fields are replaced. The service validates `password` as
 * required, so every update request carries one.
 */

async function updateStudentProfile(profile, changes) {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to update your profile.', 401)
  }

  const response = await sendRequest(`/api/students/${session.user.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      studentId: profile.studentId,
      firstName: changes.firstName,
      lastName: changes.lastName,
      email: changes.email,
      password: changes.password,
      description: profile.description ?? undefined,
    }),
    failureMessage: 'We couldn\'t connect to the account service. Please try again.',
  })
  const payload = await readJson(response)

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t save your changes. Review the details and try again.',
      response.status,
      readFieldErrors(payload),
    )
  }

  if (!payload || typeof payload !== 'object') {
    throw new BackendRequestError(
      'The account service returned an invalid response.',
      response.status,
    )
  }

  saveSession({ ...session, user: payload })

  return payload
}

async function getProfile() {
  const session = readSession()

  if (!session) return null

  const path = session.role === 'STUDENT' ? 'students' : 'instructors'
  const payload = await requestJson(`/api/${path}/${session.user.id}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the account service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load your account details. Please try again.')

  saveSession({ ...session, user: payload })

  return payload
}

async function createEnrollment(courseId, assignmentId, enrollmentCode) {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to enrol in a course.', 401)
  }

  const payload = await requestJson('/api/enrollments', {
    method: 'POST',
    body: JSON.stringify({ studentId: session.user.id, courseId, assignmentId, enrollmentCode }),
    failureMessage: 'We couldn\'t connect to the enrolment service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t enrol you in that course. Please try again.')

  return payload
}

async function getMyEnrollments() {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to view your courses.', 401)
  }

  const payload = await requestJson(`/api/students/${session.user.id}/enrollments`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the enrolment service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load your enrolments. Please try again.')

  return Array.isArray(payload) ? payload : []
}

async function getLessonContent(courseId, moduleId) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/blocks`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the lesson service. Please try again.',
    },
    (p) => p?.error || 'We couldn\'t load this lesson. Please try again.',
  )

  return Array.isArray(payload) ? payload : []
}

async function updateModuleProgress(courseId, moduleId, status) {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to save your progress.', 401)
  }

  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/progress`,
    {
      method: 'PUT',
      body: JSON.stringify({ studentId: session.user.id, status }),
      failureMessage: 'We couldn\'t connect to the progress service. Please try again.',
    },
    (p) => p?.error || 'We couldn\'t save your progress. Please try again.',
  )

  return payload
}

async function getMyProgress() {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to view your progress.', 401)
  }

  const payload = await requestJson(`/api/students/${session.user.id}/progress`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the progress service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load your progress. Please try again.')

  return Array.isArray(payload) ? payload : []
}

async function getCourseAnalytics(courseId) {
  const payload = await requestJson(`/api/courses/${courseId}/analytics`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to course analytics. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load course analytics. Please try again.')

  return payload
}

function buildPageQuery(query = {}) {
  const params = new URLSearchParams()

  if (query.page !== undefined) params.set('page', String(query.page))

  if (query.size !== undefined) params.set('size', String(query.size))

  if (query.sort !== undefined) params.set('sort', query.sort)

  const search = params.toString()

  return search ? `?${search}` : ''
}

async function getCourses(query = {}) {
  const payload = await requestJson(`/api/courses${buildPageQuery(query)}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, 'We couldn\'t load the courses. Please try again.')

  return readPageContent(payload)
}

async function getInstructorCourses(query = {}) {
  const payload = await requestJson(`/api/courses/manage${buildPageQuery(query)}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, 'We couldn\'t load the courses. Please try again.')

  return readPageContent(payload)
}

async function getCourse(id) {
  const response = await sendRequest(`/api/courses/${id}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  })

  if (response.status === 404) return null

  const payload = await readJson(response)

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t load that course. Please try again.',
      response.status,
      readFieldErrors(payload),
    )
  }

  return payload ?? null
}

async function getInstructorCourse(id) {
  const payload = await requestJson(`/api/courses/manage/${id}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load that course. Please try again.')

  return payload
}

async function updateCourse(id, courseRequest) {
  const payload = await requestJson(`/api/courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(courseRequest),
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, 'We couldn\'t save that course. Review the details and try again.')

  return payload
}

async function deleteCourse(id) {
  const response = await sendRequest(`/api/courses/${id}`, {
    method: 'DELETE',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  })

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that course. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    )
  }
}

async function getCourseModules(courseId, { includeDrafts = false } = {}) {
  const endpoint = includeDrafts ? 'manage' : ''
  const payload = await requestJson(`/api/courses/${courseId}/modules${endpoint ? `/${endpoint}` : ''}`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the module service. Please try again.',
  }, 'We couldn\'t load the modules. Please try again.')

  return readPageContent(payload)
}

async function createCourseModule(courseId, moduleRequest) {
  const payload = await requestJson(`/api/courses/${courseId}/modules`, {
    method: 'POST',
    body: JSON.stringify(moduleRequest),
    failureMessage: 'We couldn\'t connect to the module service. Please try again.',
  }, (payload) => payload?.error || 'We couldn\'t create that module. Review the details and try again.')

  return payload
}

async function getModuleLessons(courseId, moduleId, { includeDrafts = false } = {}) {
  const session = readSession()
  const endpoint = includeDrafts
    ? '/manage'
    : `?studentId=${encodeURIComponent(session?.user?.id ?? '')}`
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons${endpoint}`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the lesson service. Please try again.',
    },
    'We couldn\'t load lessons for this module. Please try again.',
  )

  return readPageContent(payload)
}

async function createModuleLesson(courseId, moduleId, lessonRequest) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/lessons`, {
    method: 'POST',
    body: JSON.stringify(lessonRequest),
    failureMessage: 'We couldn\'t connect to the lesson service. Please try again.',
  }, 'We couldn\'t create that lesson. Review the details and try again.')

  return payload
}

async function updateModuleLesson(courseId, moduleId, lessonId, lessonRequest) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
    {
      method: 'PUT',
      body: JSON.stringify(lessonRequest),
      failureMessage: 'We couldn\'t connect to the lesson service. Please try again.',
    },
    'We couldn\'t update that lesson. Please try again.',
  )

  return payload
}

async function deleteModuleContentBlock(courseId, moduleId, blockId) {
  const response = await sendRequest(
    `/api/courses/${courseId}/modules/${moduleId}/blocks/${blockId}`,
    { method: 'DELETE', failureMessage: 'We couldn\'t remove that activity.' },
  );
  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that activity. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    );
  }
}

async function deleteModuleQuiz(courseId, moduleId, quizId) {
  const response = await sendRequest(
    `/api/courses/${courseId}/modules/${moduleId}/quizzes/${quizId}`,
    { method: 'DELETE', failureMessage: 'We couldn\'t remove that quiz.' },
  );
  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that quiz. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    );
  }
}

async function deleteModuleLesson(courseId, moduleId, lessonId) {
  const response = await sendRequest(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
    {
      method: 'DELETE',
      failureMessage: 'We couldn\'t connect to the lesson service. Please try again.',
    },
  )

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that lesson. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    )
  }
}

async function getLessonContentBlocks(courseId, moduleId, lessonId, { includeDrafts = false } = {}) {
  const session = readSession()
  const endpoint = includeDrafts
    ? '/manage'
    : `?studentId=${encodeURIComponent(session?.user?.id ?? '')}`
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/blocks${endpoint}`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the activity service. Please try again.',
    },
    'We couldn\'t load activities for this lesson. Please try again.',
  )

  return readPageContent(payload)
}

async function getModuleContentBlocks(courseId, moduleId) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/blocks`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the activity service. Please try again.',
  }, 'We couldn\'t load activities for this module. Please try again.')

  return readPageContent(payload)
}

async function getManageModuleContentBlocks(courseId, moduleId) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/blocks/manage`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the activity service. Please try again.',
    },
    'We couldn\'t load activities for this module. Please try again.',
  )

  return readPageContent(payload)
}

async function createModuleContentBlock(courseId, moduleId, blockRequest) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/blocks`, {
    method: 'POST',
    body: JSON.stringify(blockRequest),
    failureMessage: 'We couldn\'t connect to the activity service. Please try again.',
  }, 'We couldn\'t create that activity. Review the details and try again.')

  return payload
}

async function updateModuleContentBlock(courseId, moduleId, blockId, blockRequest) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/blocks/${blockId}`,
    {
      method: 'PUT',
      body: JSON.stringify(blockRequest),
      failureMessage: 'We couldn\'t connect to the activity service. Please try again.',
    },
    'We couldn\'t update that activity. Please try again.',
  )

  return payload
}

async function getModuleQuizzes(courseId, moduleId) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/quizzes`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
  }, 'We couldn\'t load quizzes for this module. Please try again.')

  return readPageContent(payload)
}

async function getLessonQuizzes(courseId, moduleId, lessonId, { includeDrafts = false } = {}) {
  const session = readSession()
  const endpoint = includeDrafts
    ? '/manage'
    : `?studentId=${encodeURIComponent(session?.user?.id ?? '')}`
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/quizzes${endpoint}`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
    },
    'We couldn\'t load quizzes for this lesson. Please try again.',
  )

  return readPageContent(payload)
}

async function submitQuiz(quizId, answers) {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to answer this quiz.', 401)
  }

  const payload = await requestJson(`/api/quizzes/${quizId}/attempts`, {
    method: 'POST',
    body: JSON.stringify({
      studentId: session.user.id,
      answersJson: JSON.stringify(answers),
    }),
    failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t submit your answers. Please try again.')

  return payload
}

async function submitCode(courseId, moduleId, language, sourceCode, stdin = '', activityBlockId = null) {
  const session = readSession()

  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to run code.', 401)
  }

  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/submissions`, {
    method: 'POST',
    body: JSON.stringify({
      studentId: session.user.id,
      language,
      sourceCode,
      stdin,
      activityBlockId,
    }),
    failureMessage: 'We couldn\'t connect to the code runner. Please try again.',
  }, (p) => p?.error || 'We couldn\'t run your code. Please try again.')

  return payload
}

async function getLessonProgress(courseId, moduleId, lessonId) {
  const session = readSession()
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/progress?studentId=${encodeURIComponent(session?.user?.id ?? '')}`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to lesson progress. Please try again.',
    },
    (p) => p?.error || 'We couldn\'t load lesson progress. Please try again.',
  )

  return payload
}

async function completeLessonBlock(courseId, moduleId, lessonId, blockId) {
  const session = readSession()
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/blocks/${blockId}/completion`,
    {
      method: 'POST',
      body: JSON.stringify({ studentId: session?.user?.id }),
      failureMessage: 'We couldn\'t connect to lesson progress. Please try again.',
    },
    (p) => p?.error || 'We couldn\'t save activity progress. Please try again.',
  )

  return payload
}

async function getManageModuleQuizzes(courseId, moduleId) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/quizzes/manage`,
    {
      method: 'GET',
      failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
    },
    'We couldn\'t load quizzes for this module. Please try again.',
  )

  return readPageContent(payload)
}

async function createModuleQuiz(courseId, moduleId, quizRequest) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}/quizzes`, {
    method: 'POST',
    body: JSON.stringify(quizRequest),
    failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
  }, 'We couldn\'t create that quiz. Review the details and try again.')

  return payload
}

async function updateModuleQuiz(courseId, moduleId, quizId, quizRequest) {
  const payload = await requestJson(
    `/api/courses/${courseId}/modules/${moduleId}/quizzes/${quizId}`,
    {
      method: 'PUT',
      body: JSON.stringify(quizRequest),
      failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
    },
    'We couldn\'t update that quiz. Please try again.',
  )

  return payload
}

async function updateCourseModule(courseId, moduleId, moduleRequest) {
  const payload = await requestJson(`/api/courses/${courseId}/modules/${moduleId}`, {
    method: 'PUT',
    body: JSON.stringify(moduleRequest),
    failureMessage: 'We couldn\'t connect to the module service. Please try again.',
  }, 'We couldn\'t save that module. Review the details and try again.')

  return payload
}

async function deleteCourseModule(courseId, moduleId) {
  const response = await sendRequest(`/api/courses/${courseId}/modules/${moduleId}`, {
    method: 'DELETE',
    failureMessage: 'We couldn\'t connect to the module service. Please try again.',
  })

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that module. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    )
  }
}

async function getCourseAssignments() {
  const payload = await requestJson('/api/courses/assignments', {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, 'We couldn\'t load the course assignments. Please try again.')

  return readPageContent(payload)
}

async function getMyCourseAssignments() {
  const payload = await requestJson('/api/courses/assignments/mine', {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  }, 'We couldn\'t load your course sections. Please try again.')

  return readPageContent(payload)
}

async function assignCourse(assignment) {
  const response = await sendRequest('/api/courses/assignments', {
    method: 'POST',
    body: JSON.stringify(assignment),
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  })

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t create that course section. Review the details and try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    )
  }

  return readJson(response)
}

async function removeCourseAssignment(assignment) {
  const response = await sendRequest('/api/courses/assignments', {
    method: 'DELETE',
    body: JSON.stringify(assignment),
    failureMessage: 'We couldn\'t connect to the course service. Please try again.',
  })

  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn\'t remove that assignment. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    )
  }
}

async function changePassword(profile, currentPassword, newPassword) {
  await requestJson('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
    failureMessage: 'We couldn\'t connect to the account service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t update your password. Please try again.')

  return profile
}

async function getStudentSubmissions(studentId) {
  const session = readSession()
  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to view submissions.', 401)
  }
  if (session.user.id !== studentId) {
    throw new BackendRequestError('You can only view your own submissions.', 403)
  }
  const payload = await requestJson(`/api/students/${studentId}/submissions`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the code runner. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load your submissions. Please try again.')
  return Array.isArray(payload) ? payload : []
}

async function getStudentQuizAttempts(studentId) {
  const session = readSession()
  if (!session || session.role !== 'STUDENT') {
    throw new BackendRequestError('Sign in as a student to view quiz attempts.', 401)
  }
  if (session.user.id !== studentId) {
    throw new BackendRequestError('You can only view your own quiz attempts.', 403)
  }
  const payload = await requestJson(`/api/students/${studentId}/quiz-attempts`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the quiz service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load your quiz attempts. Please try again.')
  return Array.isArray(payload) ? payload : []
}

async function getCourseEnrollments(courseId) {
  const payload = await requestJson(`/api/courses/${courseId}/enrollments`, {
    method: 'GET',
    failureMessage: 'We couldn\'t connect to the enrollment service. Please try again.',
  }, (p) => p?.error || 'We couldn\'t load course enrollments. Please try again.')
  return Array.isArray(payload) ? payload : []
}

/**
 * Frontend API contract: methods return parsed records (paged endpoints are
 * unwrapped to arrays) and throw BackendRequestError for transport/API errors.
 * Authenticated operations use the current session; student history methods
 * additionally reject requests for another student's id.
 */
export const backend = {
  login,
  logout,
  getSession,
  getProfile,
  updateProfile: updateStudentProfile,
  changePassword,
  registerStudent,
  createEnrollment,
  getMyEnrollments,
  getLessonContent,
  updateModuleProgress,
  getMyProgress,
  getCourseAnalytics,
  getCourses,
  getInstructorCourses,
  getCourse,
  getInstructorCourse,
  updateCourse,
  deleteCourse,
  getCourseModules,
  createCourseModule,
  getModuleLessons,
  createModuleLesson,
  updateModuleLesson,
  deleteModuleContentBlock,
  deleteModuleQuiz,
  deleteModuleLesson,
  getLessonContentBlocks,
  getLessonQuizzes,
  getLessonProgress,
  completeLessonBlock,
  getModuleContentBlocks,
  getManageModuleContentBlocks,
  createModuleContentBlock,
  updateModuleContentBlock,
  getModuleQuizzes,
  submitQuiz,
  submitCode,
  getManageModuleQuizzes,
  createModuleQuiz,
  updateModuleQuiz,
  updateCourseModule,
  deleteCourseModule,
  getCourseAssignments,
  getMyCourseAssignments,
  assignCourse,
  removeCourseAssignment,
  getStudentSubmissions,
  getStudentQuizAttempts,
  getCourseEnrollments,
}
