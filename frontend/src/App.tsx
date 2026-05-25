import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuthStore } from "./stores/authStore";

// Pages
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import DashboardPage from "./pages/DashboardPage";
import ClassesPage from "./pages/ClassesPage";
import ClassDetailPage from "./pages/ClassDetailPage";
import StudentsPage from "./pages/StudentsPage";
import StudentDetailPage from "./pages/StudentDetailPage";
import AttendancePage from "./pages/AttendancePage";
import ReportsPage from "./pages/ReportsPage";
import UsersPage from "./pages/UsersPage";
import MyClassesPage from "./pages/MyClassesPage";
import RegisterClassPage from "./pages/RegisterClassPage";
import CreateClassPage from "./pages/CreateClassPage.tsx";
import ProfilePage from "./pages/ProfilePage";
import RegisterFacePage from "./pages/RegisterFacePage";
import MyAttendancePage from "./pages/MyAttendancePage";

// Layout
import Layout from "./components/Layout";

function App() {
  const { user } = useAuthStore();

  // Dev mode logging
  if (localStorage.getItem("devMode") === "true") {
    console.log("[App] Current user:", user);
    console.log("[App] Is authenticated:", !!user);
  }

  return (
    <>
      <Toaster position="bottom-right" />
      <Routes>
        {/* Public routes */}
        <Route
          path="/login"
          element={!user ? <LoginPage /> : <Navigate to="/" />}
        />
        <Route
          path="/register"
          element={<Navigate to="/login" replace />}
        />
        <Route
          path="/forgot-password"
          element={!user ? <ForgotPasswordPage /> : <Navigate to="/" />}
        />
        <Route
          path="/reset-password"
          element={!user ? <ResetPasswordPage /> : <Navigate to="/" />}
        />
        <Route
          path="/verify-email"
          element={!user ? <VerifyEmailPage /> : <Navigate to="/" />}
        />

        {/* Protected routes */}
        <Route element={user ? <Layout /> : <Navigate to="/login" />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/register-face" element={<RegisterFacePage />} />

          {/* Admin routes */}
          {user?.role === "admin" && (
            <>
              <Route path="/users" element={<UsersPage />} />
              <Route path="/classes" element={<ClassesPage />} />
              <Route path="/classes/create" element={<CreateClassPage />} />
              <Route path="/classes/:id/edit" element={<CreateClassPage />} />
              <Route path="/classes/:classCode" element={<ClassDetailPage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/students/create" element={<StudentsPage />} />
              <Route
                path="/students/:studentCode"
                element={<StudentDetailPage />}
              />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </>
          )}

          {/* Teacher routes */}
          {user?.role === "teacher" && (
            <>
              <Route path="/classes" element={<ClassesPage />} />
              <Route path="/classes/:classCode" element={<ClassDetailPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </>
          )}

          {/* Student routes */}
          {user?.role === "student" && (
            <>
              <Route path="/classes" element={<MyClassesPage />} />
              <Route path="/my-classes" element={<MyClassesPage />} />
              <Route path="/register-class" element={<RegisterClassPage />} />
              <Route path="/my-attendance" element={<MyAttendancePage />} />
              <Route path="/classes/:classCode" element={<ClassDetailPage />} />
            </>
          )}
        </Route>
      </Routes>
    </>
  );
}

export default App;
