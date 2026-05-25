import { useState, useRef, useEffect } from "react";
import { Button, Card, Chip } from "@heroui/react";
import {
  CameraIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { attendanceAPI, classAPI } from "../services/api";

interface Student {
  id: number;
  studentCode: string;
  fullName: string;
  status: "present" | "absent" | "pending";
}

interface FaceAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: number;
  className: string;
  sessionId: number | null;
  onCompleted?: () => void;
}

export default function FaceAttendanceModal({
  isOpen,
  onClose,
  classId,
  className,
  sessionId,
  onCompleted,
}: FaceAttendanceModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [recognizedCount, setRecognizedCount] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const ensureVideoPlaying = async () => {
    if (!videoRef.current) return;
    try {
      if (videoRef.current.paused) {
        await videoRef.current.play();
        console.log("Video forced to play");
      }
    } catch (err) {
      console.error("Video play retry error:", err);
    }
  };

  useEffect(() => {
    if (isOpen && classId && sessionId) {
      loadStudents();
      setCameraError(null); // Reset error when modal opens
    } else {
      stopCamera();
    }
  }, [isOpen, classId, sessionId]);

  // Attach stream to video when it changes
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      console.log("Video srcObject updated from stream effect");
      ensureVideoPlaying();
    }
  }, [stream]);

  const loadStudents = async () => {
    try {
      const res = await classAPI.getById(classId.toString());
      const studentList: Student[] = (res.data?.students || []).map(
        (s: any) => ({
          id: s.id,
          studentCode: s.studentCode,
          fullName: s.user?.fullName || "Không rõ tên",
          status: "pending",
        }),
      );
      setStudents(studentList);
      setRecognizedCount(0);
    } catch (error) {
      toast.error("Không thể tải danh sách sinh viên");
    }
  };

  const startCamera = async () => {
    try {
      // Kiểm tra xem browser có hỗ trợ getUserMedia không
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Browser không hỗ trợ truy cập camera");
      }

      // Kiểm tra permission hiện tại
      let permissionStatus;
      try {
        if (navigator.permissions) {
          permissionStatus = await navigator.permissions.query({
            name: "camera" as PermissionName,
          });
          console.log("Camera permission status:", permissionStatus.state);

          if (permissionStatus.state === "denied") {
            throw new Error(
              "Quyền truy cập camera đã bị từ chối. Vui lòng cấp quyền trong cài đặt browser.",
            );
          }
        }
      } catch (permError) {
        console.warn("Cannot check camera permission:", permError);
      }

      console.log("Requesting camera access...");

      // Thử request camera với constraints tối ưu
      let mediaStream;
      const constraints = {
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
      };

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (firstError: any) {
        console.warn("First camera request failed:", firstError);

        // Thử lại với constraints đơn giản hơn
        if (
          firstError.name === "NotAllowedError" ||
          firstError.name === "PermissionDeniedError"
        ) {
          throw firstError; // Không retry cho lỗi permission
        }

        console.log("Retrying with basic constraints...");
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
      }

      console.log("MediaStream obtained:", mediaStream.getTracks());

      // Kiểm tra xem có track video không
      const videoTracks = mediaStream.getVideoTracks();
      if (videoTracks.length === 0) {
        throw new Error("Không tìm thấy camera video");
      }

      // Kiểm tra track có active không
      const videoTrack = videoTracks[0];
      if (!videoTrack.enabled || videoTrack.readyState !== "live") {
        throw new Error("Camera không hoạt động");
      }

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        console.log("Video srcObject set");

        // Đảm bảo video play sau khi set srcObject
        try {
          await videoRef.current.play();
          console.log("Video playing");
        } catch (playError: any) {
          console.error("Video play error:", playError);
          // Thử play lại sau một chút delay
          setTimeout(async () => {
            try {
              if (videoRef.current) {
                await videoRef.current.play();
                console.log("Video playing after delay");
              }
            } catch (retryError) {
              console.error("Video play retry failed:", retryError);
              throw new Error("Không thể phát video từ camera");
            }
          }, 100);
        }
      }

      setStream(mediaStream);
      setIsCapturing(true);
      setCameraError(null); // Clear any previous error      toast.success("Camera đã sẵn sàng");
    } catch (error: any) {
      console.error("Camera error:", error);

      // Xử lý từng loại lỗi cụ thể
      let errorMessage = "Không thể truy cập camera";

      if (
        error.name === "NotAllowedError" ||
        error.message?.includes("Permission denied")
      ) {
        errorMessage =
          "Quyền truy cập camera bị từ chối. Vui lòng:\n" +
          "1. Cho phép quyền camera trong cài đặt browser\n" +
          "2. Đóng các ứng dụng khác đang sử dụng camera\n" +
          "3. Thử refresh trang";
      } else if (error.name === "NotFoundError") {
        errorMessage =
          "Không tìm thấy camera. Vui lòng kiểm tra:\n" +
          "1. Camera có được kết nối không\n" +
          "2. Camera có bị disable trong Device Manager không";
      } else if (error.name === "NotReadableError") {
        errorMessage =
          "Camera đang được sử dụng bởi ứng dụng khác. Vui lòng:\n" +
          "1. Đóng các ứng dụng khác đang dùng camera\n" +
          "2. Thử restart browser";
      } else if (error.name === "OverconstrainedError") {
        errorMessage =
          "Camera không hỗ trợ độ phân giải yêu cầu. Đang thử với cài đặt cơ bản...";
        // Có thể thử lại với constraints thấp hơn
      } else if (error.name === "SecurityError") {
        errorMessage =
          "Không thể truy cập camera trong môi trường không bảo mật. Vui lòng sử dụng HTTPS.";
      } else if (error.name === "AbortError") {
        errorMessage = "Yêu cầu truy cập camera đã bị hủy.";
      }

      toast.error(errorMessage);
      setIsCapturing(false);
      setCameraError(errorMessage);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop();
        console.log("Camera track stopped:", track.label);
      });
      setStream(null);
    }
    setIsCapturing(false);

    // Reset video element
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const captureAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (!sessionId) {
      toast.error("Không có sessionId cho buổi điểm danh");
      return;
    }

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    if (!video.videoWidth || !video.videoHeight) {
      toast.error("Camera chưa sẵn sàng");
      return;
    }

    // Chụp ảnh từ video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    try {
      // Chuyển canvas thành blob
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.95);
      });

      if (!blob) {
        toast.error("Không thể chụp ảnh từ camera");
        return;
      }

      const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
      const response = await attendanceAPI.recognizeFaces(
        sessionId.toString(),
        file,
      );

      const recognizedStudents = response.data?.recognizedStudents || [];
      if (!recognizedStudents.length) {
        toast.error("Không nhận diện được khuôn mặt");
        return;
      }

      setStudents((prev) =>
        prev.map((s) =>
          recognizedStudents.find((r: any) => r.student_id === s.id)
            ? { ...s, status: "present" }
            : s,
        ),
      );

      setRecognizedCount(
        response.data?.session?.presentCount || recognizedStudents.length,
      );
      toast.success(`Đã nhận diện ${recognizedStudents.length} sinh viên`);
    } catch (error: any) {
      console.error("Recognition error:", error);
      const serverMessage = error.response?.data?.message;
      const aiMessage = error.response?.data?.error;
      const detail = aiMessage?.detail || aiMessage?.message || aiMessage;
      toast.error(serverMessage || detail || "Lỗi khi nhận diện khuôn mặt");
    }
  };

  const handleSave = async () => {
    try {
      toast.success("Đã lưu kết quả điểm danh");
      onCompleted?.();
    } catch (error) {
      toast.error("Không thể lưu kết quả điểm danh");
    }
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative w-full max-w-6xl bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/60 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/60">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">Điểm danh bằng AI</h3>
            <p className="text-sm text-gray-500 mt-1">Lớp: {className}</p>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <XCircleIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="grid grid-cols-2 gap-6">
              {/* Camera Section */}
              <div className="space-y-4">
                <Card>
                  <Card.Content className="p-4">
                    <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden relative">
                      {!isCapturing ? (
                        <div className="flex flex-col items-center justify-center h-full">
                          <CameraIcon className="h-24 w-24 text-gray-600 mb-4" />
                          {cameraError ? (
                            <div className="text-center mb-4">
                              <p className="text-red-500 text-sm mb-2 whitespace-pre-line">
                                {cameraError}
                              </p>
                              <Button
                                variant="secondary"
                                onPress={() => {
                                  setCameraError(null);
                                  startCamera();
                                }}
                              >
                                Thử lại
                              </Button>
                            </div>
                          ) : (
                            <Button variant="primary" onPress={startCamera}>
                              Bật Camera
                            </Button>
                          )}
                        </div>
                      ) : (
                        <>
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                            onLoadedMetadata={(e) => {
                              console.log("Video metadata loaded:", {
                                videoWidth: e.currentTarget.videoWidth,
                                videoHeight: e.currentTarget.videoHeight,
                              });
                              if (
                                !e.currentTarget.videoWidth ||
                                !e.currentTarget.videoHeight
                              ) {
                                toast.error(
                                  "Không nhận được khung hình từ camera",
                                );
                              }
                              ensureVideoPlaying();
                            }}
                            onCanPlay={() => console.log("Video can play now")}
                          />
                          <canvas ref={canvasRef} className="hidden" />
                        </>
                      )}
                    </div>
                  </Card.Content>
                </Card>

                {isCapturing && (
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      className="flex-1"
                      onPress={captureAndRecognize}
                    >
                      Nhận diện
                    </Button>
                    <Button variant="secondary" onPress={stopCamera}>
                      Dừng Camera
                    </Button>
                  </div>
                )}

                <Card>
                  <Card.Content className="p-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm text-gray-500">Đã điểm danh</p>
                        <p className="text-2xl font-bold text-green-600">
                          {recognizedCount} / {students.length}
                        </p>
                      </div>
                      <CheckCircleIcon className="h-12 w-12 text-green-500" />
                    </div>
                  </Card.Content>
                </Card>
              </div>

              {/* Students List */}
              <div className="space-y-4">
                <h4 className="font-semibold">Danh sách sinh viên</h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {students.map((student) => (
                    <Card key={student.id}>
                      <Card.Content className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{student.fullName}</p>
                            <p className="text-sm text-gray-500">
                              MSSV: {student.studentCode}
                            </p>
                          </div>
                          {student.status === "present" ? (
                            <Chip color="success" variant="soft" size="sm">
                              <CheckCircleIcon className="h-4 w-4 mr-1" />
                              Có mặt
                            </Chip>
                          ) : student.status === "absent" ? (
                            <Chip color="danger" variant="soft" size="sm">
                              <XCircleIcon className="h-4 w-4 mr-1" />
                              Vắng
                            </Chip>
                          ) : (
                            <Chip variant="soft" size="sm">
                              Chưa điểm danh
                            </Chip>
                          )}
                        </div>
                      </Card.Content>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200/60">
            <Button variant="secondary" onPress={handleClose}>
              Hủy
            </Button>
            <Button
              variant="primary"
              onPress={handleSave}
              isDisabled={recognizedCount === 0}
            >
              Lưu kết quả
            </Button>
        </div>
      </div>
    </div>
  );
}
