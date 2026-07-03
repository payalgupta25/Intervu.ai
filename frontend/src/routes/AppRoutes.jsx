import { Routes, Route } from "react-router-dom";
import Login from "../pages/auth/Login";
import Signup from "../pages/auth/Signup";
import Home from "../pages/Home";
import ProtectedRoute from "../components/ProtectedRoute";
import Profile from "../pages/Profile";
import Start from "../pages/Start";
<<<<<<< HEAD
import Questionnaire from "../pages/Questionnaire.jsx"
=======
import RepoAnalyzer from "../pages/RepoAnalyzer";
>>>>>>> 8d55a4f878980ab5906d46914d8bfc6aa27803e8

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route path="/questionnaire" element={<Questionnaire/>} />

      <Route 
        path="/repo/analyze"
        element={
          <ProtectedRoute>
            <RepoAnalyzer />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}