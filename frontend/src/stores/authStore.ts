import { create } from "zustand";
import { persist } from "zustand/middleware";

interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
  studentCode?: string | null;
  major?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      login: (user, token) => {
        if (localStorage.getItem("devMode") === "true") {
          console.log("[AuthStore] Login called with user:", user);
          console.log("[AuthStore] Token length:", token.length);
        }
        set({ user, token });
        if (localStorage.getItem("devMode") === "true") {
          console.log("[AuthStore] State updated successfully");
        }
      },
      logout: () => {
        if (localStorage.getItem("devMode") === "true") {
          console.log("[AuthStore] Logout called");
        }
        set({ user: null, token: null });
      },
      setUser: (user) => {
        if (localStorage.getItem("devMode") === "true") {
          console.log("[AuthStore] SetUser called with:", user);
        }
        set({ user });
      },
    }),
    {
      name: "auth-storage",
    },
  ),
);
