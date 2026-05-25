import { useState, useEffect } from "react";
import {
  Button,
  InputGroup,
  Input,
  Checkbox,
  Avatar,
} from "@heroui/react";
import {
  XMarkIcon,
  UserPlusIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { studentAPI, classAPI } from "../services/api";

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: string;
  onSuccess: () => void;
}

interface Student {
  id: number;
  studentCode: string;
  user: {
    fullName: string;
    email: string;
  };
}

export default function AddStudentModal({
  isOpen,
  onClose,
  classId,
  onSuccess,
}: AddStudentModalProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<number>>(
    new Set(),
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadAvailableStudents();
      setSelectedStudentIds(new Set());
      setSearchTerm("");
    }
  }, [isOpen]);

  const loadAvailableStudents = async () => {
    try {
      setLoadingStudents(true);
      const response = await studentAPI.getAll();
      setStudents(response.data.students || []);
    } catch (error: any) {
      toast.error("Không thể tải danh sách sinh viên");
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const toggleStudent = (studentId: number) => {
    const newSelected = new Set(selectedStudentIds);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudentIds(newSelected);
  };

  const handleAddStudents = async () => {
    if (selectedStudentIds.size === 0) {
      toast.error("Vui lòng chọn ít nhất một sinh viên");
      return;
    }

    try {
      setLoading(true);
      const studentIdsArray = Array.from(selectedStudentIds);

      // Add students sequentially
      let successCount = 0;
      let errorCount = 0;

      for (const studentId of studentIdsArray) {
        try {
          await classAPI.addStudent(classId, String(studentId));
          successCount++;
        } catch (error: any) {
          errorCount++;
          console.error(`Failed to add student ${studentId}:`, error);
        }
      }

      if (successCount > 0) {
        toast.success(`Đã thêm ${successCount} sinh viên vào lớp thành công`);
        onSuccess();
        onClose();
        setSelectedStudentIds(new Set());
        setSearchTerm("");
      }

      if (errorCount > 0) {
        toast.error(
          `${errorCount} sinh viên không thể thêm (có thể đã có trong lớp)`,
        );
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi thêm sinh viên");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedStudentIds(new Set());
    setSearchTerm("");
    onClose();
  };

  const filteredStudents = students.filter(
    (student) =>
      student.user?.fullName
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      student.studentCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative w-full max-w-2xl bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/60 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/60">
          <h2 className="text-lg font-semibold text-gray-900">Thêm Sinh Viên Vào Lớp</h2>
          <button onClick={handleClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-4">
              {/* Search Input */}
              <div>
                <InputGroup>
                  <InputGroup.Prefix>
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                  </InputGroup.Prefix>
                  <Input
                    placeholder="Tìm kiếm theo tên, MSSV, email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    aria-label="Tìm kiếm sinh viên"
                  />
                </InputGroup>
              </div>

              {/* Student List */}
              <div className="border border-gray-200/60 rounded-lg max-h-96 overflow-y-auto">
                {loadingStudents ? (
                  <div className="p-8 text-center text-gray-500">
                    Đang tải danh sách sinh viên...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    Không tìm thấy sinh viên
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200/60">
                    {filteredStudents.map((student) => (
                      <label
                        key={student.id}
                        className="flex items-center gap-3 p-3 hover:bg-purple-50/30 cursor-pointer transition-colors"
                      >
                        <Checkbox
                          isSelected={selectedStudentIds.has(student.id)}
                          onChange={() => toggleStudent(student.id)}
                          aria-label={`Chọn ${student.user?.fullName || "sinh viên"}`}
                        />
                        <Avatar size="sm">
                          <Avatar.Fallback>
                            {(student.user?.fullName || "SV")
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .substring(0, 2)}
                          </Avatar.Fallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-indigo-900 truncate">
                            {student.user?.fullName || "Chưa có tên"}
                          </p>
                          <p className="text-sm text-gray-500 truncate">
                            {student.studentCode} •{" "}
                            {student.user?.email || "Chưa có email"}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Selection Summary */}
              {selectedStudentIds.size > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-700">
                    Đã chọn {selectedStudentIds.size} sinh viên
                  </p>
                </div>
              )}
            </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200/60">
            <Button variant="ghost" onPress={handleClose} isDisabled={loading}>
              Hủy
            </Button>
            <Button
              variant="primary"
              onPress={handleAddStudents}
              isDisabled={loading || selectedStudentIds.size === 0}
              className="flex items-center gap-2"
            >
              <UserPlusIcon className="h-5 w-5" />
              {loading
                ? "Đang thêm..."
                : `Thêm ${selectedStudentIds.size} sinh viên`}
            </Button>
        </div>
      </div>
    </div>
  );
}
