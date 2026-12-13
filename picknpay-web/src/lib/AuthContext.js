"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "@/lib/api";

const AuthContext = createContext(null);
const TOKEN_KEY = "picknpay_auth_token";
const CUSTOMER_LOCATION_KEY = "picknpay_customer_location";
const LEGACY_AUTO_LOCATION = "Ngong, Nairobi";
const SUPPORTED_ROLES = new Set(["customer", "administrator", "merchant", "service_provider", "delivery_rider"]);

function hasSupportedRole(user) {
  return Boolean(user?.role && SUPPORTED_ROLES.has(user.role));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem("picknpay_customer_name");
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((data) => {
    if (!data?.token || !data?.user) {
      throw new Error("Authentication response is incomplete.");
    }

    if (!hasSupportedRole(data.user)) {
      clearSession();
      throw new Error("The account has an invalid role.");
    }

    window.localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
  }, [clearSession]);

  useEffect(() => {
    if (window.localStorage.getItem(CUSTOMER_LOCATION_KEY) === LEGACY_AUTO_LOCATION) {
      window.localStorage.removeItem(CUSTOMER_LOCATION_KEY);
    }

    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      window.queueMicrotask(() => setIsLoading(false));
      return;
    }

    window.queueMicrotask(() => setToken(storedToken));
    authApi
      .me(storedToken)
      .then((data) => {
        if (!hasSupportedRole(data.user)) {
          clearSession();
          return;
        }

        setUser(data.user);
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => setIsLoading(false));
  }, [clearSession]);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener("picknpay:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("picknpay:unauthorized", handleUnauthorized);
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    if (!token) {
      clearSession();
      return null;
    }

    try {
      const data = await authApi.me(token);
      if (!hasSupportedRole(data.user)) {
        clearSession();
        return null;
      }

      setUser(data.user);
      return data.user;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession, token]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    persistSession(data);
    return data;
  }, [persistSession]);

  const register = useCallback(async (registration) => {
    const data = await authApi.register(registration);
    persistSession(data);
    return data;
  }, [persistSession]);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await authApi.logout(token);
      } catch {
        // Local logout remains reliable if the API is temporarily unavailable.
      }
    }

    clearSession();
  }, [clearSession, token]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user && hasSupportedRole(user)),
      isCustomer: user?.role === "customer",
      isAdministrator: user?.role === "administrator",
      isMerchant: user?.role === "merchant",
      isServiceProvider: user?.role === "service_provider",
      isDeliveryRider: user?.role === "delivery_rider",
      isLoading,
      persistSession,
      refreshUser,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, persistSession, refreshUser, login, register, logout],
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
