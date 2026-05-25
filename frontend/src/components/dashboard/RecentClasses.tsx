import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Chip } from "@heroui/react";
import {
  AcademicCapIcon,
  UserGroupIcon,
  CalendarDaysIcon,
  ClockIcon,
  BookOpenIcon,
} from "@heroicons/react/24/outline";
import { classAPI, attendanceAPI } from "../../services/api";
import EmptyState from "./EmptyState";

interface ClassItem {
  id: number;
  classCode: string;
  className: string;
  subject: string;
  schedule?: string;
  semester?: string;
  updatedAt?: string;
  studentCount: number;
  sessionCount: number;
}

interface RecentClassesProps {
  canCreate?: boolean;
}

export default function RecentClasses({ canCreate = false }: RecentClassesProps) {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadRecentClasses();
  }, []);

  const loadRecentClasses = async () => {
    try {
      const res = await classAPI.getAll({ limit: 5, page: 1 });
      const rawClasses = res.data.classes || [];

      // Fetch session counts for each class in parallel
      const enriched: ClassItem[] = await Promise.all(
        rawClasses.map(async (cls: any) => {
          let sessionCount = 0;
          try {
            const sessRes = await attendanceAPI.getClassSessions(cls.id.toString());
            sessionCount = (sessRes.data.sessions || []).length;
          } catch {
            // ignore — sessions may not exist yet
          }
          return {
            id: cls.id,
            classCode: cls.classCode,
            className: cls.className,
            subject: cls.subject,
            schedule: cls.schedule,
            semester: cls.semester,
            updatedAt: cls.updatedAt,
            studentCount: cls.students?.length ?? cls.studentCount ?? 0,
            sessionCount,
          };
        }),
      );

      setClasses(enriched);
    } catch (error) {
      console.error("Error loading recent classes:", error);
    } finally {
      setLoading(false);
    }
  };

  const timeAgo = (dateStr?: string) => {
    if (!dateStr) return "";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Vừa xong";
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} ngày trước`;
    return new Date(dateStr).toLocaleDateString("vi-VN");
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl animate-pulse">
            <div className="w-10 h-10 rounded-xl bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-2/3" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (classes.length === 0) {
    return (
      <EmptyState
        icon={<BookOpenIcon className="w-8 h-8 text-gray-300" />}
        title="Chưa có lớp học"
        description="Tạo lớp học đầu tiên để bắt đầu quản lý sinh viên"
        actionLabel={canCreate ? "Tạo lớp học" : undefined}
        onAction={canCreate ? () => navigate("/classes/create") : undefined}
      />
    );
  }

  return (
    <div className="space-y-1">
      {classes.map((cls) => (
        <div
          key={cls.id}
          onClick={() => navigate(`/classes/${cls.classCode}`)}
          className="flex items-center gap-3 p-3 rounded-xl cursor-pointer hover:bg-purple-50/50 transition-colors group"
        >
          {/* Icon */}
          <div className="w-10 h-10 rounded-xl bg-linear-to-br from-purple-100 to-indigo-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <AcademicCapIcon className="w-5 h-5 text-purple-500" />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-gray-800 truncate text-sm">
                {cls.className}
              </p>
              <Chip size="sm" variant="soft" color="accent" className="shrink-0">
                {cls.classCode}
              </Chip>
            </div>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <UserGroupIcon className="w-3.5 h-3.5" />
                {cls.studentCount} SV
              </span>
              <span className="flex items-center gap-1">
                <CalendarDaysIcon className="w-3.5 h-3.5" />
                {cls.sessionCount} buổi
              </span>
              {cls.updatedAt && (
                <span className="flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5" />
                  {timeAgo(cls.updatedAt)}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
