import { createContext, useCallback, useEffect, useState } from "react";
import { setUnauthorizedHandler } from "../services/api";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState("");

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setSessionExpiredMessage(
        "Your session has expired. Please log in again."
      );
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadUser() {
      try {
        const res = await getCurrentUser();
        if (active) {
          setUser(res.data || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadUser();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginUser(credentials);
    setSessionExpiredMessage("");
    setUser(res.data);
    return res;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await registerUser(payload);
    setSessionExpiredMessage("");
    setUser(res.data);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setSessionExpiredMessage("");
    }
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionExpiredMessage("");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpiredMessage,
        clearSessionMessage,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

