import { useState } from "react";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import AuthBackground from "../components/auth/AuthBackground";
import PasswordInput from "../components/auth/PasswordInput";
import "./LoginPage.css";

const UserIcon = () => (
  <svg
    className="w-5 h-5 text-gray-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
    />
  </svg>
);

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [usernameMaxLength, setUsernameMaxLength] = useState(100);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const devMode = localStorage.getItem("devMode") === "true";

    const formData = new FormData(e.currentTarget);
    const usernameOrEmail = formData.get("usernameOrEmail") as string;
    const password = formData.get("password") as string;

    try {
      if (devMode) {
        console.log("[LoginPage] Attempting login with:", { usernameOrEmail });
      }

      const response = await authAPI.login(usernameOrEmail, password);

      if (devMode) {
        console.log("[LoginPage] Login response:", response);
        console.log("[LoginPage] Response data:", response.data);
      }

      const { user, token } = response.data;

      if (!user || !token) {
        throw new Error("Invalid response: missing user or token");
      }

      if (devMode) {
        console.log("[LoginPage] User data:", user);
        console.log(
          "[LoginPage] Token received:",
          token.substring(0, 20) + "...",
        );
      }

      login(user, token);

      if (devMode) {
        console.log("[LoginPage] Auth state updated");
        console.log("[LoginPage] Navigating to dashboard...");
      }

      toast.success("Đăng nhập thành công!");

      setTimeout(() => {
        navigate("/", { replace: true });
      }, 1500);
    } catch (error: any) {
      if (devMode) {
        console.error("[LoginPage] Login error:", error);
        console.error("[LoginPage] Error response:", error.response);
      }
      toast.error(error.response?.data?.message || "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackground maxWidth="md">
      {/* Hero section */}
      <div className="text-center mb-8">
        <h1 className="login-heading text-4xl md:text-5xl font-bold text-white drop-shadow-lg mb-3 text-balance">
          ĐĂNG NHẬP
        </h1>
      </div>

      {/* Login form card */}
      <form onSubmit={onSubmit} className="auth-card p-8 space-y-6">
        {/* Username/Email field */}
        <div>
          <label htmlFor="usernameOrEmail" className="auth-label">
            Tên đăng nhập hoặc Email
          </label>
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
              <UserIcon />
            </div>
            <input
              type="text"
              id="usernameOrEmail"
              name="usernameOrEmail"
              required
              placeholder="Nhập tên đăng nhập hoặc email"
              className="auth-input pl-12"
              autoComplete="username"
              maxLength={usernameMaxLength}
              onChange={(e) => {
                const value = e.target.value;
                setUsernameMaxLength(value.includes("@") ? 255 : 100);
              }}
            />
          </div>
        </div>

        {/* Password field */}
        <PasswordInput
          id="password"
          name="password"
          label="Mật khẩu"
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
        />

        {/* Forgot password link */}
        <div className="text-right">
          <RouterLink
            to="/forgot-password"
            className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
          >
            Quên mật khẩu?
          </RouterLink>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className="glass-button-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <svg
                className="animate-spin h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Đang đăng nhập...</span>
            </>
          ) : (
            <>
              <span>Đăng nhập</span>
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </>
          )}
        </button>


      </form>
    </AuthBackground>
  );
}
