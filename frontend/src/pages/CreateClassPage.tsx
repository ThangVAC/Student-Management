import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AcademicCapIcon,
  UserGroupIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  BookOpenIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { classAPI, teacherAPI } from "../services/api";

interface Teacher {
  id: number;
  teacherCode: string;
  user: {
    fullName: string;
  };
}

interface ClassData {
  className: string;
  classCode: string;
  subject: string;
  teacherId: number;
  semester: string;
  academicYear: string;
  room: string;
  schedule: string;
  maxStudents: number;
  description: string;
}

export default function CreateClassPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string>("");
  const [formData, setFormData] = useState<Partial<ClassData>>({
    className: "",
    classCode: "",
    subject: "",
    semester: "",
    academicYear: "",
    room: "",
    schedule: "",
    maxStudents: 40,
    description: "",
  });

  useEffect(() => {
    loadTeachers();
    if (isEditMode) {
      loadClassData();
    }
  }, [id]);

  const loadTeachers = async () => {
    try {
      const response = await teacherAPI.getAll();
      setTeachers(response.data.teachers || []);
    } catch (error: any) {
      toast.error("Không thể tải danh sách giảng viên");
    }
  };

  const loadClassData = async () => {
    try {
      setInitialLoading(true);
      const response = await classAPI.getById(id!);
      const classData = response.data;

      setFormData({
        className: classData.className,
        classCode: classData.classCode,
        subject: classData.subject,
        semester: classData.semester,
        academicYear: classData.academicYear,
        room: classData.room,
        schedule: classData.schedule,
        maxStudents: classData.maxStudents,
        description: classData.description,
      });

      if (classData.teacherId) {
        setSelectedTeacher(String(classData.teacherId));
      }
    } catch (error: any) {
      toast.error("Không thể tải thông tin lớp học");
      navigate("/classes");
    } finally {
      setInitialLoading(false);
    }
  };

  const handleChange = (field: keyof ClassData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedTeacher) {
      toast.error("Vui lòng chọn giảng viên");
      return;
    }

    const classData = {
      className: formData.className!,
      classCode: formData.classCode!,
      subject: formData.subject!,
      teacherId: Number(selectedTeacher),
      semester: formData.semester!,
      academicYear: formData.academicYear!,
      room: formData.room!,
      schedule: formData.schedule!,
      maxStudents: Number(formData.maxStudents),
      description: formData.description!,
    };

    try {
      setLoading(true);
      if (isEditMode) {
        await classAPI.update(id!, classData);
        toast.success("Cập nhật lớp học thành công!");
      } else {
        await classAPI.create(classData);
        toast.success("Tạo lớp học thành công!");
      }
      navigate("/classes");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
          `Không thể ${isEditMode ? "cập nhật" : "tạo"} lớp học`,
      );
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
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
          <p className="glass-text">Đang tải thông tin lớp học...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Page Header */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100/60 to-purple-100/60 flex items-center justify-center backdrop-blur-md">
            <AcademicCapIcon className="w-7 h-7 text-blue-500" />
          </div>
          <div>
            <h1 className="text-3xl font-bold glass-heading">
              {isEditMode ? "Chỉnh Sửa Lớp Học" : "Tạo Lớp Học Mới"}
            </h1>
            <p className="glass-text-muted mt-1">
              {isEditMode
                ? "Cập nhật thông tin lớp học"
                : "Điền thông tin để tạo lớp học mới"}
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="glass-card p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Thông tin cơ bản */}
          <div>
            <h3 className="text-lg font-semibold glass-heading mb-4 flex items-center gap-2">
              <BookOpenIcon className="w-5 h-5 text-purple-500" />
              Thông tin cơ bản
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tên lớp học */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Tên lớp học <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.className}
                  onChange={(e) => handleChange("className", e.target.value)}
                  placeholder="VD: Lập trình Web"
                  className="glass-input w-full focus-ring"
                />
              </div>

              {/* Mã lớp */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Mã lớp <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.classCode}
                  onChange={(e) => handleChange("classCode", e.target.value)}
                  placeholder="VD: CS101"
                  className="glass-input w-full focus-ring"
                />
              </div>
            </div>
          </div>

          {/* Môn học và Giảng viên */}
          <div>
            <h3 className="text-lg font-semibold glass-heading mb-4 flex items-center gap-2">
              <UserGroupIcon className="w-5 h-5 text-purple-500" />
              Giảng viên và môn học
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Môn học */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Môn học <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  placeholder="VD: Lập trình hướng đối tượng"
                  className="glass-input w-full focus-ring"
                />
              </div>

              {/* Giảng viên */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Giảng viên <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  className="glass-input w-full focus-ring"
                >
                  <option value="">Chọn giảng viên</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={String(teacher.id)}>
                      {teacher.user?.fullName || teacher.teacherCode}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Học kỳ và năm học */}
          <div>
            <h3 className="text-lg font-semibold glass-heading mb-4 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-green-600" />
              Thời gian
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Học kỳ */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Học kỳ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.semester}
                  onChange={(e) => handleChange("semester", e.target.value)}
                  placeholder="VD: HK1, HK2"
                  className="glass-input w-full focus-ring"
                />
              </div>

              {/* Năm học */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Năm học <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.academicYear}
                  onChange={(e) => handleChange("academicYear", e.target.value)}
                  placeholder="VD: 2024-2025"
                  className="glass-input w-full focus-ring"
                />
              </div>
            </div>
          </div>

          {/* Phòng học và lịch học */}
          <div>
            <h3 className="text-lg font-semibold glass-heading mb-4 flex items-center gap-2">
              <MapPinIcon className="w-5 h-5 text-orange-400" />
              Địa điểm và lịch trình
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Phòng học */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Phòng học
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2">
                    <MapPinIcon className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.room}
                    onChange={(e) => handleChange("room", e.target.value)}
                    placeholder="VD: A101"
                    className="glass-input w-full pl-12 focus-ring"
                  />
                </div>
              </div>

              {/* Lịch học */}
              <div>
                <label className="block glass-text text-sm font-medium mb-2">
                  Lịch học
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2">
                    <ClockIcon className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.schedule}
                    onChange={(e) => handleChange("schedule", e.target.value)}
                    placeholder="VD: Thứ 2, 7h-9h"
                    className="glass-input w-full pl-12 focus-ring"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sĩ số và mô tả */}
          <div className="space-y-4">
            {/* Sĩ số tối đa */}
            <div>
              <label className="block glass-text text-sm font-medium mb-2">
                Sĩ số tối đa <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <UserGroupIcon className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.maxStudents}
                  onChange={(e) =>
                    handleChange("maxStudents", parseInt(e.target.value))
                  }
                  placeholder="VD: 40"
                  className="glass-input w-full pl-12 focus-ring"
                />
              </div>
            </div>

            {/* Mô tả */}
            <div>
              <label className="block glass-text text-sm font-medium mb-2">
                Mô tả
              </label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Mô tả về lớp học..."
                className="glass-input w-full focus-ring resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-6 border-t border-purple-100/50">
            <button
              type="button"
              onClick={() => navigate("/classes")}
              disabled={loading}
              className="glass-button-secondary px-6 py-2.5"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="glass-button-primary px-6 py-2.5 min-w-[140px]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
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
                  {isEditMode ? "Đang cập nhật..." : "Đang tạo..."}
                </span>
              ) : isEditMode ? (
                "Cập nhật"
              ) : (
                "Tạo lớp học"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
