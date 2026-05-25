import { useState, useEffect } from "react";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";
import AuthBackground from "../components/auth/AuthBackground";
import AuthDivider from "../components/auth/AuthDivider";
import PasswordInput from "../components/auth/PasswordInput";
import "./RegisterPage.css";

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

const MailIcon = () => (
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
      d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
    />
  </svg>
);

const FullNameIcon = () => (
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
      d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

const PhoneIcon = () => (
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
      d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
    />
  </svg>
);

const InfoIcon = () => (
  <svg
    className="w-5 h-5 text-purple-500 flex-shrink-0"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");

  // Hidden dev helper: call `fastinfo()` in the browser console to autofill sample data.
  useEffect(() => {
    const enabled =
      import.meta.env.DEV || localStorage.getItem("devMode") === "true";
    if (!enabled) return;

    (window as any).fastinfo = () => {
      try {
        const sample = {
          username: "baohoang",
          email: "baothais2000@gmail.com",
          fullName: "Bảo Văn Hoàng Lê",
          phone: "0000000000",
          password: "123456789",
          confirmPassword: "123456789",
        };

        setEmail(sample.email);

        const setInput = (id: string, value: string) => {
          const el = document.getElementById(id) as HTMLInputElement | null;
          if (!el) return;
          el.value = value;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        };

        setInput("username", sample.username);
        setInput("fullName", sample.fullName);
        setInput("phone", sample.phone);
        setInput("password", sample.password);
        setInput("confirmPassword", sample.confirmPassword);

        // eslint-disable-next-line no-console
        console.info("fastinfo: sample registration data applied (dev only)");
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("fastinfo failed:", err);
      }
    };

    return () => {
      try {
        delete (window as any).fastinfo;
      } catch {}
    };
  }, []);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const devMode = localStorage.getItem("devMode") === "true";

    const formData = new FormData(e.currentTarget);
    const data: Record<string, string> = {};

    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    if (data.password !== data.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      setLoading(false);
      return;
    }

    try {
      if (devMode) {
        console.log("[RegisterPage] Submitting registration:", {
          ...data,
          password: "***",
          confirmPassword: "***",
        });
      }

      const { confirmPassword, ...registerData } = data;
      void confirmPassword;

      const response = await authAPI.register(registerData);

      if (devMode) {
        console.log("[RegisterPage] Registration response:", response.data);
      }

      toast.success("Đăng ký thành công! Vui lòng xác minh email.");

      sessionStorage.setItem("registered_email", email);
      navigate(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (error: any) {
      if (devMode) {
        console.error("[RegisterPage] Registration error:", error);
        console.error("[RegisterPage] Error response:", error.response);
      }
      toast.error(error.response?.data?.message || "Đăng ký thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackground maxWidth="4xl">
      {/* Hero section */}
      <div className="text-center mb-6">
        <h1 className="register-heading text-3xl md:text-4xl font-bold text-white drop-shadow-lg mb-2 text-balance">
          ĐĂNG KÝ
        </h1>
      </div>

      {/* Registration form card */}
      <form onSubmit={onSubmit} className="auth-card p-6 md:p-8 space-y-4">
        {/* Row 1: Username & Email */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Username field */}
          <div>
            <label htmlFor="username" className="auth-label">
              Tên đăng nhập
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                <UserIcon />
              </div>
              <input
                type="text"
                id="username"
                name="username"
                required
                placeholder="Nhập tên đăng nhập"
                className="auth-input pl-12"
                autoComplete="username"
                maxLength={100}
              />
            </div>
          </div>

          {/* Email field */}
          <div>
            <label htmlFor="email" className="auth-label">
              Email
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                <MailIcon />
              </div>
              <input
                type="email"
                id="email"
                name="email"
                required
                placeholder="Nhập email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input pl-12"
                autoComplete="email"
                maxLength={255}
              />
            </div>
          </div>
        </div>

        {/* Row 2: Full name & Phone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Full name field */}
          <div>
            <label htmlFor="fullName" className="auth-label">
              Họ và tên
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                <FullNameIcon />
              </div>
              <input
                type="text"
                id="fullName"
                name="fullName"
                required
                placeholder="Nhập họ và tên"
                className="auth-input pl-12"
                autoComplete="name"
                maxLength={255}
              />
            </div>
          </div>

          {/* Phone field */}
          <div>
            <label htmlFor="phone" className="auth-label">
              Số điện thoại
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                <PhoneIcon />
              </div>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                placeholder="Nhập số điện thoại"
                className="auth-input pl-12"
                autoComplete="tel"
                maxLength={10}
              />
            </div>
          </div>
        </div>

        {/* Hidden role field */}
        <input type="hidden" name="roleName" value="student" />

        {/* Row 3: Password fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PasswordInput
            id="password"
            name="password"
            label="Mật khẩu"
            placeholder="Nhập mật khẩu"
            autoComplete="new-password"
          />
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
          />
        </div>

        {/* Info note */}
        <div className="auth-panel rounded-xl p-4">
          <p className="text-sm text-gray-500 text-center flex items-center justify-center gap-2">
            <InfoIcon />
            <span>
              Bạn có thể bổ sung ảnh khuôn mặt sau khi đăng ký trong trang hồ sơ
            </span>
          </p>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className="glass-button-primary w-full text-lg py-4 disabled:opacity-50 disabled:cursor-not-allowed"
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
              <span>Đang xử lý...</span>
            </>
          ) : (
            <>
              <span>Đăng ký</span>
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

        <AuthDivider />

        {/* Login link */}
        <div className="text-center">
          <RouterLink to="/login" className="auth-button-secondary">
            <span>Đã có tài khoản?</span>
            <span className="font-semibold text-purple-600">
              Đăng nhập ngay
            </span>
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
          </RouterLink>
        </div>
      </form>
    </AuthBackground>
  );
}
