import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../stores/authStore";
import { Button } from "@heroui/react";
import { CameraIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import FaceCaptureModal from "../components/FaceCaptureModal";
import { aiAPI } from "../services/api";

export default function RegisterFacePage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [showCaptureModal, setShowCaptureModal] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const hasFaceCheckedRef = useRef(false);

  // Nếu đã có ảnh khuôn mặt rồi → không cho vào trang này
  useEffect(() => {
    if (!user?.username || hasFaceCheckedRef.current) return;
    hasFaceCheckedRef.current = true;
    aiAPI.hasFace(user.username).then((has) => {
      if (has === true) {
        // Chắc chắn đã có ảnh → redirect profile
        navigate("/profile");
      } else {
        // has === false hoặc null (không kiểm tra được) → cho vào trang đăng ký
        setIsChecking(false);
      }
    });
  }, [user?.username]);

  const handleCapture = async (images: File[]) => {
    if (images.length < 3) {
      toast.error("Vui lòng chụp ít nhất 3 ảnh khuôn mặt");
      return;
    }

    setIsRegistering(true);

    try {
      if (!user?.id) {
        throw new Error("Không tìm thấy thông tin người dùng");
      }

      const identifier = user.username;
      await aiAPI.registerFace(
        identifier,
        user.fullName || user.username || "User",
        images,
      );

      toast.success("Đăng ký khuôn mặt thành công!");
      setIsRegistered(true);
      setShowCaptureModal(false);

      // Redirect to profile page after 2 seconds
      setTimeout(() => {
        navigate("/profile");
      }, 2000);
    } catch (error: any) {
      toast.error(error.message || "Không thể đăng ký khuôn mặt");
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {isChecking ? (
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="text-center text-gray-500">Đang kiểm tra...</div>
        </div>
      ) : (
        <>
          {/* Hero section */}
          <div className="relative">
            <div className="relative z-10">
              <h1 className="text-4xl md:text-5xl font-bold text-indigo-900 mb-3">
                Đăng ký khuôn mặt
              </h1>
              <p className="text-gray-600 text-lg">
                Đăng ký khuôn mặt để sử dụng tính năng xác thực sinh học
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="max-w-2xl mx-auto w-full">
            <div className="glass-card p-8">
              {!isRegistered ? (
                <div className="space-y-6">
                  {/* Info */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">
                      Hướng dẫn đăng ký
                    </h3>
                    <ul className="text-sm text-blue-800 space-y-2 list-disc list-inside">
                      <li>Bạn cần chụp 3 ảnh khuôn mặt</li>
                      <li>Đảm bảo khuôn mặt được chiếu sáng tốt</li>
                      <li>Nhìn thẳng vào camera</li>
                      <li>Tránh đeo kính, khẩu trang khi chụp</li>
                      <li>
                        Chụp ở nhiều góc độ khác nhau để tăng độ chính xác
                      </li>
                    </ul>
                  </div>

                  {/* User Info */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      Thông tin đăng ký
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Họ tên:</span>
                        <span className="font-medium">{user?.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Email:</span>
                        <span className="font-medium">{user?.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Vai trò:</span>
                        <span className="font-medium">
                          {user?.role === "admin"
                            ? "Quản trị viên"
                            : user?.role === "teacher"
                              ? "Giảng viên"
                              : "Sinh viên"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <Button
                    onPress={() => setShowCaptureModal(true)}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-6 text-lg"
                    isDisabled={isRegistering}
                  >
                    <CameraIcon className="w-6 h-6 mr-2" />
                    Bắt đầu chụp ảnh khuôn mặt
                  </Button>

                  <Button
                    variant="outline"
                    onPress={() => navigate("/profile")}
                    className="w-full"
                  >
                    Quay lại trang cá nhân
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircleIcon className="w-20 h-20 mx-auto mb-4 text-green-500" />
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Đăng ký thành công!
                  </h2>
                  <p className="text-gray-600 mb-4">
                    Khuôn mặt của bạn đã được đăng ký vào hệ thống
                  </p>
                  <p className="text-sm text-gray-500">
                    Đang chuyển về trang cá nhân...
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Face Capture Modal */}
          <FaceCaptureModal
            isOpen={showCaptureModal}
            onClose={() => setShowCaptureModal(false)}
            onCapture={handleCapture}
            minImages={3}
            maxImages={3}
          />
        </>
      )}
    </div>
  );
}
