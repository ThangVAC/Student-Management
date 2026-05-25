import { useState, useEffect } from "react";
import { XMarkIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { teacherAPI } from "../services/api";

interface Teacher {
  id: number;
  teacherCode: string;
  department: string;
  specialization: string;
  bio: string;
  user: {
    id: number;
    username: string;
    email: string;
    fullName: string;
    phone: string;
    isActive: boolean;
  };
}

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  teacher?: Teacher | null; // null = create mode, Teacher = edit mode
}

export default function TeacherModal({
  isOpen,
  onClose,
  onSuccess,
  teacher,
}: TeacherModalProps) {
  const isEdit = !!teacher;
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form fields
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    newPassword: "",
    fullName: "",
    phone: "",
    department: "",
    specialization: "",
    bio: "",
    isActive: true,
  });

  useEffect(() => {
    if (teacher) {
      setForm({
        username: teacher.user.username,
        email: teacher.user.email,
        password: "",
        newPassword: "",
        fullName: teacher.user.fullName,
        phone: teacher.user.phone || "",
        department: teacher.department || "",
        specialization: teacher.specialization || "",
        bio: teacher.bio || "",
        isActive: teacher.user.isActive,
      });
    } else {
      setForm({
        username: "",
        email: "",
        password: "",
        newPassword: "",
        fullName: "",
        phone: "",
        department: "",
        specialization: "",
        bio: "",
        isActive: true,
      });
    }
    setShowPassword(false);
  }, [teacher, isOpen]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        const payload: any = {
          fullName: form.fullName,
          phone: form.phone,
          department: form.department,
          specialization: form.specialization,
          bio: form.bio,
          isActive: form.isActive,
        };
        if (form.newPassword) payload.newPassword = form.newPassword;
        await teacherAPI.update(String(teacher!.id), payload);
        toast.success("Cập nhật giảng viên thành công");
      } else {
        if (!form.password) {
          toast.error("Vui lòng nhập mật khẩu");
          return;
        }
        await teacherAPI.create({
          username: form.username,
          email: form.email,
          password: form.password,
          fullName: form.fullName,
          phone: form.phone,
          department: form.department,
          specialization: form.specialization,
          bio: form.bio,
        });
        toast.success("Tạo giảng viên thành công");
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Đã xảy ra lỗi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-card rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-purple-100/30">
          <div>
            <h2 className="text-xl font-bold glass-heading">
              {isEdit ? "Chỉnh sửa giảng viên" : "Thêm giảng viên mới"}
            </h2>
            <p className="glass-text-muted text-sm mt-0.5">
              {isEdit
                ? `Đang chỉnh sửa: ${teacher!.user.fullName}`
                : "Điền thông tin để tạo tài khoản giảng viên"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-purple-100/40 rounded-full transition-colors"
          >
            <XMarkIcon className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Account info — read-only in edit mode */}
          <div>
            <h3 className="text-sm font-semibold glass-text mb-3 uppercase tracking-wide">
              Thông tin tài khoản
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">
                  Tên đăng nhập {!isEdit && <span className="text-red-400">*</span>}
                </label>
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required={!isEdit}
                  disabled={isEdit}
                  placeholder="nguyenvana"
                  className="glass-input disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">
                  Email {!isEdit && <span className="text-red-400">*</span>}
                </label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required={!isEdit}
                  disabled={isEdit}
                  placeholder="gv@edu.vn"
                  className="glass-input disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Password */}
            {!isEdit ? (
              <div className="flex flex-col gap-1 mt-4">
                <label className="text-sm font-medium glass-text">
                  Mật khẩu <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange}
                    required
                    placeholder="Tối thiểu 6 ký tự"
                    className="glass-input w-full pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1 mt-4">
                <label className="text-sm font-medium glass-text">
                  Mật khẩu mới{" "}
                  <span className="text-gray-400 font-normal">(để trống nếu không đổi)</span>
                </label>
                <div className="relative">
                  <input
                    name="newPassword"
                    type={showPassword ? "text" : "password"}
                    value={form.newPassword}
                    onChange={handleChange}
                    placeholder="Nhập mật khẩu mới..."
                    className="glass-input w-full pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Personal info */}
          <div>
            <h3 className="text-sm font-semibold glass-text mb-3 uppercase tracking-wide">
              Thông tin cá nhân
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">
                  Họ và tên <span className="text-red-400">*</span>
                </label>
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  placeholder="Nguyễn Văn A"
                  className="glass-input"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">
                  Số điện thoại
                </label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="0901234567"
                  className="glass-input"
                />
              </div>
            </div>
          </div>

          {/* Teacher-specific info */}
          <div>
            <h3 className="text-sm font-semibold glass-text mb-3 uppercase tracking-wide">
              Thông tin giảng viên
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">Khoa / Bộ môn</label>
                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Khoa Công nghệ thông tin"
                  className="glass-input"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium glass-text">Chuyên ngành</label>
                <input
                  name="specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  placeholder="Trí tuệ nhân tạo"
                  className="glass-input"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1 mt-4">
              <label className="text-sm font-medium glass-text">Giới thiệu</label>
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                rows={3}
                placeholder="Giới thiệu ngắn về giảng viên..."
                className="glass-input resize-none"
              />
            </div>
          </div>

          {/* Status toggle (edit only) */}
          {isEdit && (
            <div className="flex items-center justify-between glass-panel px-4 py-3 rounded-xl">
              <div>
                <p className="font-medium glass-text text-sm">Trạng thái tài khoản</p>
                <p className="glass-text-muted text-xs mt-0.5">
                  Tài khoản vô hiệu hóa sẽ không thể đăng nhập
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500" />
              </label>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-2 border-t border-purple-100/30">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="glass-button-secondary px-6"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="glass-button-primary px-6"
            >
              {loading
                ? isEdit
                  ? "Đang lưu..."
                  : "Đang tạo..."
                : isEdit
                ? "Lưu thay đổi"
                : "Tạo giảng viên"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
