import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import ProtectedRoute from "./components/common/ProtectedRoute";

import HomePage from "./pages/public/HomePage";
import LoginPage from "./pages/public/LoginPage";
import CatalogPage from "./pages/public/CatalogPage";

import StudentDashboard from "./pages/student/StudentDashboard";
import CoursePlayer from "./pages/student/CoursePlayer";
import TestRunner from "./pages/student/TestRunner";
import ParentDashboard from "./pages/parent/ParentDashboard";
import TutorDashboard from "./pages/tutor/TutorDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";

import "./styles/app.css";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";

const RoleDashboard = () => {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case "учащийся":
      return <StudentDashboard />;
    case "родитель":
      return <ParentDashboard />;
    case "преподаватель":
      return <TeacherDashboard />;
    case "куратор":
      return <TutorDashboard />;
    case "администратор":
      return <AdminDashboard />;
    default:
      return <Navigate to="/" replace />;
  }
};

const AppContent = () => {
  const { user } = useAuth();

  return (
    <div className="App">
      <Navbar user={user} />

      <div style={{ flexGrow: 1 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/catalog" element={<CatalogPage />} />

          <Route path="/dashboard" element={<RoleDashboard />} />

          <Route
            path="/course/:courseId"
            element={
              <ProtectedRoute user={user} allowedRoles={["учащийся"]}>
                <CoursePlayer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/test/:testId"
            element={
              <ProtectedRoute user={user} allowedRoles={["учащийся"]}>
                <TestRunner />
              </ProtectedRoute>
            }
          />

          <Route
            path="/teacher/courses"
            element={
              <ProtectedRoute user={user} allowedRoles={["учитель"]}>
                <TeacherDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/parent"
            element={
              <ProtectedRoute user={user} allowedRoles={["родитель"]}>
                <ParentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor"
            element={
              <ProtectedRoute user={user} allowedRoles={["куратор"]}>
                <TutorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute user={user} allowedRoles={["администратор"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <Footer />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
