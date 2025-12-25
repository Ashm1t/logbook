import { Routes, Route, Navigate } from 'react-router-dom';
import TemplatesPage from './pages/TemplatesPage';
import EditorPage from './pages/EditorPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/editor/:templateId" element={<EditorPage />} />
          <Route path="/" element={<Navigate to="/templates" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
