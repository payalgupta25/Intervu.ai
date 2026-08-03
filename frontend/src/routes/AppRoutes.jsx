import { Routes, Route } from "react-router-dom";
import Login from "../pages/auth/Login";
import Signup from "../pages/auth/Signup";
import Home from "../pages/Home";
import ProtectedRoute from "../components/ProtectedRoute";
import Profile from "../pages/Profile";
import Start from "../pages/Start";
import Chat from "../pages/Chat";
import Questionnaire from "../pages/Questionnaire.jsx"
import VoiceChat from "../pages/VoiceChat";
import RepoAnalyzer from "../pages/RepoAnalyzer";
import RepoInterview from '../pages/RepoInterview';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/pro" element={<VoiceChat />} />
      <Route
        path="/chat"
        element={
          <ProtectedRoute>
            <Chat />
          </ProtectedRoute>
        }
      />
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

      <Route
        path="/questionnaire"
        element={
          <ProtectedRoute>
            <Questionnaire />
          </ProtectedRoute>
        }
      />

      <Route 
        path="/repoanalyzer"
        element={
          <ProtectedRoute>
            <RepoAnalyzer />
          </ProtectedRoute>
        }
      />

      <Route 
          path="/repo-interview" 
          element={
            <ProtectedRoute>
              <RepoInterview />
            </ProtectedRoute>
          } 
        />

        <Route path="/repo-interview/:id" element={<RepoInterview />} />
    </Routes>
  );
}
  