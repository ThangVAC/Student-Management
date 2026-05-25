import { Link, useLocation } from "react-router-dom";
import {
  HomeIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ClipboardDocumentCheckIcon,
  ChartBarIcon,
  UsersIcon,
  PlusCircleIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "../stores/authStore";
import { getRoutesForRole } from "../config/routes";

const iconMap = {
  HomeIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ClipboardDocumentCheckIcon,
  ChartBarIcon,
  UsersIcon,
  PlusCircleIcon,
};

export default function Sidebar() {
  const location = useLocation();
  const { user } = useAuthStore();

  // Lấy navigation theo role
  const navigationConfig = getRoutesForRole(user?.role || "student");
  const navigation = navigationConfig.map((item) => ({
    ...item,
    icon: iconMap[item.icon as keyof typeof iconMap],
  }));

  return (
    <div className="hidden md:flex md:w-64 md:flex-col">
      <div className="flex flex-col flex-grow pt-5 glass-sidebar overflow-y-auto">
        <div className="flex items-center flex-shrink-0 px-4 mb-8">
          <div className="flex items-center gap-3">
            {/* Logo icon */}
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg">
              <svg
                className="w-6 h-6 text-white"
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
            </div>
            <h1 className="text-xl font-bold text-indigo-900">Trang Chủ</h1>
          </div>
        </div>
        <div className="mt-2 flex-1 flex flex-col px-3">
          <nav className="flex-1 space-y-2">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg"
                      : "text-indigo-700 hover:bg-indigo-100 hover:text-indigo-900"
                  }`}
                >
                  <item.icon
                    className={`mr-3 h-5 w-5 transition-transform group-hover:scale-110 ${
                      isActive ? "text-white" : "text-indigo-500"
                    }`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Bottom decoration - removed System Online */}
        </div>
      </div>
    </div>
  );
}
