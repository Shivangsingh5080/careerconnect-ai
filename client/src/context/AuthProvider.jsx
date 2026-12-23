import { useEffect, useState } from "react";
import { api, getToken, setToken } from "../api";
import { AuthContext } from "./auth-context";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // While a saved token is being checked, show a loading screen instead of flashing the login page
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when the server says the token is no longer valid
  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener("cc-unauthorized", onUnauthorized);
    return () => window.removeEventListener("cc-unauthorized", onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const data = await api.post("/auth/login", { email, password });
    setToken(data.token);
    setUser(data.user);
  };

    // extra is { role, companyName } when a recruiter signs up
    const register = async (name, email, password, extra = {}) => {
      const data = await api.post("/auth/register", { name, email, password, ...extra });
      setToken(data.token);
      setUser(data.user);
    };
    // Merge changes into the signed-in user, e.g. after the name is edited on My Profile
    const updateUser = (changes) => setUser((u) => (u ? { ...u, ...changes } : u));
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>{children}</AuthContext.Provider>;
}