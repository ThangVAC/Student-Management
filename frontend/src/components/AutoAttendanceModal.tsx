import { useRef, useState, useEffect } from "react";
import { Button, Card } from "@heroui/react";
import {
  CameraIcon,
  XMarkIcon,
  CheckIcon,
  UserIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

interface AutoAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: number;
  onComplete: (results: AttendanceResult[]) => void;
}

interface AttendanceResult {
  studentId: number;
  studentName: string;
  studentCode: string;
  confidence: number;
  timestamp: string;
  status: "present" | "absent";
}

export default function AutoAttendanceModal({
  isOpen,
  onClose,
  classId,
  onComplete,
}: AutoAttendanceModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [detectedStudents, setDetectedStudents] = useState<AttendanceResult[]>(
    [],
  );
  const [cameraError, setCameraError] = useState<string>("");

  useEffect(() => {
    if (isOpen) {
      startCamera();
      startAutoDetection();
    } else {
      stopCamera();
      setDetectedStudents([]);
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      setCameraError("");

      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: "user",
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsCameraReady(true);
          toast.success("Camera đã sẵn sàng. Bắt đầu điểm danh tự động...");
        };
      }
    } catch (error: any) {
      let errorMessage = "Không thể truy cập camera";

      if (error.name === "NotAllowedError") {
        errorMessage = "Bạn cần cấp quyền truy cập camera";
      } else if (error.name === "NotFoundError") {
        errorMessage = "Không tìm thấy camera";
      }

      setCameraError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraReady(false);
  };

  const startAutoDetection = () => {
    // Tự động quét mỗi 2 giây
    const interval = setInterval(() => {
      if (isCameraReady && !isProcessing) {
        detectFaces();
      }
    }, 2000);

    return () => clearInterval(interval);
  };

  const detectFaces = async () => {
    if (!videoRef.current || !isCameraReady) return;

    setIsProcessing(true);

    try {
      // Chụp frame hiện tại
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) return;

      ctx.drawImage(videoRef.current, 0, 0);

      // Convert to blob
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.95);
      });

      // Gửi đến AI service để nhận diện
      const formData = new FormData();
      formData.append("photo", blob, "frame.jpg");
      formData.append("classId", classId.toString());

      // TODO: Call AI recognition API
      // const response = await attendanceAPI.recognizeFaces(classId.toString(), blob);

      // Mock data - Simulate AI recognition
      const mockResults: AttendanceResult[] = [
        {
          studentId: 1,
          studentName: "Nguyễn Văn A",
          studentCode: "SV001",
          confidence: 0.95,
          timestamp: new Date().toISOString(),
          status: "present",
        },
      ];

      // Thêm sinh viên mới được phát hiện (không trùng)
      setDetectedStudents((prev) => {
        const existing = prev.map((s) => s.studentId);
        const newStudents = mockResults.filter(
          (s) => !existing.includes(s.studentId),
        );

        if (newStudents.length > 0) {
          toast.success(
            `Phát hiện: ${newStudents.map((s) => s.studentName).join(", ")}`,
          );
        }

        return [...prev, ...newStudents];
      });
    } catch (error) {
      console.error("Face detection error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleComplete = () => {
    onComplete(detectedStudents);
    stopCamera();
    onClose();
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal Container */}
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-screen items-center justify-center p-4">
          {/* Modal */}
          <div className="relative glass-card rounded-lg shadow-xl max-w-6xl w-full p-6 space-y-4 z-10">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-semibold text-indigo-900">
                  Điểm Danh Tự Động
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  AI tự động nhận diện khuôn mặt sinh viên
                </p>
              </div>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-500"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Camera Preview */}
              <div className="lg:col-span-2">
                <Card className="bg-black">
                  <Card.Content className="p-0">
                    <div className="relative aspect-video">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover rounded-lg"
                      />

                      {/* Processing Indicator */}
                      {isProcessing && (
                        <div className="absolute top-4 right-4">
                          <div className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium animate-pulse">
                            Đang quét...
                          </div>
                        </div>
                      )}

                      {/* Camera not ready */}
                      {!isCameraReady && !cameraError && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                          <div className="text-white text-center">
                            <CameraIcon className="h-16 w-16 mx-auto mb-4 animate-pulse" />
                            <p>Đang khởi động camera...</p>
                          </div>
                        </div>
                      )}

                      {/* Error overlay */}
                      {cameraError && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                          <div className="text-white text-center p-4">
                            <XMarkIcon className="h-16 w-16 mx-auto mb-4 text-red-500" />
                            <p className="text-lg font-semibold mb-2">
                              Lỗi Camera
                            </p>
                            <p className="text-sm text-gray-300">
                              {cameraError}
                            </p>
                            <Button
                              onClick={startCamera}
                              className="mt-4"
                              variant="secondary"
                            >
                              Thử lại
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card.Content>
                </Card>

                <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs text-blue-800">
                    💡 <strong>Hướng dẫn:</strong> Đứng trước camera để hệ thống
                    tự động nhận diện. Hệ thống sẽ quét liên tục và tự động điểm
                    danh.
                  </p>
                </div>
              </div>

              {/* Detected Students List */}
              <div className="lg:col-span-1">
                <Card className="glass-card h-full">
                  <Card.Header className="border-b border-gray-200/60 pb-3">
                    <Card.Title className="text-lg">
                      Đã điểm danh ({detectedStudents.length})
                    </Card.Title>
                  </Card.Header>
                  <Card.Content className="pt-4">
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {detectedStudents.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <UserIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">Chưa phát hiện sinh viên</p>
                        </div>
                      ) : (
                        detectedStudents.map((student) => (
                          <div
                            key={student.studentId}
                            className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg"
                          >
                            <CheckCircleIcon className="h-5 w-5 text-green-600 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-indigo-900 truncate">
                                {student.studentName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {student.studentCode} •{" "}
                                {Math.round(student.confidence * 100)}%
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </Card.Content>
                </Card>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-4 border-t border-gray-200/60">
              <div className="text-sm text-gray-500">
                {isCameraReady ? (
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></span>
                    Camera đang hoạt động
                  </span>
                ) : (
                  <span>Camera chưa sẵn sàng</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button onClick={handleClose} variant="secondary">
                  Hủy
                </Button>
                <Button
                  onClick={handleComplete}
                  variant="primary"
                  isDisabled={detectedStudents.length === 0}
                >
                  <CheckIcon className="h-5 w-5 mr-2" />
                  Hoàn thành ({detectedStudents.length})
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
