import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { ForgotPassword } from './pages/ForgotPassword'
import { AccountProfile } from './pages/AccountProfile'
import { EditProfile } from './pages/EditProfile'
import { AccountSecurity } from './pages/AccountSecurity'
import { ChooseRole } from './pages/ChooseRole'
import { InstructorAccountProfile } from './pages/InstructorAccountProfile'
import { LandingPage } from './pages/LandingPage'
import { Pricing } from './pages/Pricing'
import { HelpSupport } from './pages/HelpSupport'
import { NotFound } from './pages/NotFound'
import { StudentCourses } from './pages/student/StudentCourses'
import { StudentModules } from './pages/student/StudentModules'
import { StudentEnrollCourse } from './pages/student/StudentEnrollCourse'
import { StudentInteractiveLesson } from './pages/student/StudentInteractiveLesson'
import { StudentProgress } from './pages/student/StudentProgress'
import { InstructorCourses } from './pages/instructor/InstructorCourses'
import { InstructorModules } from './pages/instructor/InstructorModules'
import { InstructorCreateCourse } from './pages/instructor/InstructorCreateCourse'
import { InstructorLessonEditor } from './pages/instructor/InstructorLessonEditor'
import { InstructorPracticeEditor } from './pages/instructor/InstructorPracticeEditor'
import { InstructorPublishReview } from './pages/instructor/InstructorPublishReview'
import { InstructorCourseAnalytics } from './pages/instructor/InstructorCourseAnalytics'
import { InstructorLearnerProgress } from './pages/instructor/InstructorLearnerProgress'
import { OverlayPreview } from './pages/overlays/OverlayPreview'
import { RequireAuth } from './components/auth/RequireAuth'
import { getSession } from './lib/backendAdapter'
import './App.css'

function HomeRoute() {
  const session = getSession()

  if (session) {
    return <Navigate to={session.role === 'INSTRUCTOR' ? '/instructor/courses' : '/courses'} replace />
  }

  return <LandingPage />
}

function LegacyStudentModulesRoute() {
  const location = useLocation()
  return <Navigate to={`/courses/modules${location.search}`} replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/choose-role" element={<ChooseRole />} />

        <Route path="/pricing" element={<Pricing />} />

        <Route path="/help" element={<HelpSupport />} />

        <Route element={<RequireAuth allowedRoles={['STUDENT']} />}>
          <Route path="/account-profile" element={<AccountProfile />} />
          <Route path="/account-profile/edit" element={<EditProfile />} />
          <Route path="/account/security" element={<AccountSecurity />} />
          <Route path="/courses" element={<StudentCourses />} />
          <Route path="/courses/modules" element={<StudentModules />} />
          <Route path="/courses/subjects" element={<LegacyStudentModulesRoute />} />
          <Route path="/courses/subjects/modules" element={<LegacyStudentModulesRoute />} />
          <Route path="/courses/enroll" element={<StudentEnrollCourse />} />
          <Route path="/courses/lessons" element={<StudentInteractiveLesson />} />
          <Route path="/courses/progress" element={<StudentProgress />} />
        </Route>

        <Route element={<RequireAuth allowedRoles={['INSTRUCTOR']} />}>
          <Route path="/account/instructor-profile" element={<InstructorAccountProfile />} />
          <Route path="/instructor/courses" element={<InstructorCourses />} />
          <Route
            path="/instructor/courses/subjects"
            element={<Navigate to="/instructor/courses" replace />}
          />
          <Route path="/instructor/courses/modules" element={<InstructorModules />} />
          <Route path="/instructor/courses/new" element={<InstructorCreateCourse />} />
          <Route path="/instructor/lessons/edit" element={<InstructorLessonEditor />} />
          <Route path="/instructor/practice/edit" element={<InstructorPracticeEditor />} />
          <Route path="/instructor/publish/review" element={<InstructorPublishReview />} />
          <Route path="/instructor/analytics" element={<InstructorCourseAnalytics />} />
          <Route path="/instructor/progress" element={<InstructorLearnerProgress />} />
        </Route>

        <Route path="/overlays" element={<OverlayPreview />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
