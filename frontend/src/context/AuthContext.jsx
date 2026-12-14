// Global authentication context backed strictly by HttpOnly cookies and /auth/me hydration (no localStorage token storage).

import { useState, useCallback, useEffect } from "react";
import { AuthContext } from "./auth-context";
import { authService } from "../services/authService";

function normalizeUser(userData) {
  if (!userData || typeof userData !== "object") {
    throw new Error("Invalid user information received.");
  }

  const normalizedRole = userData.role || userData.accountType;
  if (!["customer", "artisan", "admin"].includes(normalizedRole)) {
    throw new Error(`Invalid account type received: ${normalizedRole || "missing"}`);
  }

  return {
    ...userData,
    role: normalizedRole,
    accountType: normalizedRole,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [artisan, setArtisan] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await authService.getMe();
      if (res?.data?.user) {
        setUser(normalizeUser(res.data.user));
        setArtisan(res.data.artisan || null);
      } else {
        setUser(null);
        setArtisan(null);
      }
    } catch {
      setUser(null);
      setArtisan(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((res) => {
        if (!active) return;
        if (res?.data?.user) {
          setUser(normalizeUser(res.data.user));
          setArtisan(res.data.artisan || null);
        } else {
          setUser(null);
          setArtisan(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setArtisan(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback((userData, artisanData = null) => {
    const normalizedUser = normalizeUser(userData);
    setUser(normalizedUser);
    setArtisan(artisanData || null);
    setLoading(false);
    return normalizedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session state even if network request fails
    } finally {
      setUser(null);
      setArtisan(null);
    }
  }, []);

  const updateUser = useCallback((updatedData) => {
    setUser((previousUser) => {
      if (!previousUser) return null;
      return normalizeUser({
        ...previousUser,
        ...updatedData,
      });
    });
  }, []);

  const value = {
    user,
    artisan,
    setArtisan,
    loading,
    isLoggedIn: Boolean(user),
    role: user?.role || null,
    login,
    logout,
    updateUser,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
