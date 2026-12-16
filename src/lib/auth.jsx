import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, clearTokens, getAccessToken, setUnauthorizedHandler, storeTokens } from "@/lib/api";
import { auth as authApi } from "@/lib/endpoints";
import { useI18n } from "@/lib/i18n";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setLanguage } = useI18n();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyUser = useCallback(
    (nextUser) => {
      setUser(nextUser ?? null);
      if (nextUser?.language) setLanguage(nextUser.language, false);
    },
    [setLanguage]
  );

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null);
      return null;
    }
    try {
      const me = await authApi.me();
      applyUser(me);
      return me;
    } catch (error) {
      if (error?.status === 401) setUser(null);
      return null;
    }
  }, [applyUser]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (getAccessToken()) {
        try {
          const me = await authApi.me();
          if (alive) applyUser(me);
        } catch {
          if (alive && !getAccessToken()) setUser(null);
        }
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [applyUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = storeTokens(await authApi.login(email, password));
      applyUser(data?.user);
      return data?.user;
    },
    [applyUser]
  );

  const register = useCallback(
    async (name, email, password, language) => {
      const data = storeTokens(await authApi.register(name, email, password, language));
      applyUser(data?.user);
      return data?.user;
    },
    [applyUser]
  );

  const completeGoogle = useCallback(
    async (credential) => {
      const data = storeTokens(await authApi.google(credential));
      applyUser(data?.user);
      return data?.user;
    },
    [applyUser]
  );

  const completeDiscord = useCallback(
    async (code) => {
      const data = storeTokens(await authApi.discordVerifyCode(code));
      applyUser(data?.user);
      return data?.user;
    },
    [applyUser]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, applyUser, setUser, completeGoogle, completeDiscord }),
    [user, loading, login, register, logout, refreshUser, applyUser, completeGoogle, completeDiscord]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
