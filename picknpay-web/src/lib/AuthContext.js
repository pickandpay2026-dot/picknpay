"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "@/lib/api";

const AuthContext = createContext(null);
const TOKEN_KEY = "picknpay_auth_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      window.queueMicrotask(() => setIsLoading(false));
      return;
    }

    window.queueMicrotask(() => setToken(storedToken));
    authApi
      .me(storedToken)
      .then((data) => setUser(data.user))
      .catch(() => {
        window.localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  function persistSession(data) {
    if (!data?.token || !data?.user) {
      throw new Error("Authentication response is incomplete.");
    }

    window.localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
  }

  const logout = useCallback(async () => {
    if (token) {
      try {
        await authApi.logout(token);
      } catch {
        // Local logout remains reliable if the API is temporarily unavailable.
      }
    }

    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem("picknpay_customer_name");
    window.localStorage.removeItem("picknpay_customer_location");
    setToken(null);
    setUser(null);
  }, [token]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      persistSession,
      logout,
    }),
    [user, token, isLoading, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
