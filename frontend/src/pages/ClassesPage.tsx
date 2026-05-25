import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { classAPI } from "../services/api";
import toast from "react-hot-toast";
import PageHeader from "../components/common/PageHeader";
import SearchInput from "../components/common/SearchInput";
import { useAuthStore } from "../stores/authStore";

interface Class {
  id: number;
  className: string;
  classCode: string;
  semester: string;
  academicYear?: string;
  subject?: string;
  room?: string;
  maxStudents?: number;
  teacher?: {
    user?: {
      fullName: string;
    };
  };
  studentCount?: number;
}

export default function ClassesPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const response = await classAPI.getAll();
      setClasses(response.data.classes || []);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách lớp học",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (classId: number, className: string) => {
    if (
      !confirm(
        `Bạn có chắc muốn xóa lớp "${className}"? Hành động này không thể hoàn tác.`,
      )
    ) {
      return;
    }

    try {
      await classAPI.delete(String(classId));
      toast.success("Xóa lớp học thành công");
      loadClasses();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể xóa lớp học");
    }
  };

  const filteredClasses = classes.filter(
    (cls) =>
      cls.className?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.classCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.subject?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-20 glass-card animate-pulse" />
        <div className="h-12 glass-card animate-pulse" />
        <div className="glass-card h-96 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý lớp học"
        subtitle="Danh sách tất cả các lớp học trong hệ thống"
        action={
          user?.role === "admin"
            ? {
                label: "Tạo lớp mới",
                icon: <PlusIcon className="h-5 w-5" />,
                onPress: () => navigate("/classes/create"),
              }
            : undefined
        }
      />

      <SearchInput
        placeholder="Tìm kiếm lớp học theo tên, mã lớp hoặc môn học..."
        value={searchTerm}
        onValueChange={setSearchTerm}
        className="max-w-xl"
      />

      {/* Classes grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl glass-panel flex items-center justify-center">
              <svg
                className="w-10 h-10 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold glass-heading mb-2">
              Không có lớp học nào
            </h3>
            <p className="glass-text-muted">
              {searchTerm
                ? "Không tìm thấy lớp học phù hợp"
                : "Chưa có lớp học nào được tạo"}
            </p>
          </div>
        ) : (
          filteredClasses.map((item) => (
            <div
              key={item.id}
              className="glass-card group cursor-pointer hover:scale-105 transition-transform"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4 pb-4 glass-divider border-b">
                <div className="flex-1">
                  <div className="glass-chip inline-flex mb-2">
                    {item.classCode}
                  </div>
                  <h3 className="text-lg font-bold glass-heading line-clamp-1">
                    {item.className}
                  </h3>
                </div>
              </div>

              {/* Info */}
              <div className="space-y-3 mb-4">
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
                      d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                    />
                  </svg>
                  <span>{item.subject || "Chưa có môn học"}</span>
                </div>

                <div className="flex items-center gap-2 glass-text text-sm">
                  <svg
                    className="w-4 h-4 text-purple-400 flex-shrink-0"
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
                  <span>
                    {item.teacher?.user?.fullName || "Chưa phân công"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="glass-chip text-xs">{item.semester}</div>
                  {item.academicYear && (
                    <span className="glass-text-muted text-xs">
                      {item.academicYear}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 glass-text text-sm">
                  <svg
                    className="w-4 h-4 text-lime-400 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                    />
                  </svg>
                  <span className="font-mono">
                    {item.studentCount || 0}
                    {item.maxStudents && (
                      <span className="text-gray-400">
                        {" "}
                        / {item.maxStudents}
                      </span>
                    )}
                  </span>
                </div>

                {item.room && (
                  <div className="flex items-center gap-2 glass-text text-sm">
                    <svg
                      className="w-4 h-4 text-orange-400 flex-shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z"
                      />
                    </svg>
                    <span>Phòng {item.room}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-4 glass-divider border-t">
                <button
                  onClick={() => navigate(`/classes/${item.classCode}`)}
                  className="flex-1 glass-button-secondary py-2 text-sm"
                >
                  <EyeIcon className="h-4 w-4" />
                  <span>Xem</span>
                </button>
                {user?.role === "admin" && (
                  <>
                    <button
                      onClick={() => navigate(`/classes/${item.id}/edit`)}
                      className="glass-panel hover:bg-purple-100/40 p-2 rounded-lg transition-colors"
                      title="Chỉnh sửa"
                    >
                      <PencilIcon className="h-4 w-4 text-indigo-900" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id, item.className)}
                      className="glass-panel hover:bg-red-500/20 p-2 rounded-lg transition-colors"
                      title="Xóa"
                    >
                      <TrashIcon className="h-4 w-4 text-red-400" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
