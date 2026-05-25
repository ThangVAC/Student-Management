import { useEffect, useRef, useState } from "react";
import { Card, Button, Input } from "@heroui/react";
import {
  MagnifyingGlassIcon,
  AcademicCapIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { LoadingState, EmptyState, PageHeader } from "../components/common";
import { enrollmentAPI } from "../services/api";

interface AvailableClass {
  id: number;
  className: string;
  classCode: string;
  teacherName: string;
  schedule: string;
  room: string;
  maxStudents: number;
  currentStudents: number;
  semester: string;
  isRegistered: boolean;
  isPending: boolean;
}

export default function RegisterClassPage() {
  const [classes, setClasses] = useState<AvailableClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadAvailableClasses();
  }, []);

  const loadAvailableClasses = async () => {
    try {
      setLoading(true);
      const response = await enrollmentAPI.getAvailableClasses();
      setClasses(response.data.classes || []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi tải danh sách lớp học");
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterClass = async (classId: number) => {
    try {
      await enrollmentAPI.registerClass(classId);
      toast.success("Đăng ký lớp học thành công! Chờ giảng viên duyệt.");
      loadAvailableClasses();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi đăng ký lớp học");
    }
  };

  const filteredClasses = classes.filter(
    (classItem) =>
      classItem.className?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      classItem.classCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      classItem.teacherName?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (loading) return <LoadingState />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Đăng Ký Lớp Học" />

      {/* Search */}
      <Card className="glass-card">
        <Card.Content className="p-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Tìm kiếm theo tên lớp, mã lớp, giảng viên..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button variant="secondary">
              <MagnifyingGlassIcon className="h-5 w-5" />
            </Button>
          </div>
        </Card.Content>
      </Card>

      {/* Classes List */}
      {filteredClasses.length === 0 ? (
        <EmptyState
          icon={AcademicCapIcon}
          title="Không tìm thấy lớp học"
          description="Không có lớp học nào phù hợp với tìm kiếm của bạn"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredClasses.map((classItem) => {
            const isFull = classItem.currentStudents >= classItem.maxStudents;

            return (
              <Card key={classItem.id} className="glass-card">
                <Card.Content className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-start gap-4">
                        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-lg">
                          <AcademicCapIcon className="h-8 w-8 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-indigo-900">
                            {classItem.className}
                          </h3>
                          <p className="text-sm text-gray-500 mt-1">
                            Mã lớp: {classItem.classCode} | {classItem.semester}
                          </p>

                          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">Giảng viên:</span>
                              <p className="font-medium text-indigo-900">
                                {classItem.teacherName}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Lịch học:</span>
                              <p className="font-medium text-indigo-900">
                                {classItem.schedule}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Phòng học:</span>
                              <p className="font-medium text-indigo-900">
                                {classItem.room}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Sĩ số:</span>
                              <p className="font-medium text-indigo-900">
                                {classItem.currentStudents}/
                                {classItem.maxStudents} sinh viên
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="ml-4">
                      {classItem.isRegistered ? (
                        <span className="px-4 py-2 bg-green-100 text-green-800 rounded-lg text-sm font-medium">
                          Đã đăng ký
                        </span>
                      ) : classItem.isPending ? (
                        <span className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm font-medium">
                          Chờ duyệt
                        </span>
                      ) : isFull ? (
                        <span className="px-4 py-2 bg-red-100 text-red-800 rounded-lg text-sm font-medium">
                          Đã đủ
                        </span>
                      ) : (
                        <Button
                          onPress={() => handleRegisterClass(classItem.id)}
                          variant="primary"
                          className="flex items-center gap-2"
                        >
                          <UserPlusIcon className="h-5 w-5" />
                          Đăng ký
                        </Button>
                      )}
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
