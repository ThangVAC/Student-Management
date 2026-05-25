import axios from "axios";
import { useAuthStore } from "../stores/authStore";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Helper: read token from Zustand store OR fall back to localStorage
// (Zustand persist can have a brief async hydration gap on first load)
const getToken = (): string | null => {
  const storeToken = useAuthStore.getState().token;
  if (storeToken) return storeToken;
  try {
    const raw = localStorage.getItem("auth-storage");
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed?.state?.token ?? null;
    }
  } catch {
    // ignore
  }
  return null;
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Dev mode logging
    if (localStorage.getItem("devMode") === "true") {
      console.log("[API Request]", config.method?.toUpperCase(), config.url);
      console.log("[API Request] Headers:", config.headers);
      if (config.data) {
        console.log("[API Request] Data:", config.data);
      }
    }

    return config;
  },
  (error) => {
    if (localStorage.getItem("devMode") === "true") {
      console.error("[API Request Error]", error);
    }
    return Promise.reject(error);
  },
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Dev mode logging
    if (localStorage.getItem("devMode") === "true") {
      console.log(
        "[API Response]",
        response.config.method?.toUpperCase(),
        response.config.url,
      );
      console.log("[API Response] Status:", response.status);
      console.log("[API Response] Data:", response.data);
    }
    return response;
  },
  (error) => {
    if (localStorage.getItem("devMode") === "true") {
      console.error(
        "[API Response Error]",
        error.config?.method?.toUpperCase(),
        error.config?.url,
      );
      console.error("[API Response Error] Status:", error.response?.status);
      console.error("[API Response Error] Data:", error.response?.data);
    }

    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      // Nếu đã ở trang /login thì không reload lại nữa, chỉ show lỗi
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;

// Auth API
export const authAPI = {
  login: (usernameOrEmail: string, password: string) =>
    api.post("/auth/login", { usernameOrEmail, password }),
  register: (data: any) => api.post("/auth/register", data),
  sendEmailOtp: (email: string) => api.post("/auth/send-otp", { email }),
  verifyEmailOtp: (email: string, code: string) =>
    api.post("/auth/verify-otp", { email, code }),
  getCurrentUser: () => api.get("/auth/me"),
  updateProfile: (data: { fullName?: string; newPassword?: string; currentPassword?: string }) =>
    api.put("/auth/profile", data),
  checkEmailStatus: (email: string) =>
    api.post("/auth/check-email-status", { email }),
  resendVerificationEmail: (email: string) =>
    api.post("/auth/resend-verification", { email }),
  verifyEmail: (token: string) => api.post("/auth/verify-email", { token }),
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }),
  verifyResetToken: (token: string) =>
    api.post("/auth/verify-reset-token", { token }),
  resetPassword: (token: string, newPassword: string) =>
    api.post("/auth/reset-password", { token, newPassword }),
};

// Classes API
export const classAPI = {
  getAll: (params?: any) => api.get("/classes", { params }),
  getById: (id: string) => api.get(`/classes/${id}`),
  getByCode: (classCode: string) => api.get(`/classes/by-code/${classCode}`),
  getByName: (className: string) =>
    api.get(`/classes/by-name/${encodeURIComponent(className)}`),
  create: (data: any) => api.post("/classes", data),
  update: (id: string, data: any) => api.put(`/classes/${id}`, data),
  delete: (id: string) => api.delete(`/classes/${id}`),
  addStudent: (classId: string, studentId: string) =>
    api.post(`/classes/${classId}/students`, { studentId }),
  removeStudent: (classId: string, studentId: string) =>
    api.delete(`/classes/${classId}/students/${studentId}`),
};

