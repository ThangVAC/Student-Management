import { useRef, useState, useEffect, useCallback } from "react";
import { Button, Spinner } from "@heroui/react";
import {
  CameraIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";

import { aiAPI } from "../services/api";

interface FaceVerificationInlineProps {
  onVerified: (verified: boolean, userData?: any) => void;
  userId?: string;
  /** Khi true, camera sẽ không tắt sau khi xác thực thành công, tự động reset để xác thực tiếp */
  continueAfterSuccess?: boolean;
  /** Khi true, tự động xác thực theo chu kỳ để realtime */
  autoVerify?: boolean;
  /** Khoảng thời gian giữa các lần xác thực (ms) */
  verifyIntervalMs?: number;
  /** Thời gian cooldown sau khi xác thực thành công (ms) */
  cooldownMs?: number;
  /** Khoảng thời gian chống lặp cùng người dùng (ms) */
  dedupeWindowMs?: number;
  /** Bật phát hiện khuôn mặt theo từng frame trước khi nhận diện */
  detectFacesOnFrame?: boolean;
}

export default function FaceVerificationInline({
  onVerified,
  userId,
  continueAfterSuccess = false,
  autoVerify = false,
  verifyIntervalMs = 1800,
  cooldownMs = 2500,
  dedupeWindowMs = 8000,
  detectFacesOnFrame = true,
}: FaceVerificationInlineProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const verifyTimerRef = useRef<number | null>(null);
  const detectTimerRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isVerifyingRef = useRef(false);
  const isCameraReadyRef = useRef(false);
  const cameraErrorRef = useRef("");
  const lastSuccessAtRef = useRef(0);
  const recentlyVerifiedRef = useRef<Map<string, number>>(new Map());
  const lastFaceSignatureRef = useRef<string | null>(null);
  const lastFaceSeenAtRef = useRef(0);
  const isDetectingRef = useRef(false);

  // Camera device selection
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    verified: boolean;
    message: string;
    userData?: any;
  } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Enumerate cameras on mount
  const loadDevices = useCallback(async () => {
    try {
      // Request permission first so labels are populated
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      tempStream.getTracks().forEach((t) => t.stop());
    } catch {
      // ignore — labels may be empty without permission
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((d) => d.kind === "videoinput");
      setVideoDevices(cameras);
      if (cameras.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(cameras[0].deviceId);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  useEffect(() => {
    if (!selectedDeviceId) return;
    startCamera(selectedDeviceId);
    return () => stopCamera();
  }, [selectedDeviceId]);

  useEffect(() => {
    isVerifyingRef.current = isVerifying;
  }, [isVerifying]);

  useEffect(() => {
    isCameraReadyRef.current = isCameraReady;
  }, [isCameraReady]);

  useEffect(() => {
    cameraErrorRef.current = cameraError;
  }, [cameraError]);

  useEffect(() => {
    if (!autoVerify) return;

    if (verifyTimerRef.current) {
      window.clearInterval(verifyTimerRef.current);
    }

    if (!detectFacesOnFrame) {
      verifyTimerRef.current = window.setInterval(() => {
        if (!isCameraReadyRef.current) return;
        if (cameraErrorRef.current) return;
        if (isVerifyingRef.current) return;
        if (Date.now() - lastSuccessAtRef.current < cooldownMs) return;

        void verifyFace(true);
      }, verifyIntervalMs);
    }

    return () => {
      if (verifyTimerRef.current) {
        window.clearInterval(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
    };
  }, [autoVerify, verifyIntervalMs, cooldownMs, detectFacesOnFrame]);

  useEffect(() => {
    if (!autoVerify || !detectFacesOnFrame) return;

    const FaceDetectorImpl = (window as any).FaceDetector as
      | (new (options?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
          detect: (input: HTMLVideoElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
        })
      | undefined;

    if (!FaceDetectorImpl) {
      detectTimerRef.current = window.setInterval(() => {
        if (!isCameraReadyRef.current) return;
        if (cameraErrorRef.current) return;
        if (isVerifyingRef.current) return;
        if (Date.now() - lastSuccessAtRef.current < cooldownMs) return;

        void verifyFace(true);
      }, Math.max(verifyIntervalMs, 2000));

      return () => {
        if (detectTimerRef.current) {
          window.clearInterval(detectTimerRef.current);
          detectTimerRef.current = null;
        }
      };
    }

    const detector = new FaceDetectorImpl({ fastMode: true, maxDetectedFaces: 1 });

    const runDetection = async () => {
      if (!videoRef.current) return;
      if (!isCameraReadyRef.current) return;
      if (cameraErrorRef.current) return;
      if (isVerifyingRef.current) return;
      if (isDetectingRef.current) return;
      if (Date.now() - lastSuccessAtRef.current < cooldownMs) return;

      isDetectingRef.current = true;
      try {
        const faces = await detector.detect(videoRef.current);
        if (!faces || faces.length === 0) {
          lastFaceSignatureRef.current = null;
          return;
        }

        const box = faces[0].boundingBox;
        const signature = [
          Math.round(box.x / 20),
          Math.round(box.y / 20),
          Math.round(box.width / 20),
          Math.round(box.height / 20),
        ].join("-");

        const now = Date.now();
        if (signature !== lastFaceSignatureRef.current) {
          lastFaceSignatureRef.current = signature;
          lastFaceSeenAtRef.current = now;
          void verifyFace(true);
        } else if (now - lastFaceSeenAtRef.current > verifyIntervalMs * 2) {
          lastFaceSeenAtRef.current = now;
          void verifyFace(true);
        }
      } catch {
        // Ignore detection errors.
      } finally {
        isDetectingRef.current = false;
      }
    };

    const tick = () => {
      void runDetection();
      animationFrameRef.current = window.requestAnimationFrame(tick);
    };

    animationFrameRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [autoVerify, detectFacesOnFrame, cooldownMs, verifyIntervalMs]);

  // Đếm ngược trước khi xác thực (tạm tắt)
  // useEffect(() => {
  //   if (countdown === null || countdown === 0) return;
  //   const timer = setTimeout(() => {
  //     setCountdown(countdown - 1);
  //     if (countdown === 1) {
  //       verifyFace();
  //     }
  //   }, 1000);
  //   return () => clearTimeout(timer);
  // }, [countdown]);

  const startCamera = async (deviceId?: string) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraError("");
      setIsCameraReady(false);

      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
      };
      if (deviceId) {
        videoConstraints.deviceId = { exact: deviceId };
      } else {
        videoConstraints.facingMode = "user";
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsCameraReady(true);
        };
      }
    } catch (error: any) {
      let msg = "Không thể truy cập camera";
      if (error.name === "NotAllowedError")
        msg = "Bạn cần cấp quyền truy cập camera trong trình duyệt";
      else if (error.name === "NotFoundError")
        msg = "Không tìm thấy camera trên thiết bị";
      else if (error.name === "NotReadableError")
        msg = "Camera đang được sử dụng bởi ứng dụng khác";
      setCameraError(msg);
    }
  };

  const handleDeviceChange = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    // Reset dedupe + verification state when switching cameras
    recentlyVerifiedRef.current.clear();
    lastSuccessAtRef.current = 0;
    setVerificationResult(null);
  };

  const stopCamera = () => {
    if (verifyTimerRef.current) {
      window.clearInterval(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
    if (detectTimerRef.current) {
      window.clearInterval(detectTimerRef.current);
      detectTimerRef.current = null;
    }
    if (animationFrameRef.current) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsCameraReady(false);
  };

  const captureImage = (): Blob | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    // Chụp ảnh gốc (không mirror) để gửi cho AI
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.95);
    }) as any;
  };

  const verifyFace = async (isAuto = false) => {
    setIsVerifying(true);
    if (!isAuto) {
      setVerificationResult(null);
    }
    try {
      const imageBlob = await captureImage();
      if (!imageBlob) throw new Error("Không thể chụp ảnh từ camera");

      const imageFile = new File([imageBlob], "face.jpg", {
        type: "image/jpeg",
      });
      const data = await aiAPI.verifyFace(imageFile, userId);

      if (data.verified) {
        const userKey = String(data.user_id || "");
        const now = Date.now();
        const lastSeen = userKey ? recentlyVerifiedRef.current.get(userKey) : undefined;
        if (userKey && lastSeen && now - lastSeen < dedupeWindowMs) {
          return;
        }

        if (userKey) {
          recentlyVerifiedRef.current.forEach((value, key) => {
            if (now - value > dedupeWindowMs * 2) {
              recentlyVerifiedRef.current.delete(key);
            }
          });
          recentlyVerifiedRef.current.set(userKey, now);
        }
        lastSuccessAtRef.current = now;

        setVerificationResult({ verified: true, message: `Xin chào ${data.name}`, userData: data });
        if (continueAfterSuccess) {
          // Giữ camera, gọi callback ngay, và tự động reset sau 2 giây
          onVerified(true, data);
          setTimeout(() => {
            setVerificationResult(null);
            setCountdown(null);
          }, 2000);
        } else {
          stopCamera();
          setTimeout(() => {
            onVerified(true, data);
          }, 1500);
        }
      } else if (!isAuto) {
        const msg = "Không thể xác thực khuôn mặt. Vui lòng thử lại.";
        setVerificationResult({ verified: false, message: msg });
        onVerified(false);
      }
    } catch (error: any) {
      const msg =
        error.message || "Có lỗi xảy ra khi xác thực. Vui lòng thử lại.";
      if (!isAuto) {
        setVerificationResult({ verified: false, message: msg });
        onVerified(false);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleStartVerification = () => {
    setVerificationResult(null);
    // Bỏ countdown, xác thực ngay lập tức
    verifyFace(false);
  };

  const handleRetry = () => {
    setVerificationResult(null);
    setCountdown(null);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px]">
      <div className="w-full max-w-lg glass-card p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-indigo-200">
          <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
            <CameraIcon className="w-5 h-5 text-purple-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-indigo-900">
              Xác thực khuôn mặt
            </h2>
            <p className="text-sm text-gray-500">
              Vui lòng xác thực để truy cập thông tin cá nhân
            </p>
          </div>
        </div>

        {/* Camera selector — only shown when >1 camera available */}
        {videoDevices.length > 1 && (
          <div className="flex items-center gap-2">
            <CameraIcon className="w-4 h-4 text-gray-400 shrink-0" />
            <label className="text-xs font-medium text-gray-500 shrink-0">
              Thiết bị camera:
            </label>
            <div className="relative flex-1">
              <select
                value={selectedDeviceId}
                onChange={(e) => handleDeviceChange(e.target.value)}
                className="w-full appearance-none text-sm rounded-lg border border-gray-200 bg-white px-3 py-1.5 pr-8 text-gray-700 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-300 transition-colors"
              >
                {videoDevices.map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Camera ${index + 1}`}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
          </div>
        )}

        {/* Camera view */}
        <div className="relative bg-gray-900 rounded-xl overflow-hidden aspect-video">
          {/* Video với mirror để nhìn tự nhiên như gương */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
            style={{ transform: "scaleX(-1)" }}
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Countdown overlay */}
          {countdown !== null && countdown > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <span className="text-white text-8xl font-bold animate-pulse">
                {countdown}
              </span>
            </div>
          )}

          {/* Camera loading */}
          {!isCameraReady && !cameraError && !verificationResult && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800">
              <Spinner size="lg" className="mb-2" />
              <p className="text-white text-sm">Đang khởi động camera...</p>
            </div>
          )}

          {/* Camera error */}
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800">
              <XCircleIcon className="w-12 h-12 text-red-400 mb-2" />
              <p className="text-white text-sm text-center px-4">
                {cameraError}
              </p>
            </div>
          )}

          {/* Verifying overlay */}
          {isVerifying && !autoVerify && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
              <Spinner size="lg" className="mb-2" />
              <p className="text-white text-sm">Đang xác thực...</p>
            </div>
          )}

          {/* Result overlay */}
          {verificationResult && !autoVerify && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 px-4">
              {verificationResult.verified ? (
                <>
                  <CheckCircleIcon className="w-16 h-16 text-green-400 mb-2" />
                  <p className="text-white text-lg font-semibold text-center">
                    {verificationResult.message}
                  </p>
                </>
              ) : (
                <>
                  <XCircleIcon className="w-16 h-16 text-red-400 mb-2" />
                  <p className="text-white text-base text-center mb-3">
                    {verificationResult.message}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          {/* Camera error */}
          {cameraError && (
            <Button
              onPress={() => startCamera(selectedDeviceId)}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
            >
              Thử lại camera
            </Button>
          )}

          {/* Normal state */}
          {!autoVerify && !cameraError && !isVerifying && !verificationResult && (
            <Button
              onPress={handleStartVerification}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-5"
              isDisabled={!isCameraReady || countdown !== null}
            >
              <CameraIcon className="w-5 h-5 mr-2" />
              Xác thực khuôn mặt
            </Button>
          )}

          {autoVerify && !cameraError && (
            <Button
              className="flex-1 bg-purple-600 text-white font-semibold py-5"
              isDisabled
            >
              <CameraIcon className="w-5 h-5 mr-2" />
              Đang nhận diện realtime
            </Button>
          )}

          {/* Failed result */}
          {verificationResult && !verificationResult.verified && (
            <Button
              onPress={handleRetry}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
              isDisabled={!isCameraReady}
            >
              Thử lại
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
