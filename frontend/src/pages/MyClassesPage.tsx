import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Button, Chip } from "@heroui/react";
import {
  AcademicCapIcon,
  ClockIcon,
  UserGroupIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { LoadingState, EmptyState, PageHeader } from "../components/common";
import { enrollmentAPI } from "../services/api";

interface Enrollment {
  id: number;
  classId: number;
  studentId: number;
  status: "active" | "pending" | "rejected" | "dropped" | "completed";
  enrolledAt: string;
  class?: {
    id: number;
    className: string;
    classCode: string;
    semester: string;
    schedule?: string;
    room?: string;
    teacher?: {
      user?: {
        fullName: string;
      };
    };
  };
}

export default function MyClassesPage() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadMyClasses();
  }, []);

  const loadMyClasses = async () => {
    try {
      setLoading(true);
      const response = await enrollmentAPI.getMyClasses();
      setEnrollments(response.data.classes || []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi tải danh sách lớp học");
      setEnrollments([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (status: string) => {
    const configs = {
      active: { label: "Đang học", color: "success" as const },
      pending: { label: "Chờ duyệt", color: "warning" as const },
      rejected: { label: "Bị từ chối", color: "danger" as const },
      dropped: { label: "Đã bỏ", color: "default" as const },
      completed: { label: "Hoàn thành", color: "accent" as const },
    };
    return configs[status as keyof typeof configs] || configs.active;
  };

  if (loading) return <LoadingState />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Lớp Học Của Tôi" />

      {enrollments.length === 0 ? (
        <EmptyState
          icon={AcademicCapIcon}
          title="Chưa có lớp học"
          description="Bạn chưa đăng ký lớp học nào"
          action={{
            label: "Đăng Ký Lớp Học",
            onPress: () => navigate("/register-class"),
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enrollment) => {
            const classData = enrollment.class;
            if (!classData) return null;

            const statusConfig = getStatusConfig(enrollment.status);

            return (
              <Card
                key={enrollment.id}
                className="glass-card hover:shadow-lg transition-shadow"
              >
                <Card.Header className="pb-2 border-b border-gray-200/60">
                  <div className="flex justify-between items-start w-full">
                    <div className="flex-1">
                      <Card.Title className="text-lg font-bold text-indigo-900">
                        {classData.className}
                      </Card.Title>
                      <p className="text-sm text-gray-500 mt-1">
                        Mã lớp: {classData.classCode}
                      </p>
                    </div>
                    <Chip color={statusConfig.color} variant="soft" size="sm">
                      {statusConfig.label}
                    </Chip>
                  </div>
                </Card.Header>

                <Card.Content className="pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <UserGroupIcon className="h-5 w-5" />
                    <span>
                      GV:{" "}
                      {classData.teacher?.user?.fullName || "Chưa phân công"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <ClockIcon className="h-5 w-5" />
                    <span>{classData.schedule || "Chưa cập nhật"}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CalendarIcon className="h-5 w-5" />
                    <span>Phòng: {classData.room || "Chưa cập nhật"}</span>
                  </div>

                  <div className="pt-3 border-t border-gray-200/60">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">
                        Học kỳ: {classData.semester}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onPress={() =>
                          navigate(`/classes/${classData.classCode}`)
                        }
                      >
                        Chi tiết
                      </Button>
                    </div>
                  </div>
                </Card.Content>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
