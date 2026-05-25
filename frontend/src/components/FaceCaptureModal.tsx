import { useRef, useState, useEffect } from "react";
import { Button } from "@heroui/react";
import { CameraIcon, XMarkIcon, CheckIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

interface FaceCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (images: File[]) => void;
  minImages?: number;
  maxImages?: number;
}

export default function FaceCaptureModal({
  isOpen,
  onClose,
  onCapture,
  minImages = 3,
  maxImages = 3,
}: FaceCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [capturedImages, setCapturedImages] = useState<File[]>([]);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [countdown, setCountdown] = useState<number | null>(null);

  // Khởi động camera khi modal mở
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setCapturedImages([]);
      setCountdown(null);
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  // Đếm ngược trước khi chụp
  useEffect(() => {
    if (countdown === null || countdown === 0) return;

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
      if (countdown === 1) {
        captureImage();
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const startCamera = async () => {
    try {
      setCameraError("");

      // Yêu cầu quyền truy cập camera với các ràng buộc bảo mật
      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user", // Camera trước
        },
        audio: false, // Không cần audio
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsCameraReady(true);
          toast.success("Camera đã sẵn sàng");
        };
      }
    } catch (error: any) {
      console.error("Camera access error:", error);

      let errorMessage = "Không thể truy cập camera";

      if (error.name === "NotAllowedError") {
        errorMessage = "Bạn cần cấp quyền truy cập camera để tiếp tục";
      } else if (error.name === "NotFoundError") {
        errorMessage = "Không tìm thấy camera trên thiết bị";
      } else if (error.name === "NotReadableError") {
        errorMessage = "Camera đang được sử dụng bởi ứng dụng khác";
      }

      setCameraError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop(); // Dừng tất cả tracks để bảo mật
      });
      streamRef.current = null;
    }
    setIsCameraReady(false);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    // Set canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob then to file
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `face-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });

          setCapturedImages((prev) => [...prev, file]);
          toast.success(
            `Đã chụp ${capturedImages.length + 1}/${maxImages} ảnh`,
          );
        }
      },
      "image/jpeg",
      0.95,
    );

    setCountdown(null);
  };

  const handleCapture = () => {
    if (capturedImages.length >= maxImages) {
      toast.error(`Chỉ được chụp tối đa ${maxImages} ảnh`);
      return;
    }

    // Bắt đầu đếm ngược
    setCountdown(3);
  };

  const handleRemoveImage = (index: number) => {
    setCapturedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (capturedImages.length < minImages) {
      toast.error(`Cần chụp tối thiểu ${minImages} ảnh khuôn mặt`);
      return;
    }

    onCapture(capturedImages);
    stopCamera();
    onClose();
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <>
      {isOpen && (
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
              <div className="relative glass-card rounded-lg shadow-xl max-w-2xl w-full p-6 space-y-4 z-10">
                {/* Header */}
                <div className="space-y-1">
                  <h2 className="text-xl font-semibold text-indigo-900">
                    Quét khuôn mặt
                  </h2>
                  <p className="text-sm text-gray-500">
                    Chụp {minImages}-{maxImages} ảnh khuôn mặt từ các góc độ
                    khác nhau để đảm bảo độ chính xác
                  </p>
                </div>

                {/* Body */}
                <div className="space-y-4">
                  {/* Camera Preview */}
                  <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                      style={{ transform: "scaleX(-1)" }}
                    />

                    {/* Countdown Overlay */}
                    {countdown !== null && countdown > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="text-white text-8xl font-bold animate-pulse">
                          {countdown}
                        </div>
                      </div>
                    )}

                    {/* Camera not ready overlay */}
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
                          <p className="text-sm text-gray-300">{cameraError}</p>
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

                  {/* Hidden canvas for capture */}
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Capture Button */}
                  <div className="flex justify-center">
                    <Button
                      onClick={handleCapture}
                      isDisabled={
                        !isCameraReady ||
                        capturedImages.length >= maxImages ||
                        countdown !== null
                      }
                      size="lg"
                      variant="primary"
                    >
                      <CameraIcon className="h-5 w-5 mr-2" />
                      Chụp ảnh ({capturedImages.length}/{maxImages})
                    </Button>
                  </div>

                  {/* Captured Images Preview */}
                  {capturedImages.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-indigo-900">
                        Ảnh đã chụp:
                      </h4>
                      <div className="grid grid-cols-5 gap-2">
                        {capturedImages.map((image, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={URL.createObjectURL(image)}
                              alt={`Captured ${index + 1}`}
                              className="w-full aspect-square object-cover rounded-lg"
                            />
                            <button
                              onClick={() => handleRemoveImage(index)}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 
                                     opacity-0 group-hover:opacity-100 transition-opacity"
                              type="button"
                            >
                              <XMarkIcon className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Security Notice */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-800">
                      🔒 <strong>Bảo mật:</strong> Dữ liệu khuôn mặt của bạn
                      được mã hóa và lưu trữ an toàn. Camera sẽ tự động tắt sau
                      khi hoàn thành.
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 pt-4 border-t border-gray-200/60">
                  <Button onClick={handleClose} variant="secondary">
                    Hủy
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    variant="primary"
                    isDisabled={capturedImages.length < minImages}
                  >
                    <CheckIcon className="h-5 w-5 mr-2" />
                    Xác nhận ({capturedImages.length}/{minImages})
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
