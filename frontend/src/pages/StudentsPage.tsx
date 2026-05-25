import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  AcademicCapIcon,
} from "@heroicons/react/24/outline";
import { studentAPI } from "../services/api";
import toast from "react-hot-toast";
import CreateStudentModal from "../components/CreateStudentModal";

interface Student {
  id: number;
  studentCode: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    phone?: string;
    avatar?: string;
  };
  class?: {
    name: string;
  };
}

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const response = await studentAPI.getAll();
      setStudents(response.data.students || []);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách sinh viên",
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(
    (student) =>
      student.user?.fullName
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      student.studentCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()),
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
          <p className="glass-text">Đang tải danh sách sinh viên...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <CreateStudentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={loadStudents}
      />
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold glass-heading">
            Quản Lý Sinh Viên
          </h1>
          <p className="glass-text-muted mt-1">
            Danh sách và thông tin sinh viên
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="glass-button-primary flex items-center gap-2"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Thêm Sinh Viên</span>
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
            placeholder="Tìm kiếm theo tên, MSSV, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="glass-input w-full pl-12 focus-ring"
          />
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card p-6 hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="glass-text-muted text-sm">Tổng sinh viên</p>
              <p className="text-3xl font-bold glass-heading mt-1">
                {students.length}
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
              <p className="glass-text-muted text-sm">Kết quả tìm kiếm</p>
              <p className="text-3xl font-bold glass-heading mt-1">
                {filteredStudents.length}
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center">
              <MagnifyingGlassIcon className="w-7 h-7 text-purple-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Students Grid */}
      {filteredStudents.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-purple-100/60 flex items-center justify-center mx-auto mb-4">
            <AcademicCapIcon className="w-10 h-10 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold glass-heading mb-2">
            Không có sinh viên
          </h3>
          <p className="glass-text-muted">
            Chưa có sinh viên nào trong hệ thống
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.map((student) => (
            <div
              key={student.id}
              onClick={() => navigate(`/students/${student.studentCode}`)}
              className="glass-card p-6 hover:scale-105 transition-all cursor-pointer group"
            >
              {/* Student Avatar and Info */}
              <div className="flex items-start gap-4 mb-4">
                <div className="relative">
                  {student.user?.avatar ? (
                    <img
                      src={student.user.avatar}
                      alt={student.user.fullName}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-purple-200/50"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center text-xl font-bold text-white border-2 border-purple-200/50">
                      {getInitials(student.user?.fullName)}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                    <AcademicCapIcon className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-indigo-900 text-lg mb-1 group-hover:text-purple-600 transition-colors">
                    {student.user?.fullName || "Chưa có tên"}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100/70 text-purple-700 text-xs font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                    {student.studentCode}
                  </span>
                </div>
              </div>

              {/* Class Badge */}
              {student.class?.name && (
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
                        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                      />
                    </svg>
                    {student.class.name}
                  </span>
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
                  <span className="truncate">{student.user?.email || "-"}</span>
                </div>
                {student.user?.phone && (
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
                    <span>{student.user.phone}</span>
                  </div>
                )}
              </div>

              {/* View Details Button */}
              <div className="mt-4">
                <button className="w-full glass-button-secondary text-sm py-2.5 group-hover:bg-white/20">
                  <span className="flex items-center justify-center gap-2">
                    Xem chi tiết
                    <svg
                      className="w-4 h-4 group-hover:translate-x-1 transition-transform"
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
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