// Students API
export const studentAPI = {
  getAll: (params?: any) => api.get("/students", { params }),
  getById: (id: string) => api.get(`/students/${id}`),
  getByCode: (studentCode: string) => api.get(`/students/code/${studentCode}`),
  create: (data: any) => api.post("/students", data),
  importExcel: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/students/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  update: (id: string, data: any) => api.put(`/students/${id}`, data),
  delete: (id: string) => api.delete(`/students/${id}`),
  uploadFaces: (id: string, formData: FormData) => {
    return api.post(`/students/${id}/faces`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getFaces: (id: string) => api.get(`/students/${id}/faces`),
  deleteFace: (studentId: string, faceId: string) =>
    api.delete(`/students/${studentId}/faces/${faceId}`),
};

// Attendance API
export const attendanceAPI = {
  createSession: (data: any) => api.post("/attendance/sessions", data),
  getSession: (id: string) => api.get(`/attendance/sessions/${id}`),
  getClassSessions: (classId: string) =>
    api.get(`/attendance/classes/${classId}/sessions`),
  recognizeFaces: (
    sessionId: string,
    photo: File,
    excludeStudentIds: number[] = [],
  ) => {
    const formData = new FormData();
    formData.append("photo", photo);
    formData.append("sessionId", sessionId);
    formData.append("excludeStudentIds", JSON.stringify(excludeStudentIds));
    return api.post("/attendance/recognize", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  manualAttendance: (sessionId: string, records: any[]) =>
    api.post("/attendance/manual", { sessionId, records }),
  recordFaceAttendance: (sessionId: string, username: string, confidenceScore?: number, isLate?: boolean) =>
    api.post("/attendance/record-face", { sessionId, username, confidenceScore, isLate }),
  completeSession: (sessionId: string) =>
    api.put(`/attendance/sessions/${sessionId}/complete`),
  deleteSession: (sessionId: string) =>
    api.delete(`/attendance/sessions/${sessionId}`),
  checkoutFace: (sessionId: string, username: string, confidenceScore?: number) =>
    api.post("/attendance/checkout-face", { sessionId, username, confidenceScore }),
  manualCheckout: (sessionId: string, records: { studentId: number }[]) =>
    api.post("/attendance/checkout-manual", { sessionId, records }),
  getClassReport: (classId: string) =>
    api.get(`/attendance/reports/class/${classId}`),
  getStudentReport: (studentId: string) =>
    api.get(`/attendance/reports/student/${studentId}`),
  exportClassReport: (classId: string, format: "xlsx" | "csv" = "xlsx") =>
    api.get(`/attendance/reports/class/${classId}/export`, {
      params: { format },
      responseType: "blob",
    }),
  exportStudentReport: (studentId: string, format: "xlsx" | "csv" = "xlsx") =>
    api.get(`/attendance/reports/student/${studentId}/export`, {
      params: { format },
      responseType: "blob",
    }),
  updateRecordStatus: (recordId: number, status: string, sessionId?: number, notes?: string) =>
    api.put(`/attendance/records/${recordId}/status`, { status, sessionId, notes }),
};

// User API (Admin only)
export const userAPI = {
  getAll: (params?: any) => api.get("/users", { params }),
  create: (data: any) => api.post("/users", data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};

// Teacher API
export const teacherAPI = {
  getAll: (params?: any) => api.get("/teachers", { params }),
  getById: (id: string) => api.get(`/teachers/${id}`),
  create: (data: any) => api.post("/teachers", data),
  update: (id: string, data: any) => api.put(`/teachers/${id}`, data),
  delete: (id: string) => api.delete(`/teachers/${id}`),
};

// Enrollment API
export const enrollmentAPI = {
  getAvailableClasses: () => api.get("/enrollment/available-classes"),
  registerClass: (classId: number) =>
    api.post("/enrollment/register", { classId }),
  getMyClasses: () => api.get("/enrollment/my-classes"),
  getPendingEnrollments: (classId: string) =>
    api.get(`/enrollment/pending/${classId}`),
  approveEnrollment: (enrollmentId: string, status: "active" | "rejected") =>
    api.put(`/enrollment/${enrollmentId}/approve`, { status }),
};

// AI Service API
const AI_SERVICE_URL =
  import.meta.env.VITE_AI_SERVICE_URL || "http://localhost:8080";

export const aiAPI = {
  verifyFace: async (faceImage: File, userId?: string) => {
    try {
      const formData = new FormData();
      formData.append("face_image", faceImage);
      if (userId) {
        formData.append("user_id", userId);
      }

      const response = await fetch(`${AI_SERVICE_URL}/verify_face`, {
        method: "POST",
        body: formData,
        mode: "cors",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Xác thực khuôn mặt thất bại");
      }

      return data;
    } catch (error: any) {
      // Handle network errors
      if (error.message === "Failed to fetch" || error.name === "TypeError") {
        throw new Error(
          "Không thể kết nối đến AI service. Vui lòng kiểm tra xem service có đang chạy tại " +
            AI_SERVICE_URL,
        );
      }
      throw error;
    }
  },

  registerFace: async (userId: string, name: string, faceImages: File[]) => {
    try {
      const formData = new FormData();
      formData.append("user_id", userId);
      formData.append("name", name);
      faceImages.forEach((image) => {
        formData.append("face_images", image);
      });

      const response = await fetch(`${AI_SERVICE_URL}/register_face`, {
        method: "POST",
        body: formData,
        mode: "cors",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Đăng ký khuôn mặt thất bại");
      }

      return data;
    } catch (error: any) {
      // Handle network errors
      if (error.message === "Failed to fetch" || error.name === "TypeError") {
        throw new Error(
          "Không thể kết nối đến AI service. Vui lòng kiểm tra xem service có đang chạy tại " +
            AI_SERVICE_URL,
        );
      }
      throw error;
    }
  },

  hasFace: async (userId: string): Promise<boolean | null> => {
    try {
      const response = await fetch(
        `${AI_SERVICE_URL}/has_face/${encodeURIComponent(userId)}`,
        { method: "GET", mode: "cors" },
      );
      // Chỉ tin tưởng kết quả khi service trả 200
      if (response.status === 200) {
        const data = await response.json();
        return data.has_face === true;
      }
      // 404 / 5xx → không biết trạng thái, không chuyển hướng
      return null;
    } catch {
      // Mất kết nối AI service → không chuyển hướng
      return null;
    }
  },
};