import { useState, useEffect, useRef } from "react";
import {
  useNavigate,
  useSearchParams,
  Link as RouterLink,
} from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";
import AuthBackground from "../components/auth/AuthBackground";
import PasswordInput from "../components/auth/PasswordInput";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Flag để tránh verify 2 lần do React Strict Mode
  const hasVerified = useRef(false);

  useEffect(() => {
    const verifyToken = async () => {
      // Chỉ verify 1 lần
      if (hasVerified.current) return;
      hasVerified.current = true;

      if (!token) {
        toast.error("Link không hợp lệ");
        setVerifying(false);
        return;
      }

      try {
        await authAPI.verifyResetToken(token);
        setTokenValid(true);
      } catch (error: any) {
        console.error("Token verification error:", error);
        toast.error(
          error.response?.data?.message || "Link không hợp lệ hoặc đã hết hạn",
        );
        setTokenValid(false);
      } finally {
        setVerifying(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Tránh submit nhiều lần
    if (loading) return;

    if (!token) {
      toast.error("Token không hợp lệ");
      return;
    }

    if (newPassword.trim().length < 6) {
      toast.error("Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword(token, newPassword);
      toast.success("Đặt lại mật khẩu thành công!");

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error: any) {
      console.error("Reset password error:", error);
      toast.error(
        error.response?.data?.message ||
          "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <AuthBackground maxWidth="md">
        <div className="auth-card p-8">
          <div className="flex flex-col items-center justify-center space-y-4">
            <svg
              className="animate-spin h-12 w-12 text-purple-600"
              xmlns="http://www.w3.org/2000/svg"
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
            <p className="text-gray-600">Đang xác thực link...</p>
          </div>
        </div>
      </AuthBackground>
    );
  }

  if (!tokenValid) {
    return (
      <AuthBackground maxWidth="md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white drop-shadow-lg mb-2">
            Link không hợp lệ
          </h1>
          <p className="text-purple-100 text-sm">
            Link đặt lại mật khẩu đã hết hạn hoặc không hợp lệ
          </p>
        </div>

        <div className="auth-card p-8">
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                Link đặt lại mật khẩu chỉ có hiệu lực trong{" "}
                <strong>24 giờ</strong>. Vui lòng yêu cầu gửi lại email đặt lại
                mật khẩu.
              </p>
            </div>

            <RouterLink
              to="/forgot-password"
              className="block w-full text-center bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
            >
              Yêu cầu link mới
            </RouterLink>

            <RouterLink
              to="/login"
              className="block w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-4 rounded-lg transition duration-200"
            >
              Quay lại đăng nhập
            </RouterLink>
          </div>
        </div>
      </AuthBackground>
    );
  }

  return (
    <AuthBackground maxWidth="md">
      <div className="text-center mb-8">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-100 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-purple-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
            />
          </svg>
        </div>
        <h1 className="forgot-heading text-4xl md:text-5xl font-bold text-white drop-shadow-lg mb-3 whitespace-nowrap">
          ĐẶT LẠI MẬT KHẨU
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="auth-card p-8 space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            Mật khẩu mới phải có ít nhất <strong>6 ký tự</strong>.
          </p>
        </div>

        <PasswordInput
          id="newPassword"
          name="newPassword"
          label="Mật khẩu mới"
          placeholder="Nhập mật khẩu mới"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          autoComplete="new-password"
        />

        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          placeholder="Nhập lại mật khẩu mới"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          autoComplete="new-password"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 shadow-md hover:shadow-lg disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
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
              Đang đặt lại...
            </span>
          ) : (
            "Đặt lại mật khẩu"
          )}
        </button>

        <div className="text-center">
          <RouterLink
            to="/login"
            className="text-purple-600 hover:text-purple-700 font-medium text-sm"
          >
            ← Quay lại đăng nhập
          </RouterLink>
        </div>
      </form>
    </AuthBackground>
  );
}
