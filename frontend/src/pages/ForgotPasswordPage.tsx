import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";
import AuthBackground from "../components/auth/AuthBackground";
import "./ForgotPasswordPage.css";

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

const ArrowRightIcon = () => (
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
);

const ArrowLeftIcon = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M11 17l-5-5m0 0l5-5m-5 5h12"
    />
  </svg>
);

const CheckCircleIcon = () => (
  <svg
    className="w-8 h-8 text-emerald-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    try {
      await authAPI.forgotPassword(email);
      setSubmitted(true);
      toast.success("Đã gửi link đặt lại mật khẩu!");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Gửi link thất bại. Thử lại sau.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthBackground maxWidth="md">
      {/* Hero section */}
      <div className="text-center mb-8">
        <h1 className="forgot-heading text-4xl md:text-5xl font-bold text-white drop-shadow-lg mb-3 text-balance">
          QUÊN MẬT KHẨU
        </h1>
      </div>

      <div className="auth-card p-8">
        {!submitted ? (
          /* ---- Request form state ---- */
          <form onSubmit={onSubmit} className="space-y-6">
            <p className="text-gray-500 text-sm text-center">
              Nhập email đăng ký để nhận link đặt lại mật khẩu
            </p>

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
                  placeholder="Nhập email của bạn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="auth-input pl-12"
                  autoComplete="email"
                  maxLength={255}
                />
              </div>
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
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <span>Gửi link đặt lại</span>
                  <ArrowRightIcon />
                </>
              )}
            </button>

            {/* Back to login */}
            <div className="text-center">
              <RouterLink
                to="/login"
                className="text-sm text-gray-400 hover:text-gray-600 transition-colors inline-flex items-center gap-1"
              >
                <ArrowLeftIcon />
                <span>Quay lại đăng nhập</span>
              </RouterLink>
            </div>
          </form>
        ) : (
          /* ---- Success state ---- */
          <div className="space-y-6 text-center">
            {/* Animated check icon */}
            <div className="success-icon flex justify-center">
              <div className="w-16 h-16 rounded-full bg-emerald-400/15 border border-emerald-400/35 flex items-center justify-center">
                <CheckCircleIcon />
              </div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Đã gửi!</h2>
              <p className="text-gray-500 text-sm">
                Kiểm tra hộp thư{" "}
                <span className="text-purple-600 font-medium">{email}</span> để
                đặt lại mật khẩu.
              </p>
              <p className="text-gray-400 text-xs mt-2">
                Không thấy email? Kiểm tra thư mục spam.
              </p>
            </div>

            {/* Resend link */}
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-sm text-purple-600 hover:text-purple-700 transition-colors underline underline-offset-2"
            >
              Gửi lại
            </button>

            {/* Back to login button */}
            <div>
              <RouterLink to="/login" className="auth-button-secondary">
                <ArrowLeftIcon />
                <span>Quay lại đăng nhập</span>
              </RouterLink>
            </div>
          </div>
        )}
      </div>
    </AuthBackground>
  );
}
