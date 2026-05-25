import { useEffect, useRef, useState } from "react";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  AcademicCapIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { teacherAPI } from "../services/api";
import toast from "react-hot-toast";
import TeacherModal from "../components/TeacherModal";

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
    createdAt: string;
  };
}

export default function UsersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    try {
      const response = await teacherAPI.getAll();
      setTeachers(response.data.teachers || []);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách giảng viên",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingTeacher(null);
    setModalOpen(true);
  };

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setModalOpen(true);
  };

  const handleDelete = async (teacher: Teacher) => {
    if (!confirm(`Bạn có chắc muốn xóa giảng viên "${teacher.user.fullName}" (${teacher.teacherCode})?\nHành động này không thể hoàn tác.`))
      return;
    try {
      await teacherAPI.delete(String(teacher.id));
      toast.success("Xóa giảng viên thành công");
      loadTeachers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi xóa giảng viên");
    }
  };

  const filteredTeachers = teachers.filter(
    (t) =>
      t.user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.teacherCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.department || "").toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const getInitials = (name: string) => {
    return (
      name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "N/A"
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="glass-card p-8 text-center">
          <svg
            className="animate-spin h-12 w-12 text-purple-500 mx-auto mb-4"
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
          <p className="glass-text">Đang tải danh sách giảng viên...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <TeacherModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadTeachers}
        teacher={editingTeacher}
      />

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold glass-heading">
            Quản Lý Giảng Viên
          </h1>
          <p className="glass-text-muted mt-1">
            Danh sách và thông tin giảng viên
          </p>
        </div>
        <button
          onClick={handleCreate}
          className="glass-button-primary flex items-center gap-2"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Thêm Giảng Viên</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="glass-card p-4">
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Tìm kiếm theo tên, email, mã GV, bộ môn..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="glass-input w-full pl-12 focus-ring"
          />
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-6 hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="glass-text-muted text-sm">Tổng giảng viên</p>
              <p className="text-3xl font-bold glass-heading mt-1">
                {teachers.length}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center">
              <UserGroupIcon className="w-7 h-7 text-green-600" />
            </div>
          </div>
        </div>

        <div className="glass-card p-6 hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="glass-text-muted text-sm">Đang hoạt động</p>
              <p className="text-3xl font-bold glass-heading mt-1">
                {teachers.filter((t) => t.user.isActive).length}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
              <svg
                className="w-7 h-7 text-blue-600"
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
            </div>
          </div>
        </div>

        <div className="glass-card p-6 hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="glass-text-muted text-sm">Kết quả tìm kiếm</p>
              <p className="text-3xl font-bold glass-heading mt-1">
                {filteredTeachers.length}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center">
              <MagnifyingGlassIcon className="w-7 h-7 text-purple-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Teachers Grid */}
      {filteredTeachers.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-purple-100/60 flex items-center justify-center mx-auto mb-4">
            <AcademicCapIcon className="w-10 h-10 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold glass-heading mb-2">
            {searchTerm
              ? "Không tìm thấy giảng viên"
              : "Chưa có giảng viên"}
          </h3>
          <p className="glass-text-muted">
            {searchTerm
              ? "Thử tìm kiếm với từ khóa khác"
              : 'Nhấn "Thêm Giảng Viên" để thêm mới'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((teacher) => (
            <div
              key={teacher.id}
              className="glass-card p-6 hover:scale-105 transition-all group"
            >
              {/* Teacher Avatar and Info */}
              <div className="flex items-start gap-4 mb-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-400 flex items-center justify-center text-xl font-bold text-white border-2 border-blue-200/50">
                    {getInitials(teacher.user.fullName)}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                    <AcademicCapIcon className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-indigo-900 text-lg mb-1 group-hover:text-purple-600 transition-colors truncate">
                    {teacher.user.fullName}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100/70 text-blue-700 text-xs font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    {teacher.teacherCode}
                  </span>
                </div>
                {/* Status badge */}
                {teacher.user.isActive ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-green-100/60 text-green-600 text-xs font-medium flex-shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100/60 text-red-500 text-xs font-medium flex-shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Inactive
                  </span>
                )}
              </div>

              {/* Department Badge */}
              {teacher.department && (
                <div className="mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-100/70 text-indigo-700 text-sm font-medium">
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
                        d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21"
                      />
                    </svg>
                    {teacher.department}
                  </span>
                </div>
              )}

              {/* Specialization */}
              {teacher.specialization && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 glass-text text-sm">
                    <AcademicCapIcon className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                    <span className="truncate">{teacher.specialization}</span>
                  </div>
                </div>
              )}

              {/* Contact Info */}
              <div className="space-y-2 pb-4 border-b border-purple-100/50">
                <div className="flex items-center gap-2 glass-text text-sm">
                  <svg
                    className="w-4 h-4 text-purple-500 flex-shrink-0"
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
                  <span className="truncate">{teacher.user.email}</span>
                </div>
                {teacher.user.phone && (
                  <div className="flex items-center gap-2 glass-text text-sm">
                    <svg
                      className="w-4 h-4 text-indigo-400 flex-shrink-0"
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
                    <span>{teacher.user.phone}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleEdit(teacher)}
                  className="flex-1 glass-button-secondary text-sm py-2.5 group-hover:bg-white/20"
                >
                  <span className="flex items-center justify-center gap-2">
                    <PencilIcon className="w-4 h-4" />
                    Chỉnh sửa
                  </span>
                </button>
                <button
                  onClick={() => handleDelete(teacher)}
                  className="glass-panel px-4 py-2.5 rounded-full hover:bg-red-100/40 transition-colors border border-red-400/40 text-red-500"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
