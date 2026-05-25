import { useState, useRef, useEffect } from "react";
import { useAuthStore } from "../stores/authStore";
import { Input, Label } from "@heroui/react";
import {
  UserIcon,
  KeyIcon,
  AcademicCapIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import FaceVerificationInline from "../components/FaceVerificationInline";
import { useNavigate } from "react-router-dom";
import { aiAPI, authAPI } from "../services/api";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const isVerifiedRef = useRef(false);
  const hasFaceCheckedRef = useRef(false);
  const [isCheckingFace, setIsCheckingFace] = useState(true);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Kiểm tra user đã đăng ký khuôn mặt chưa
  useEffect(() => {
    if (!user?.username || hasFaceCheckedRef.current) return;
    hasFaceCheckedRef.current = true;
    aiAPI.hasFace(user.username).then((has) => {
      if (has === false) {
        // Chắc chắn chưa có ảnh → redirect đăng ký
        toast("Bạn chưa đăng ký khuôn mặt. Vui lòng đăng ký trước.", {
          icon: "👤",
        });
        navigate("/register-face");
      } else {
        // has === true hoặc null (không kiểm tra được) → cho vào, hiện inline verify
        setIsCheckingFace(false);
      }
    });
  }, [user?.username]);

  const handleVerified = (verified: boolean) => {
    if (verified) {
      isVerifiedRef.current = true;
      setIsVerified(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.newPassword) {
      if (formData.newPassword !== formData.confirmPassword) {
        toast.error("Mật khẩu xác nhận không khớp");
        return;
      }
      if (!formData.currentPassword) {
        toast.error("Vui lòng nhập mật khẩu hiện tại");
        return;
      }
    }

    try {
      setIsSaving(true);
      const payload: any = { fullName: formData.fullName };
      if (formData.newPassword) {
        payload.newPassword = formData.newPassword;
        payload.currentPassword = formData.currentPassword;
      }
      await authAPI.updateProfile(payload);
      setUser({ ...user!, fullName: formData.fullName });
      toast.success("Cập nhật thông tin thành công");
      setIsEditing(false);
      setFormData((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
    } catch (error) {
      toast.error("Có lỗi xảy ra khi cập nhật thông tin");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      fullName: user?.fullName || "",
      email: user?.email || "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Loading khi đang kiểm tra đăng ký khuôn mặt */}
      {isCheckingFace && (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="text-center text-gray-500">Đang kiểm tra...</div>
        </div>
      )}

      {!isCheckingFace && (
        <>
          {/* Inline face verification hoặc nội dung profile */}
          {!isVerified ? (
            <FaceVerificationInline
              onVerified={handleVerified}
              userId={user?.username}
            />
          ) : (
            <>
              {/* Hero section */}
              <div className="relative">
                <div className="relative z-10">
                  <h1 className="text-4xl md:text-5xl font-bold text-indigo-900 mb-3">
                    Thông tin cá nhân
                  </h1>
                  <p className="text-gray-600 text-lg">
                    Quản lý thông tin và cài đặt tài khoản của bạn
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profile Card */}
                <div className="glass-card">
                  <div className="flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white text-3xl font-bold mb-4">
                      {user?.fullName
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("") || "U"}
                    </div>
                    <h2 className="text-2xl font-bold text-indigo-900 mb-1">
                      {user?.fullName}
                    </h2>
                    <p className="text-gray-600 mb-2">{user?.email}</p>
                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-sm font-medium mb-4">
                      {user?.role === "admin"
                        ? "Quản trị viên"
                        : user?.role === "teacher"
                          ? "Giảng viên"
                          : "Sinh viên"}
                    </div>
                  </div>
                </div>

                {/* Edit Form */}
                <div className="glass-card lg:col-span-2">
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-indigo-200">
                    <h2 className="text-xl font-bold text-indigo-900">
                      Chỉnh sửa thông tin
                    </h2>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="glass-button-secondary px-4 py-2 rounded-lg text-sm font-medium"
                      >
                        Chỉnh sửa
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
                        <UserIcon className="w-5 h-5" />
                        Thông tin cơ bản
                      </h3>

                      <div>
                        <Label>Họ và tên</Label>
                        <Input
                          placeholder="Nhập họ và tên"
                          value={formData.fullName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              fullName: e.target.value,
                            })
                          }
                          disabled={!isEditing}
                          className="max-w-full"
                        />
                      </div>

                      <div>
                        <Label>Email</Label>
                        <Input
                          type="email"
                          placeholder="Nhập email"
                          value={formData.email}
                          disabled
                          className="max-w-full"
                        />
                      </div>
                    </div>

                    {/* Student Info (readonly) */}
                    {user?.role === "student" && (
                      <div className="space-y-4 pt-4 border-t border-indigo-200">
                        <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
                          <AcademicCapIcon className="w-5 h-5" />
                          Thông tin sinh viên
                        </h3>

                        <div>
                          <Label>Mã sinh viên</Label>
                          <Input
                            value={user?.studentCode || "Chưa cập nhật"}
                            disabled
                            className="max-w-full"
                          />
                        </div>

                        <div>
                          <Label>Ngành học</Label>
                          <Input
                            value={user?.major || "Chưa cập nhật"}
                            disabled
                            className="max-w-full"
                          />
                        </div>
                      </div>
                    )}

                    {/* Change Password */}
                    {isEditing && (
                      <div className="space-y-4 pt-4 border-t border-indigo-200">
                        <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
                          <KeyIcon className="w-5 h-5" />
                          Đổi mật khẩu
                        </h3>

                        <div>
                          <Label>Mật khẩu hiện tại</Label>
                          <Input
                            type="password"
                            placeholder="Nhập mật khẩu hiện tại"
                            value={formData.currentPassword}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                currentPassword: e.target.value,
                              })
                            }
                            className="max-w-full"
                          />
                        </div>

                        <div>
                          <Label>Mật khẩu mới</Label>
                          <Input
                            type="password"
                            placeholder="Nhập mật khẩu mới"
                            value={formData.newPassword}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                newPassword: e.target.value,
                              })
                            }
                            className="max-w-full"
                          />
                        </div>

                        <div>
                          <Label>Xác nhận mật khẩu mới</Label>
                          <Input
                            type="password"
                            placeholder="Nhập lại mật khẩu mới"
                            value={formData.confirmPassword}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                confirmPassword: e.target.value,
                              })
                            }
                            className="max-w-full"
                          />
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    {isEditing && (
                      <div className="flex gap-3 pt-4">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="glass-button-primary flex-1 px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
                        >
                          {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancel}
                          className="glass-button-secondary flex-1 px-4 py-2 rounded-lg text-sm font-medium"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
