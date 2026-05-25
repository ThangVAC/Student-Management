import { useAuthStore } from "../stores/authStore";
import { ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import { Button, Avatar } from "@heroui/react";
import { useNavigate } from "react-router-dom";

export default function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    window.location.href = "/login";
  };

  return (
    <header className="glass-nav sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-4">
            <div>
              <h2 className="text-xl font-semibold text-indigo-900">
                Xin chào {user?.fullName}
              </h2>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {/* User info - clickable to go to profile */}
            <button
              onClick={() => navigate("/profile")}
              className="flex items-center gap-3 glass-panel px-4 py-2 rounded-full hover:shadow-lg transition-all cursor-pointer"
            >
              <Avatar size="sm">
                <Avatar.Fallback className="bg-gradient-to-br from-purple-500 to-indigo-500 text-white font-semibold">
                  {user?.fullName
                    ?.split(" ")
                    .slice(-1)[0]?.[0]
                    ?.toUpperCase() || "U"}
                </Avatar.Fallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium text-indigo-800">
                {user?.fullName}
              </span>
            </button>

            {/* Logout button */}
            <Button
              variant="ghost"
              onPress={handleLogout}
              className="glass-button-secondary flex items-center gap-2 hover:scale-105 transition-transform"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
