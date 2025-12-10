import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HeadquarterProvider } from './context/HeadquarterContext';
import { ToastProvider } from './context/ToastContext';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Participants } from './pages/Participants';
import { Logs } from './pages/Logs';
import { Settings } from './pages/Settings';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

function App() {
  return (
    <AuthProvider>
      <HeadquarterProvider>
        <ToastProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route element={<ProtectedRoute />}>
                 <Route element={<Layout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/participants" element={<Participants />} />
                    <Route path="/logs" element={<Logs />} />
                    <Route path="/settings" element={<Settings />} />
                 </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Router>
        </ToastProvider>
      </HeadquarterProvider>
    </AuthProvider>
  );
}

export default App;
