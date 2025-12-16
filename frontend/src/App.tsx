import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HeadquarterProvider } from './context/HeadquarterContext';
import { ToastProvider } from './context/ToastContext';
import { Dashboard } from './pages/Dashboard';
import { Participants } from './pages/Participants';
import { Logs } from './pages/Logs';
import { Settings } from './pages/Settings';
import { Layout } from './components/Layout';

function App() {
  return (
    <AuthProvider>
      <HeadquarterProvider>
        <ToastProvider>
          <Router>
            <Routes>
               <Route element={<Layout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/participants" element={<Participants />} />
                  <Route path="/logs" element={<Logs />} />
                  <Route path="/settings" element={<Settings />} />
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
