
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

// Login and Signup
import Login from "./Pages/Login";
import Signup from "./Pages/Signup";
import ForgotPassword from "./Pages/ForgotPassword";

// Admin Pages
import AdminDashboard from "./Pages/admin/AdminDashboard";
import ManageStudents from "./Pages/admin/ManageStudents";
import ManageInstructors from "./Pages/admin/ManageInstructors";
import ManageCourses from "./Pages/admin/ManageCourses";
import AdminReports from "./Pages/admin/AdminReports";
import AdminManagement from "./Pages/admin/AdminManagement";

// Instructor Pages
import InstructorDashboard from "./Pages/instructor/InstructorDashboard";
import MyCourses from "./Pages/instructor/MyCourses";
import InstructorStudents from "./Pages/instructor/InstructorStudents";
import LearningMaterials from "./Pages/instructor/LearningMaterials";
import AIQuestionGenerator from "./Pages/instructor/AIQuestionGenerator";
import CreateAssessment from "./Pages/instructor/CreateAssessment";
import StudentPerformance from "./Pages/instructor/StudentPerformance";

// Student Pages
import StudentDashboard from "./Pages/student/StudentDashboard";
import StudentCourses from "./Pages/student/MyCourses";
import StudentMaterials from "./Pages/student/LearningMaterials";
import MyAssessments from "./Pages/student/MyAssessments";
import TakeAssessment from "./Pages/student/TakeAssessment";
import MyResults from "./Pages/student/MyResults";
import Recommendations from "./Pages/student/Recommendations";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Authentication */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/students" element={<ManageStudents />} />
        <Route path="/admin/instructors" element={<ManageInstructors />} />
        <Route path="/admin/courses" element={<ManageCourses />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/admins" element={<AdminManagement />} />

        {/* Instructor */}
        <Route path="/instructor/dashboard" element={<InstructorDashboard />} />
        <Route path="/instructor/courses" element={<MyCourses />} />
        <Route path="/instructor/students" element={<InstructorStudents />} />
        <Route path="/instructor/materials" element={<LearningMaterials />} />
        <Route path="/instructor/ai-questions" element={<AIQuestionGenerator />} />
        <Route path="/instructor/assessments" element={<CreateAssessment />} />
        <Route path="/instructor/performance" element={<StudentPerformance />} />

        {/* Student */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/courses" element={<StudentCourses />} />
        <Route path="/student/materials" element={<StudentMaterials />} />
        <Route path="/student/assessments" element={<MyAssessments />} />
        <Route path="/student/take-assessment" element={<TakeAssessment />} />
        <Route path="/student/results" element={<MyResults />} />
        <Route path="/student/recommendations" element={<Recommendations />} />

        {/* Page Not Found */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
