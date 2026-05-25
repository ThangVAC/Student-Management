import { useEffect, useRef, useState } from "react";
import { Chip } from "@heroui/react";
import {
  ClipboardDocumentCheckIcon,
  UserGroupIcon,
  AcademicCapIcon,
  BoltIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { classAPI, attendanceAPI } from "../../services/api";
import EmptyState from "./EmptyState";

interface Activity {
  id: string;
  type: "attendance" | "class_created" | "class_updated";
  title: string;
  description: string;
  time: string;
  rawDate: Date;
}

export default function RecentActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      const classesRes = await classAPI.getAll({ limit: 20, page: 1 });
      const classes = classesRes.data.classes || [];
      const collected: Activity[] = [];

      // Collect class creation/update activities
      for (const cls of classes) {
        if (cls.createdAt) {
          collected.push({
            id: `class-create-${cls.id}`,
            type: "class_created",
            title: "Tạo lớp học mới",
            description: `${cls.className} (${cls.classCode})`,
            time: cls.createdAt,
            rawDate: new Date(cls.createdAt),
          });
        }
        if (cls.updatedAt && cls.updatedAt !== cls.createdAt) {
          collected.push({
            id: `class-update-${cls.id}`,
            type: "class_updated",
            title: "Cập nhật lớp học",
            description: `${cls.className} (${cls.classCode})`,
            time: cls.updatedAt,
            rawDate: new Date(cls.updatedAt),
          });
        }
      }

      // Collect attendance session activities (from first 5 classes)
      const classesToCheck = classes.slice(0, 5);
      await Promise.all(
        classesToCheck.map(async (cls: any) => {
          try {
            const sessRes = await attendanceAPI.getClassSessions(cls.id.toString());
            const sessions = sessRes.data.sessions || [];
            for (const session of sessions.slice(0, 5)) {
              collected.push({
                id: `attendance-${session.id}`,
                type: "attendance",
                title: `Điểm danh ${cls.className}`,
                description: `${session.presentCount ?? 0} có mặt / ${session.absentCount ?? 0} vắng`,
                time: session.createdAt || session.sessionDate,
                rawDate: new Date(session.createdAt || session.sessionDate),
              });
            }
          } catch {
            // ignore
          }
        }),
      );

      // Sort by date desc, take 10 most recent
      collected.sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());
      setActivities(collected.slice(0, 10));
    } catch (error) {
      console.error("Error loading activities:", error);
    } finally {
      setLoading(false);
    }
  };

  const timeAgo = (dateStr: string) => {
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

  const iconMap: Record<Activity["type"], { icon: typeof BoltIcon; color: string; bg: string }> = {
    attendance: {
      icon: ClipboardDocumentCheckIcon,
      color: "text-green-500",
      bg: "from-green-100 to-emerald-100",
    },
    class_created: {
      icon: AcademicCapIcon,
      color: "text-purple-500",
      bg: "from-purple-100 to-indigo-100",
    },
    class_updated: {
      icon: UserGroupIcon,
      color: "text-blue-500",
      bg: "from-blue-100 to-cyan-100",
    },
  };

  const chipColorMap: Record<Activity["type"], "success" | "accent" | "default"> = {
    attendance: "success",
    class_created: "accent",
    class_updated: "default",
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-start gap-3 p-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <EmptyState
        icon={<BoltIcon className="w-8 h-8 text-gray-300" />}
        title="Chưa có hoạt động"
        description="Các hoạt động như điểm danh, cập nhật lớp sẽ hiển thị tại đây"
      />
    );
  }

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-[18px] top-4 bottom-4 w-px bg-gradient-to-b from-purple-200 via-gray-200 to-transparent" />

      <div className="space-y-0.5">
        {activities.map((activity) => {
          const { icon: Icon, color, bg } = iconMap[activity.type];
          return (
            <div
              key={activity.id}
              className="relative flex items-start gap-3 p-3 rounded-xl hover:bg-purple-50/50 transition-colors cursor-pointer group"
            >
              {/* Timeline dot */}
              <div className={`relative z-10 w-8 h-8 rounded-lg bg-gradient-to-br ${bg} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-gray-800">
                    {activity.title}
                  </p>
                  <Chip size="sm" variant="soft" color={chipColorMap[activity.type]}>
                    {activity.type === "attendance"
                      ? "Điểm danh"
                      : activity.type === "class_created"
                        ? "Mới"
                        : "Cập nhật"}
                  </Chip>
                </div>
                <p className="text-xs text-gray-500 truncate mt-0.5">
                  {activity.description}
                </p>
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                  <ClockIcon className="w-3 h-3" />
                  {timeAgo(activity.time)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
