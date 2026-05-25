import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  PencilIcon,
  CameraIcon,
  TrashIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { studentAPI } from "../services/api";
import toast from "react-hot-toast";
import FaceCaptureModal from "../components/FaceCaptureModal";
import EditStudentModal from "../components/EditStudentModal";
import { useAuthStore } from "../stores/authStore";

interface StudentDetail {
  id: number;
  studentCode: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  enrollmentYear?: number;
  major?: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    isActive: boolean;
  };
  enrolledClasses?: { id: number; name: string; classCode: string }[];
}

interface FaceImage {
  id: number;
  imagePath: string;
  qualityScore: number;
  isVerified: boolean;
  uploadedAt: string;
}

type TabType = "overview" | "attendance" | "face";

export default function StudentDetailPage() {
  const { studentCode } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [faceImages, setFaceImages] = useState<FaceImage[]>([]);
  const [loadingFaces, setLoadingFaces] = useState(false);
  const [showFaceCapture, setShowFaceCapture] = useState(false);
  const [uploadingFaces, setUploadingFaces] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [showEditModal, setShowEditModal] = useState(false);
  const currentUser = useAuthStore((s) => s.user);
  const isAdmin = currentUser?.role === "admin";

  const loadFaceImages = async (studentId?: number) => {
    const id = studentId ?? student?.id;
    if (!id) return;

    setLoadingFaces(true);
    try {
      const facesResponse = await studentAPI.getFaces(id.toString());
      setFaceImages(facesResponse.data.faces || []);
    } catch (error: any) {
    } finally {
      setLoadingFaces(false);
    }
  };

  const handleFaceCapture = async (images: File[]) => {
    if (!student) return;

    setUploadingFaces(true);
    try {
      const formData = new FormData();
      images.forEach((image) => {
        formData.append("faces", image);
      });

      await studentAPI.uploadFaces(student.id.toString(), formData);
      toast.success(`Upload thành công ${images.length} ảnh khuôn mặt!`);

      await loadFaceImages();
      setShowFaceCapture(false);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Lỗi khi upload ảnh khuôn mặt",
      );
    } finally {
      setUploadingFaces(false);
    }
  };

  const handleDeleteFace = async (faceId: number) => {
    if (!confirm("Bạn có chắc muốn xóa ảnh này?")) return;

    try {
      await studentAPI.deleteFace(student!.id.toString(), faceId.toString());
      toast.success("Đã xóa ảnh khuôn mặt");
      await loadFaceImages();
    } catch (error: any) {
      toast.error("Lỗi khi xóa ảnh");
    }
  };

  const getInitials = (name: string) => {
    return (
      name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "N/A"
    );
  };

  useEffect(() => {
    if (!studentCode) return;
    let cancelled = false;

    const run = async () => {
      try {
        const response = await studentAPI.getByCode(studentCode);
        if (cancelled) return;
        const studentData = response.data.student;
        setStudent(studentData);
        await loadFaceImages(studentData.id);
      } catch (error: any) {
        if (cancelled) return;
        if (error.response?.status !== 401) {
          toast.error(
            error.response?.data?.message || "Không thể tải thông tin sinh viên",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentCode]);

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
          <p className="glass-text">Đang tải thông tin sinh viên...</p>
        </div>
      </div>
    );
  }

  if (!student) return null;

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/students")}
            className="glass-panel p-3 rounded-full hover:bg-purple-100/40 transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5 text-indigo-900" />
          </button>
          <div>
            <h1 className="text-3xl font-bold glass-heading">
              Hồ sơ sinh viên
            </h1>
            <p className="glass-text-muted mt-1">
              Thông tin chi tiết và điểm danh
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowEditModal(true)}
            className="glass-button-secondary flex items-center gap-2"
          >
            <PencilIcon className="w-5 h-5" />
            <span>Chỉnh sửa</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="glass-card p-8">
            {/* Avatar */}
            <div className="flex flex-col items-center mb-6">
              {student.user?.avatarUrl ? (
                <img
                  src={student.user.avatarUrl}
                  alt={student.user.fullName}
                  className="w-32 h-32 rounded-3xl object-cover border-4 border-purple-200/50 mb-4"
                />
              ) : (
                <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center backdrop-blur-md text-4xl font-bold text-white border-4 border-purple-200/50 mb-4">
                  {getInitials(student.user?.fullName)}
                </div>
              )}
              <h2 className="text-2xl font-bold glass-heading mb-2">
                {student.user?.fullName}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-purple-100/70 text-purple-600 text-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                {student.studentCode}
              </span>
            </div>

            {/* Info Sections */}
            <div className="space-y-4">
              <div className="glass-panel p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    className="w-5 h-5 text-purple-500"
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
                  <p className="glass-text-muted text-sm">Email</p>
                </div>
                <p className="glass-text font-medium">{student.user?.email || "Chưa cập nhật"}</p>
              </div>

              <div className="glass-panel p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    className="w-5 h-5 text-purple-500"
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
                  <p className="glass-text-muted text-sm">Số điện thoại</p>
                </div>
                <p className="glass-text font-medium">
                  {student.user?.phone || "Chưa cập nhật"}
                </p>
              </div>

              <div className="glass-panel p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    className="w-5 h-5 text-indigo-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"
                    />
                  </svg>
                  <p className="glass-text-muted text-sm">Chuyên ngành</p>
                </div>
                <p className="glass-text font-medium">
                  {student.major || "Chưa cập nhật"}
                </p>
              </div>

              <div className="glass-panel p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    className="w-5 h-5 text-green-600"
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
                  <p className="glass-text-muted text-sm">Lớp</p>
                </div>
                <p className="glass-text font-medium">
                  {student.enrolledClasses && student.enrolledClasses.length > 0
                    ? student.enrolledClasses.map((c) => c.name).join(", ")
                    : "Chưa có lớp"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Card with Tabs */}
        <div className="lg:col-span-2">
          <div className="glass-card p-6">
            {/* Custom Tabs */}
            <div className="flex gap-2 mb-6 glass-panel p-1.5 rounded-xl">
              <button
                onClick={() => setActiveTab("overview")}
                className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all ${
                  activeTab === "overview"
                    ? "bg-purple-500/90 text-white shadow-lg"
                    : "text-gray-500 hover:text-indigo-900 hover:bg-purple-100/30"
                }`}
              >
                Tổng quan
              </button>
              <button
                onClick={() => setActiveTab("attendance")}
                className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all ${
                  activeTab === "attendance"
                    ? "bg-purple-500/90 text-white shadow-lg"
                    : "text-gray-500 hover:text-indigo-900 hover:bg-purple-100/30"
                }`}
              >
                Lịch sử điểm danh
              </button>
              <button
                onClick={() => setActiveTab("face")}
                className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all ${
                  activeTab === "face"
                    ? "bg-purple-500/90 text-white shadow-lg"
                    : "text-gray-500 hover:text-indigo-900 hover:bg-purple-100/30"
                }`}
              >
                Khuôn mặt
              </button>
            </div>

            {/* Tab Content */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold glass-heading mb-4">
                    Thống kê điểm danh
                  </h3>

                  {/* Attendance Progress */}
                  <div className="glass-panel p-6 rounded-xl mb-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="glass-text">Tỷ lệ có mặt</span>
                      <span className="text-2xl font-bold glass-heading">
                        92%
                      </span>
                    </div>
                    <div className="w-full h-3 bg-purple-100/40 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: "92%" }}
                      ></div>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="glass-card p-6 hover:scale-105 transition-transform">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-green-100/60 flex items-center justify-center">
                          <CheckCircleIcon className="w-6 h-6 text-green-600" />
                        </div>
                      </div>
                      <p className="glass-text-muted text-sm mb-1">Có mặt</p>
                      <p className="text-3xl font-bold text-green-600">46</p>
                    </div>

                    <div className="glass-card p-6 hover:scale-105 transition-transform">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-red-100/60 flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-red-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </div>
                      </div>
                      <p className="glass-text-muted text-sm mb-1">Vắng</p>
                      <p className="text-3xl font-bold text-red-500">4</p>
                    </div>

                    <div className="glass-card p-6 hover:scale-105 transition-transform">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-purple-100/70 flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-purple-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
                            />
                          </svg>
                        </div>
                      </div>
                      <p className="glass-text-muted text-sm mb-1">Tổng buổi</p>
                      <p className="text-3xl font-bold glass-heading">50</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "attendance" && (
              <div className="glass-panel p-12 rounded-xl text-center">
                <div className="w-20 h-20 rounded-full bg-purple-100/40 backdrop-blur-md flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-10 h-10 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold glass-heading mb-2">
                  Chưa có dữ liệu
                </h3>
                <p className="glass-text-muted">
                  Lịch sử điểm danh sẽ hiển thị tại đây
                </p>
              </div>
            )}

            {activeTab === "face" && (
              <div className="space-y-4">
                {/* Upload Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold glass-heading">
                      Ảnh khuôn mặt
                    </h3>
                    <p className="glass-text-muted text-sm mt-1">
                      Cần tối thiểu 3 ảnh để sử dụng tính năng điểm danh AI
                    </p>
                  </div>
                  <button
                    onClick={() => setShowFaceCapture(true)}
                    disabled={uploadingFaces}
                    className="glass-button-primary flex items-center gap-2"
                  >
                    <CameraIcon className="w-5 h-5" />
                    <span>
                      {faceImages.length === 0 ? "Upload ảnh" : "Thêm ảnh"}
                    </span>
                  </button>
                </div>

                {/* Face Images Grid */}
                {loadingFaces ? (
                  <div className="glass-panel p-12 rounded-xl text-center">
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
                    <p className="glass-text">Đang tải ảnh...</p>
                  </div>
                ) : faceImages.length === 0 ? (
                  <div className="glass-panel p-12 rounded-xl text-center border-2 border-dashed border-purple-200/50">
                    <div className="w-20 h-20 rounded-full bg-purple-100/40 backdrop-blur-md flex items-center justify-center mx-auto mb-4">
                      <CameraIcon className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold glass-heading mb-2">
                      Chưa có ảnh khuôn mặt
                    </h3>
                    <p className="glass-text-muted">
                      Tải lên để sử dụng tính năng điểm danh AI
                    </p>
                  </div>
                ) : (
                  <div>
                    {/* Status Info */}
                    <div className="glass-panel p-4 rounded-xl mb-4 border border-purple-200/50">
                      <p className="glass-text text-sm">
                        ✓ Đã có{" "}
                        <span className="font-semibold text-purple-500">
                          {faceImages.length}
                        </span>{" "}
                        ảnh khuôn mặt •{" "}
                        <span className="font-semibold text-green-600">
                          {faceImages.filter((f) => f.isVerified).length}
                        </span>{" "}
                        ảnh đã xác thực • Chất lượng trung bình:{" "}
                        <span className="font-semibold text-purple-500">
                          {(
                            (faceImages.reduce(
                              (sum, f) => sum + f.qualityScore,
                              0,
                            ) /
                              faceImages.length) *
                            100
                          ).toFixed(0)}
                          %
                        </span>
                      </p>
                    </div>

                    {/* Images Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {faceImages.map((face) => (
                        <div
                          key={face.id}
                          className="relative group rounded-xl overflow-hidden glass-card p-2"
                        >
                          {/* Image */}
                          <div className="aspect-square bg-purple-50/30 rounded-lg overflow-hidden">
                            <img
                              src={`http://localhost:5000${face.imagePath}`}
                              alt="Face"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src =
                                  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="20" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                              }}
                            />
                          </div>

                          {/* Quality Badge */}
                          <div className="absolute top-4 left-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold ${
                                face.isVerified
                                  ? "bg-green-500/90 text-white"
                                  : "bg-yellow-500/90 text-white"
                              }`}
                            >
                              {(face.qualityScore * 100).toFixed(0)}%
                            </span>
                          </div>

                          {/* Delete button (appears on hover) */}
                          <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                            <button
                              onClick={() => handleDeleteFace(face.id)}
                              className="glass-panel px-4 py-2 rounded-full hover:bg-red-500/30 transition-colors border border-red-500/50 text-red-300"
                            >
                              <TrashIcon className="w-5 h-5" />
                            </button>
                          </div>

                          {/* Upload date */}
                          <div className="absolute bottom-4 left-4 right-4">
                            <p className="text-xs glass-text-muted">
                              {new Date(face.uploadedAt).toLocaleDateString(
                                "vi-VN",
                              )}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Security Notice */}
                    <div className="glass-panel p-4 rounded-xl mt-4 border border-purple-100/50">
                      <p className="text-xs glass-text-muted">
                        🔒 <strong>Bảo mật:</strong> Ảnh khuôn mặt được mã hóa
                        thành vector embedding và lưu trữ an toàn. Chỉ admin và
                        chính sinh viên mới có quyền upload/xóa ảnh.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Student Modal (Admin only) */}
      {showEditModal && student && (
        <EditStudentModal
          student={student}
          onClose={() => setShowEditModal(false)}
          onUpdated={async () => {
            // Reload student data
            try {
              const response = await studentAPI.getByCode(studentCode!);
              setStudent(response.data.student);
            } catch (error: any) {
              toast.error('Lỗi khi tải lại thông tin sinh viên');
            }
          }}
        />
      )}

      {/* Face Capture Modal */}
      <FaceCaptureModal
        isOpen={showFaceCapture}
        onClose={() => setShowFaceCapture(false)}
        onCapture={handleFaceCapture}
        minImages={3}
        maxImages={10}
      />
    </div>
  );
}
