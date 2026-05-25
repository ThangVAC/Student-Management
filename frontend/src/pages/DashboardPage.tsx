import { useEffect, useRef, useState } from "react";
import { classAPI, studentAPI } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import {
  AcademicCapIcon,
  UserGroupIcon,
  ClipboardDocumentCheckIcon,
  BookOpenIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";
import RecentClasses from "../components/dashboard/RecentClasses";
import RecentActivities from "../components/dashboard/RecentActivities";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const canCreate = user?.role === "admin";
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalStudents: 0,
    totalSessions: 0,
  });
  const [loading, setLoading] = useState(true);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [classesRes, studentsRes] = await Promise.all([
        classAPI.getAll(),
        studentAPI.getAll(),
      ]);

      setStats({
        totalClasses: classesRes.data.pagination?.total || 0,
        totalStudents: studentsRes.data.pagination?.total || 0,
        totalSessions: 0, // Would need separate API call
      });
    } catch {
      // silently fail for dashboard stats
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      name: "Tổng số lớp học",
      value: stats.totalClasses,
      icon: AcademicCapIcon,
      color: "from-purple-400 to-indigo-500",
      iconColor: "text-purple-500",
    },
    {
      name: "Tổng số sinh viên",
      value: stats.totalStudents,
      icon: UserGroupIcon,
      color: "from-purple-400 to-blue-500",
      iconColor: "text-purple-500",
    },
    {
      name: "Buổi điểm danh",
      value: stats.totalSessions,
      icon: ClipboardDocumentCheckIcon,
      color: "from-green-400 to-emerald-500",
      iconColor: "text-green-500",
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col gap-8">
        {/* Loading skeleton */}
        <div className="h-16 glass-card animate-pulse" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 glass-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Hero section */}
      <div className="relative">
        <div className="relative z-10">
          <h1 className="text-4xl md:text-5xl font-bold text-indigo-900 mb-3 text-balance">
            Dashboard
          </h1>
          <p className="text-gray-600 text-lg">
            Chào mừng đến với hệ thống quản lý lớp học thông minh
          </p>
        </div>
      </div>

      {/* Stats strip with badges */}
      <div className="flex gap-4 flex-wrap justify-center md:justify-start">
        <div className="stat-badge">
          <svg
            className="w-4 h-4 text-purple-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm text-indigo-800 font-medium">Real-time</span>
        </div>
        <div className="stat-badge">
          <span className="text-sm text-indigo-800 font-mono font-medium">
            v2.0
          </span>
        </div>
      </div>

      {/* Stats cards grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="glass-card group cursor-pointer">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-2">
                    {stat.name}
                  </p>
                  <p className="text-4xl font-bold text-indigo-900 font-mono">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`w-16 h-16 rounded-2xl glass-panel flex items-center justify-center group-hover:scale-110 transition-transform bg-gradient-to-br ${stat.color} bg-opacity-10`}
                >
                  <Icon className={`w-8 h-8 ${stat.iconColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Feature cards grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent classes card */}
        <div className="glass-card">
          <div className="flex items-center gap-3 mb-6 pb-4 glass-divider border-b">
            <div className="w-10 h-10 rounded-xl glass-panel flex items-center justify-center">
              <BookOpenIcon className="w-5 h-5 text-purple-400" />
            </div>
            <h2 className="text-xl font-bold text-indigo-900">
              Lớp học gần đây
            </h2>
          </div>
          <RecentClasses canCreate={canCreate} />
        </div>

        {/* Recent activities card */}
        <div className="glass-card">
          <div className="flex items-center gap-3 mb-6 pb-4 glass-divider border-b">
            <div className="w-10 h-10 rounded-xl glass-panel flex items-center justify-center">
              <BoltIcon className="w-5 h-5 text-blue-500" />
            </div>
            <h2 className="text-xl font-bold text-indigo-900">
              Hoạt động gần đây
            </h2>
          </div>
          <RecentActivities />
        </div>
      </div>

      {/* CTA Section */}
      <div className="glass-card rounded-3xl p-8 text-center bg-gradient-to-br from-purple-100/40 to-blue-100/40">
        <h3 className="text-2xl font-bold text-indigo-900 mb-3">
          Khám phá tính năng mới
        </h3>
        <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
          Hệ thống điểm danh tự động với nhận diện khuôn mặt, theo dõi thời gian
          thực và báo cáo chi tiết
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <button className="glass-button-primary">
            <span>Bắt đầu ngay</span>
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
          </button>
          <button className="glass-button-secondary">
            <span>Tìm hiểu thêm</span>
          </button>
        </div>
      </div>
    </div>
  );
}
