import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ParticleFieldCanvas } from './components/ThreeScene';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { FloatingVoiceAssistant } from './components/FloatingVoiceAssistant';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudyAssistantPage } from './pages/StudyAssistantPage';
import { PdfIntelligencePage } from './pages/PdfIntelligencePage';
import { QuizGeneratorPage } from './pages/QuizGeneratorPage';
import { AttendanceTrackerPage } from './pages/AttendanceTrackerPage';
import { CareerGuidancePage } from './pages/CareerGuidancePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="relative min-h-screen">
          <div className="campus-bg-mesh" />
          <ParticleFieldCanvas />
          <Navbar />

          <main className="pb-16">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <StudyAssistantPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pdf"
                element={
                  <ProtectedRoute>
                    <PdfIntelligencePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/quiz"
                element={
                  <ProtectedRoute>
                    <QuizGeneratorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/attendance"
                element={
                  <ProtectedRoute>
                    <AttendanceTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/career"
                element={
                  <ProtectedRoute>
                    <CareerGuidancePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <FloatingVoiceAssistant />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
