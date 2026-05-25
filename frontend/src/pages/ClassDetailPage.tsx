import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, Tabs, Button, Chip, Avatar } from "@heroui/react";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableCell,
} from "../components/common/Table";
import {
  PencilIcon,
  UserPlusIcon,
  TrashIcon,
  XMarkIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { classAPI, attendanceAPI } from "../services/api";
import toast from "react-hot-toast";
import LoadingState from "../components/common/LoadingState";
import AddStudentModal from "../components/AddStudentModal";
import { useAuthStore } from "../stores/authStore";

interface ClassDetail {
  id: number;
  className: string;
  classCode: string;
  semester: string;
  academicYear?: string;
  subject?: string;
  room?: string;
  schedule?: string;
  maxStudents?: number;
  description?: string;
  teacherId?: number;
  teacher?: {
    user?: {
      id: number;
      fullName: string;
      email: string;
    };
  };
  students?: {
    id: number;
    studentCode: string;
    user?: {
      fullName: string;
      email: string;
    };
    ClassStudent?: {
      status: string;
      enrolledAt: string;
    };
  }[];
}

interface AttendanceSessionItem {
  id: number;
  sessionDate: string;
  sessionTime?: string;
  presentCount: number;
  absentCount: number;
  status: string;
}

interface SessionRecord {
  id: number;
  sessionId: number;
  studentId: number;
  status: string;
  confidenceScore?: number;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
  student?: {
    id: number;
    studentCode: string;
    user?: {
      fullName: string;
    };
  };
}

const STATUS_OPTIONS = [
  { value: "present", label: "Có mặt", color: "bg-emerald-50 text-emerald-700" },
  { value: "absent", label: "Vắng", color: "bg-red-50 text-red-700" },
  { value: "late", label: "Muộn", color: "bg-amber-50 text-amber-700" },
  { value: "excused", label: "Có phép", color: "bg-blue-50 text-blue-700" },
  { value: "left_early", label: "Về sớm", color: "bg-orange-50 text-orange-700" },
];

function getStatusLabel(status: string) {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label || status;
}

export default function ClassDetailPage() {
  const { classCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [classData, setClassData] = useState<ClassDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  // Session detail modal
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [sessionRecords, setSessionRecords] = useState<SessionRecord[]>([]);
  const [sessionRecordsLoading, setSessionRecordsLoading] = useState(false);
  const [editedStatuses, setEditedStatuses] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "admin";

  const hasFetched = useRef(false);

  useEffect(() => {
    if (!classCode) return;
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadClassDetail();
  }, [classCode]);

  useEffect(() => {
    if (classData?.id) loadSessions(String(classData.id));
  }, [classData?.id]);

  const loadClassDetail = async () => {
    try {
      const response = await classAPI.getByCode(classCode!);
      setClassData(response.data);
    } catch (error: any) {
      toast.error("Không thể tải thông tin lớp học");
      navigate("/classes");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStudent = async (studentId: number) => {
    if (!confirm("Bạn có chắc muốn xóa sinh viên này khỏi lớp?")) return;
    try {
      await classAPI.removeStudent(String(classData?.id), String(studentId));
      toast.success("Xóa sinh viên khỏi lớp thành công");
      loadClassDetail();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi xóa sinh viên");
    }
  };

  const loadSessions = async (classId: string) => {
    try {
      setSessionsLoading(true);
      const res = await attendanceAPI.getClassSessions(classId);
      setSessions(res.data.sessions || []);
    } catch (error) {
      console.error("Load sessions error", error);
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleDeleteClass = async () => {
    if (
      !confirm(
        `Bạn có chắc muốn xóa lớp "${classData?.className}"? Hành động này không thể hoàn tác.`,
      )
    ) {
      return;
    }
    try {
      await classAPI.delete(String(classData?.id));
      toast.success("Xóa lớp học thành công");
      navigate("/classes");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể xóa lớp học");
    }
  };

  const openSessionDetail = async (sessionId: number) => {
    setSelectedSessionId(sessionId);
    setSessionRecordsLoading(true);
    setEditedStatuses({});
    try {
      const res = await attendanceAPI.getSession(String(sessionId));
      setSessionRecords(res.data.session?.records || []);
    } catch (error: any) {
      toast.error("Không thể tải chi tiết buổi điểm danh");
      setSelectedSessionId(null);
    } finally {
      setSessionRecordsLoading(false);
    }
  };

  const handleStatusChange = (recordId: number, newStatus: string) => {
    setEditedStatuses((prev) => ({ ...prev, [recordId]: newStatus }));
  };

  const handleSaveChanges = async () => {
    const changes = Object.entries(editedStatuses);
    if (changes.length === 0) {
      toast("Không có thay đổi nào", { icon: "ℹ️" });
      return;
    }
    setSaving(true);
    let successCount = 0;
    for (const [recordId, status] of changes) {
      try {
        await attendanceAPI.updateRecordStatus(
          Number(recordId),
          status,
          selectedSessionId ?? undefined,
        );
        successCount++;
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || `Lỗi cập nhật record ${recordId}`,
        );
      }
    }
    if (successCount > 0) {
      toast.success(`Đã cập nhật ${successCount}/${changes.length} bản ghi`);
      if (selectedSessionId) await openSessionDetail(selectedSessionId);
      if (classData?.id) loadSessions(String(classData.id));
    }
    setSaving(false);
  };

  const hasChanges = Object.keys(editedStatuses).length > 0;

  if (loading) return <LoadingState />;
  if (!classData) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{classData.className}</h1>
          <p className="text-gray-500 mt-1">
            {classData.classCode} • {classData.semester}
            {classData.academicYear && ` • ${classData.academicYear}`}
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex items-center gap-2"
              onPress={() => navigate(`/classes/${classData.id}/edit`)}
            >
              <PencilIcon className="h-5 w-5" />
              Chỉnh sửa
            </Button>
            <Button
              variant="danger"
              className="flex items-center gap-2"
              onPress={handleDeleteClass}
            >
              <TrashIcon className="h-5 w-5" />
              Xóa lớp
            </Button>
          </div>
        )}
      </div>

      {/* Class Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <Card.Content>
            <p className="text-sm text-gray-500">Giảng viên</p>
            <p className="text-lg font-semibold mt-1">
              {classData.teacher?.user?.fullName || "Chưa phân công"}
            </p>
            {classData.teacher?.user?.email && (
              <p className="text-xs text-gray-500 mt-1">
                {classData.teacher.user.email}
              </p>
            )}
          </Card.Content>
        </Card>
        <Card>
          <Card.Content>
            <p className="text-sm text-gray-500">Môn học</p>
            <p className="text-lg font-semibold mt-1">
              {classData.subject || "Chưa có"}
            </p>
          </Card.Content>
        </Card>
        <Card>
          <Card.Content>
            <p className="text-sm text-gray-500">Số sinh viên</p>
            <p className="text-lg font-semibold mt-1">
              {classData.students?.length || 0}
              {classData.maxStudents && (
                <span className="text-sm text-gray-500 font-normal">
                  {" "}/ {classData.maxStudents}
                </span>
              )}
            </p>
          </Card.Content>
        </Card>
        <Card>
          <Card.Content>
            <p className="text-sm text-gray-500">Phòng học</p>
            <p className="text-lg font-semibold mt-1">
              {classData.room || "Chưa có"}
            </p>
            {classData.schedule && (
              <p className="text-xs text-gray-500 mt-1">{classData.schedule}</p>
            )}
          </Card.Content>
        </Card>
      </div>

      {/* Description */}
      {classData.description && (
        <Card>
          <Card.Content>
            <h3 className="font-semibold mb-2">Mô tả</h3>
            <p className="text-gray-500">{classData.description}</p>
          </Card.Content>
        </Card>
      )}

      {/* Tabs */}
      <Card>
        <Card.Content>
          <Tabs defaultSelectedKey="students">
            <Tabs.List>
              <Tabs.Tab id="students">Sinh viên</Tabs.Tab>
              <Tabs.Tab id="schedule">Lịch học</Tabs.Tab>
              <Tabs.Tab id="attendance">Điểm danh</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel id="students">
              {isAdmin && (
                <div className="flex justify-end mb-4">
                  <Button
                    variant="primary"
                    onPress={() => setIsAddStudentModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <UserPlusIcon className="h-5 w-5" />
                    Thêm sinh viên
                  </Button>
                </div>
              )}
              <Table aria-label="Danh sách sinh viên">
                <TableHeader>
                  <TableColumn>SINH VIÊN</TableColumn>
                  <TableColumn>MSSV</TableColumn>
                  <TableColumn>EMAIL</TableColumn>
                  <TableColumn>NGÀY ĐĂNG KÝ</TableColumn>
                  <TableColumn>TRẠNG THÁI</TableColumn>
                  {isAdmin && <TableColumn>THAO TÁC</TableColumn>}
                </TableHeader>
                <TableBody
                  items={classData.students || []}
                  emptyContent="Chưa có sinh viên nào"
                >
                  {(student: any) => {
                    const fullName = student.user?.fullName || "Chưa có tên";
                    const initials = fullName
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("");
                    return (
                      <>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar size="sm">
                              <Avatar.Fallback>{initials}</Avatar.Fallback>
                            </Avatar>
                            <span className="font-medium">{fullName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Chip color="accent" variant="soft" size="sm">
                            {student.studentCode || "-"}
                          </Chip>
                        </TableCell>
                        <TableCell>{student.user?.email || "-"}</TableCell>
                        <TableCell>
                          {student.ClassStudent?.enrolledAt
                            ? new Date(
                                student.ClassStudent.enrolledAt,
                              ).toLocaleDateString("vi-VN")
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Chip
                            color={
                              student.ClassStudent?.status === "active"
                                ? "success"
                                : "default"
                            }
                            variant="soft"
                            size="sm"
                          >
                            {student.ClassStudent?.status === "active"
                              ? "Đang học"
                              : "Đã hoàn thành"}
                          </Chip>
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            <div className="flex justify-center">
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                onPress={() => handleRemoveStudent(student.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </>
                    );
                  }}
                </TableBody>
              </Table>
            </Tabs.Panel>

            <Tabs.Panel id="schedule">
              <div className="space-y-2 py-2 text-gray-700">
                <div>
                  <span className="font-semibold">Thời khóa biểu:</span>{" "}
                  {classData.schedule || "Chưa cập nhật"}
                </div>
                <div>
                  <span className="font-semibold">Phòng học:</span>{" "}
                  {classData.room || "Chưa cập nhật"}
                </div>
                <div>
                  <span className="font-semibold">Học kỳ:</span>{" "}
                  {classData.semester}
                </div>
                {classData.academicYear && (
                  <div>
                    <span className="font-semibold">Năm học:</span>{" "}
                    {classData.academicYear}
                  </div>
                )}
              </div>
            </Tabs.Panel>

            <Tabs.Panel id="attendance">
              <Table aria-label="Lịch sử điểm danh">
                <TableHeader>
                  <TableColumn>NGÀY</TableColumn>
                  <TableColumn>TRẠNG THÁI</TableColumn>
                  <TableColumn>CÓ MẶT</TableColumn>
                  <TableColumn>VẮNG</TableColumn>
                  {isAdmin && <TableColumn>CHI TIẾT</TableColumn>}
                </TableHeader>
                <TableBody
                  items={sessions}
                  isLoading={sessionsLoading}
                  emptyContent="Chưa có buổi điểm danh nào"
                >
                  {(item: AttendanceSessionItem) => (
                    <>
                      <TableCell>
                        {item.sessionDate
                          ? new Date(item.sessionDate).toLocaleDateString("vi-VN")
                          : "-"}
                        {item.sessionTime ? ` • ${item.sessionTime}` : ""}
                      </TableCell>
                      <TableCell>
                        <Chip
                          color={
                            item.status === "completed"
                              ? "success"
                              : item.status === "pending"
                                ? "warning"
                                : "default"
                          }
                          variant="soft"
                          size="sm"
                        >
                          {item.status === "completed"
                            ? "Hoàn thành"
                            : item.status === "pending"
                              ? "Đang xử lý"
                              : "Khác"}
                        </Chip>
                      </TableCell>
                      <TableCell>
                        <Chip color="success" variant="soft" size="sm">
                          {item.presentCount ?? 0}
                        </Chip>
                      </TableCell>
                      <TableCell>
                        <Chip color="danger" variant="soft" size="sm">
                          {item.absentCount ?? 0}
                        </Chip>
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            onPress={() => openSessionDetail(item.id)}
                            className="flex items-center gap-1 text-indigo-600"
                          >
                            <EyeIcon className="h-4 w-4" />
                            Xem / Sửa
                          </Button>
                        </TableCell>
                      )}
                    </>
                  )}
                </TableBody>
              </Table>
            </Tabs.Panel>
          </Tabs>
        </Card.Content>
      </Card>

      {isAdmin && (
        <AddStudentModal
          isOpen={isAddStudentModalOpen}
          onClose={() => setIsAddStudentModalOpen(false)}
          classId={String(classData?.id)}
          onSuccess={loadClassDetail}
        />
      )}

      {/* ===== Session Detail Modal ===== */}
      {selectedSessionId && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => { setSelectedSessionId(null); setEditedStatuses({}); }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Chi tiết buổi điểm danh
                </h2>
                <p className="text-sm text-gray-500">
                  Session #{selectedSessionId}
                  {hasChanges && (
                    <span className="ml-2 text-amber-600 font-medium">
                      • {Object.keys(editedStatuses).length} thay đổi chưa lưu
                    </span>
                  )}
                </p>
              </div>
              <button
                onClick={() => { setSelectedSessionId(null); setEditedStatuses({}); }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <XMarkIcon className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {sessionRecordsLoading ? (
                <div className="flex justify-center py-12">
                  <LoadingState label="Đang tải danh sách..." />
                </div>
              ) : sessionRecords.length === 0 ? (
                <p className="text-center text-gray-400 py-12">
                  Không có bản ghi điểm danh nào
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-2 font-semibold text-gray-600">Mã SV</th>
                      <th className="text-left py-3 px-2 font-semibold text-gray-600">Họ tên</th>
                      <th className="text-left py-3 px-2 font-semibold text-gray-600">Trạng thái</th>
                      <th className="text-left py-3 px-2 font-semibold text-gray-600">Check-in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionRecords.map((record) => {
                      const currentStatus = editedStatuses[record.id] ?? record.status;
                      const isChanged = editedStatuses[record.id] !== undefined && editedStatuses[record.id] !== record.status;
                      return (
                        <tr
                          key={record.id}
                          className={`border-b border-gray-50 ${isChanged ? "bg-amber-50/50" : "hover:bg-gray-50"}`}
                        >
                          <td className="py-3 px-2">
                            <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                              {record.student?.studentCode || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-2 font-medium text-gray-800">
                            {record.student?.user?.fullName || "Không rõ"}
                          </td>
                          <td className="py-3 px-2">
                            {isAdmin ? (
                              <select
                                value={currentStatus}
                                onChange={(e) => handleStatusChange(record.id, e.target.value)}
                                className={`text-sm border rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-300 outline-none ${
                                  isChanged ? "border-amber-400 bg-amber-50" : "border-gray-200"
                                }`}
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                STATUS_OPTIONS.find((s) => s.value === currentStatus)?.color || "bg-gray-100 text-gray-700"
                              }`}>
                                {getStatusLabel(currentStatus)}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-gray-500 text-xs">
                            {record.checkInTime
                              ? new Date(record.checkInTime).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            {isAdmin && sessionRecords.length > 0 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                <p className="text-xs text-gray-500">
                  Tổng: {sessionRecords.length} sinh viên
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onPress={() => { setSelectedSessionId(null); setEditedStatuses({}); }}
                  >
                    Đóng
                  </Button>
                  <Button
                    variant="primary"
                    isDisabled={!hasChanges || saving}
                    onPress={handleSaveChanges}
                  >
                    {saving ? "Đang lưu..." : `Cập nhật (${Object.keys(editedStatuses).length})`}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
