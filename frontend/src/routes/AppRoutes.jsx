import { Routes, Route } from "react-router-dom";
import Login from "../pages/auth/Login";
import Signup from "../pages/auth/Signup";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import Home from "../pages/Home";
import ProtectedRoute from "../components/ProtectedRoute";
import Profile from "../pages/Profile";
import Start from "../pages/Start";
import Chat from "../pages/Chat";
import Questionnaire from "../pages/Questionnaire.jsx";
import ProInterview from "../pages/ProInterview";
import RepoAnalyzer from "../pages/RepoAnalyzer";
import RepoInterview from '../pages/RepoInterview';
import Categories from "../pages/Categories.jsx";
import Skills from "../pages/Skills.jsx";
import SkillPractice from "../pages/SkillPractice.jsx";
import ResumeSectionPractice from "../pages/ResumeSectionPractice.jsx";
import KnowledgeGraph from "../components/KnowledgeGraph.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/pro" element={<ProtectedRoute><ProInterview /></ProtectedRoute>} />

      <Route
        path="/practice"
        element={
          <ProtectedRoute>
            <Categories />
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice/skills"
        element={
          <ProtectedRoute>
            <Skills />
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice/skills/:skill"
        element={
          <ProtectedRoute>
            <SkillPractice />
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice/skills/:skill/knowledge-graph"
        element={
          <ProtectedRoute>
            <KnowledgeGraph />  
          </ProtectedRoute>
        }
      />
      <Route
        path="/practice/section/:sectionName"
        element={<ProtectedRoute><ResumeSectionPractice /></ProtectedRoute>}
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
      <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Home /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/questionnaire" element={<ProtectedRoute><Questionnaire /></ProtectedRoute>} />
      <Route path="/repo/analyze" element={<ProtectedRoute><RepoAnalyzer /></ProtectedRoute>} />
    </Routes>
  );
}
