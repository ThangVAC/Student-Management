import { useEffect, useMemo, useState } from "react";
import {
  useNavigate,
  useSearchParams,
  Link as RouterLink,
} from "react-router-dom";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = useMemo(
    () => searchParams.get("email") || "",
    [searchParams],
  );
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<
    "pending" | "success" | "error"
  >("pending");

  useEffect(() => {
    if (!resendCooldown) return;
    const timer = setInterval(
      () => setResendCooldown((prev) => Math.max(prev - 1, 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Auto-verify if token is present
  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const verifyToken = async () => {
      setVerifying(true);
      try {
        await authAPI.verifyEmail(token);
        if (cancelled) return;
        setVerificationStatus("success");
        toast.success(
          "Xác thực email thành công! Đang chuyển đến trang đăng nhập...",
        );
        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 2000);
      } catch (error: any) {
        if (cancelled) return;
        setVerificationStatus("error");
        toast.error(
          error.response?.data?.message || "Token không hợp lệ hoặc đã hết hạn",
        );
      } finally {
        if (!cancelled) setVerifying(false);
      }
    };

    verifyToken();

    return () => {
      cancelled = true;
    };
  }, [token, navigate]);

  // Check email param and security validation (skip if token is present)
  useEffect(() => {
    if (token) return; // Skip if verifying with token
    if (!initialEmail) {
      navigate("/", { replace: true });
      return;
    }

    let cancelled = false;

    const checkEmailStatus = async () => {
      try {
        await authAPI.checkEmailStatus(initialEmail);
      } catch (error: any) {
        if (cancelled) return;
        toast.error(error.response?.data?.message || "Email không hợp lệ");
        navigate("/", { replace: true });
      }
    };

    checkEmailStatus();

    return () => {
      cancelled = true;
    };
  }, [initialEmail, token, navigate]);

  // Cleanup khi rá»i khá»i trang
  useEffect(() => {
    return () => {
      sessionStorage.removeItem("registered_email");
    };
  }, []);

  const handleResendVerification = async () => {
    if (!initialEmail) return;

    setResendingVerification(true);
    try {
      await authAPI.resendVerificationEmail(initialEmail);
      setResendCooldown(120);
      toast.success("Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư!");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Không thể gửi lại email xác thực",
      );
    } finally {
      setResendingVerification(false);
    }
  };

  const openGmail = () => {
    window.open("https://mail.google.com", "_blank");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="floating-shape floating-shape-1" />
      <div className="floating-shape floating-shape-2" />
      <div className="floating-shape floating-shape-3" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white drop-shadow-lg mb-3">
            {token ? "XÁC THỰC EMAIL" : "XÁC MINH EMAIL"}
          </h1>
        </div>

        {/* Token verification UI */}
        {token && (
          <div className="auth-card p-8 space-y-6">
            <div className="text-center space-y-4">
              {verifying && (
                <>
                  <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto">
                    <svg
                      className="animate-spin h-8 w-8 text-purple-600"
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
                  </div>
                  <p className="text-gray-600">
                    Đang xác thực email của bạn...
                  </p>
                </>
              )}

              {!verifying && verificationStatus === "success" && (
                <>
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
                    <svg
                      className="w-8 h-8 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <p className="text-green-600 font-semibold">
                    Xác thực thành công!
                  </p>
                  <p className="text-gray-500 text-sm">
                    Đang chuyển hướng đến trang đăng nhập...
                  </p>
                </>
              )}

              {!verifying && verificationStatus === "error" && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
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
                  <p className="text-red-600 font-semibold">
                    Xác thực thất bại
                  </p>
                  <p className="text-gray-500 text-sm mb-6">
                    Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại
                    email xác thực.
                  </p>
                </>
              )}
            </div>

            {/* Back to login - only show when error */}
            {!verifying && verificationStatus === "error" && (
              <div className="text-center pt-2">
                <RouterLink
                  to="/login"
                  className="inline-flex items-center gap-2 text-gray-500 hover:text-purple-600 transition-colors text-sm group"
                >
                  <svg
                    className="w-4 h-4 group-hover:-translate-x-1 transition-transform"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                    />
                  </svg>
                  <span>Quay lại trang đăng nhập</span>
                </RouterLink>
              </div>
            )}
          </div>
        )}

        {/* Email waiting UI (when no token) */}
        {!token && (
          <div className="auth-card p-8 space-y-6">
            {/* Icon + instructions */}
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto">
                <svg
                  className="w-8 h-8 text-purple-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                  />
                </svg>
              </div>
              <div>
                <p className="text-gray-600 text-sm">
                  Chúng tôi đã gửi link xác thực tới
                </p>
                <p className="text-purple-700 font-semibold text-sm mt-1 break-all">
                  {initialEmail}
                </p>
              </div>
              <p className="text-gray-500 text-xs">
                Mở email và nhấn vào link để kích hoạt tài khoản. Link có hiệu
                lực trong <strong>24 giờ</strong>.
              </p>
            </div>

            {/* Open Gmail Button */}
            <button
              type="button"
              onClick={openGmail}
              className="w-full auth-panel rounded-2xl p-4 flex items-center justify-between hover:bg-purple-50 transition-all duration-200 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                  <svg
                    className="w-5 h-5 text-red-500"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-gray-800 font-semibold text-sm">
                    Mở Gmail
                  </div>
                  <div className="text-gray-400 text-xs">
                    Kiểm tra hộp thư đến
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </button>

            {/* Resend section */}
            <div className="auth-panel rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg
                    className="w-4 h-4 text-blue-500"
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
                </div>
                <div className="flex-1">
                  <p className="text-gray-700 font-semibold text-sm mb-2">
                    Không thấy email?
                  </p>
                  <p className="text-gray-500 text-xs mb-3">
                    Kiểm tra thư mục Spam. Nếu vẫn không có, nhấn gửi lại.
                  </p>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendCooldown > 0 || resendingVerification}
                    className="auth-button-secondary text-sm px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {resendingVerification ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-4 w-4"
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
                        Đang gửi...
                      </span>
                    ) : resendCooldown > 0 ? (
                      `Gửi lại sau ${resendCooldown}s`
                    ) : (
                      <span className="flex items-center gap-2">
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
                            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                          />
                        </svg>
                        Gửi lại email xác thực
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Back to login */}
            <div className="text-center pt-2">
              <RouterLink
                to="/login"
                className="inline-flex items-center gap-2 text-gray-500 hover:text-purple-600 transition-colors text-sm group"
              >
                <svg
                  className="w-4 h-4 group-hover:-translate-x-1 transition-transform"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                  />
                </svg>
                <span>Quay lại trang đăng nhập</span>
              </RouterLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
