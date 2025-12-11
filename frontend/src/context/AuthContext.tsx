import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Mock User
  const user = {
      full_name: "Оператор",
      email: "system@local"
  };
  const loading = false;

  const login = async () => true;
  const logout = () => {};

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, isAuthenticated: true }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export { API_URL };
