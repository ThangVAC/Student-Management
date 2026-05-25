import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Card, Button, Select, Chip, Label, ListBox } from '@heroui/react';
import { Table, TableHeader, TableColumn, TableBody, TableRow, TableCell,} from '../components/common/Table';
import { CameraIcon, CheckCircleIcon, XCircleIcon, ArrowLeftIcon, TrashIcon, EyeIcon, ChevronLeftIcon, ChevronRightIcon, CalendarDaysIcon, PauseCircleIcon,
  PlayCircleIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  ArrowDownTrayIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { classAPI, attendanceAPI } from '../services/api';
import { getSocket } from '../services/socket';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import FaceVerificationInline from '../components/FaceVerificationInline';
import SessionDetailModal from '../components/SessionDetailModal';

// ---------- Types ----------

interface AttendanceSession {
  id: number;
  classId: number;
  sessionDate: string;
  sessionTime?: string;
  status: string;
  presentCount: number;
  absentCount: number;
  totalStudents?: number;
}

interface VerifiedStudent {
  userId: string;
  studentId?: number;
  studentCode?: string;
  name: string;
  confidence: number;
  time: string;
  isLate?: boolean;
}

interface CheckoutStudent {
  studentId: number;
  studentCode?: string;
  name: string;
  checkOutTime: string;
  durationMinutes: number;
  confidenceScore?: number | null;
  isManual?: boolean;
}

interface AttendanceSocketPayload {
  sessionId: number | string;
  userId: string;
  studentId?: number;
  studentCode?: string;
  name: string;
  confidence?: number | null;
  time: string;
}

type AttendanceMode = 'none' | 'individual' | 'checkout';
type FilterMode = 'day' | 'week' | 'month';
type StatusFilterType = 'all' | 'completed' | 'pending';

// ---------- Helpers ----------

function getWeekRange(date: Date): { start: Date; end: Date } {
  const d = new Date(date);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function getMonthRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
    23,
    59,
    59,
    999,
  );
  return { start, end };
}

function formatDateVN(date: Date): string {
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const ITEMS_PER_PAGE = 10;

// ---------- Component ----------

export default function AttendancePage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedClassName, setSelectedClassName] = useState('');
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [attendanceMode, setAttendanceMode] = useState<AttendanceMode>('none');
  const [verifiedStudents, setVerifiedStudents] = useState<VerifiedStudent[]>(
    [],
  );
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(
    null,
  );
  const [filterMode, setFilterMode] = useState<FilterMode>('month');
  const [filterDate, setFilterDate] = useState<Date>(new Date());
  const [isRealtimeActive, setIsRealtimeActive] = useState(true);
  const [isLateMode, setIsLateMode] = useState(false);
  const [checkoutStudents, setCheckoutStudents] = useState<CheckoutStudent[]>([]);
  const [checkingOutManually, setCheckingOutManually] = useState<number | null>(null);
  // Danh sách sinh viên đã check-in (để hiển thị cho checkout thủ công)
  const [checkedInStudents, setCheckedInStudents] = useState<{ studentId: number; studentCode: string; name: string; checkInTime?: string }[]>([]);

  // New features state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSessions, setSelectedSessions] = useState<Set<number>>(
    new Set(),
  );
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const hasFetched = useRef(false);

  // ---------- Data Loading ----------

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadClasses();
  }, []);

  useEffect(() => {
    if ((attendanceMode !== 'individual' && attendanceMode !== 'checkout') || !currentSessionId) return;

    const socket = getSocket();
    socket.emit('attendance:join', { sessionId: currentSessionId });

    const handleRecognized = (payload: AttendanceSocketPayload) => {
      if (Number(payload.sessionId) !== currentSessionId) return;

      setVerifiedStudents((prev) => {
        if (prev.some((student) => student.userId === payload.userId)) {
          return prev;
        }

        const time = payload.time
          ? new Date(payload.time).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : new Date().toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

        return [
          ...prev,
          {
            userId: payload.userId,
            studentId: payload.studentId,
            studentCode: payload.studentCode,
            name: payload.name,
            confidence: payload.confidence ?? 0,
            time,
          },
        ];
      });
    };

    socket.on('attendance:recognized', handleRecognized);

    // Checkout socket listener
    const handleCheckout = (payload: {
      sessionId: number | string;
      studentId: number;
      studentCode?: string;
      name: string;
      checkOutTime: string;
      durationMinutes: number;
      confidenceScore?: number | null;
    }) => {
      if (Number(payload.sessionId) !== currentSessionId) return;
      setCheckoutStudents((prev) => {
        if (prev.some((s) => s.studentId === payload.studentId)) return prev;
        return [
          ...prev,
          {
            studentId: payload.studentId,
            studentCode: payload.studentCode,
            name: payload.name,
            checkOutTime: new Date(payload.checkOutTime).toLocaleTimeString('vi-VN', {
              hour: '2-digit', minute: '2-digit', second: '2-digit',
            }),
            durationMinutes: payload.durationMinutes,
            confidenceScore: payload.confidenceScore,
          },
        ];
      });
    };

    socket.on('attendance:checkout', handleCheckout);

    return () => {
      socket.emit('attendance:leave', { sessionId: currentSessionId });
      socket.off('attendance:recognized', handleRecognized);
      socket.off('attendance:checkout', handleCheckout);
    };
  }, [attendanceMode, currentSessionId]);

  const loadClasses = async () => {
    try {
      const response = await classAPI.getAll();
      setClasses(response.data.classes || []);
    } catch {
      toast.error('Không thể tải danh sách lớp học');
    }
  };

  const loadSessions = useCallback(async (classId: string) => {
    setLoading(true);
    try {
      const res = await attendanceAPI.getClassSessions(classId);
      setSessions(res.data.sessions || []);
    } catch {
      toast.error('Không thể tải lịch sử điểm danh');
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------- Filtering ----------

  const timeFilteredSessions = useMemo(() => {
    if (!sessions.length) return [];
    return sessions.filter((s) => {
      if (!s.sessionDate) return false;
      const sessionDate = new Date(s.sessionDate);
      sessionDate.setHours(0, 0, 0, 0);

      if (filterMode === 'day') {
        const target = new Date(filterDate);
        target.setHours(0, 0, 0, 0);
        return sessionDate.getTime() === target.getTime();
      } else if (filterMode === 'week') {
        const { start, end } = getWeekRange(filterDate);
        return sessionDate >= start && sessionDate <= end;
      } else {
        const { start, end } = getMonthRange(filterDate);
        return sessionDate >= start && sessionDate <= end;
      }
    });
  }, [sessions, filterMode, filterDate]);

  const filteredSessions = useMemo(() => {
    let result = timeFilteredSessions;

    if (statusFilter !== 'all') {
      result = result.filter((s) => s.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((s) => {
        const dateStr = s.sessionDate
          ? new Date(s.sessionDate).toLocaleDateString('vi-VN')
          : '';
        return (
          dateStr.includes(q) ||
          s.id.toString().includes(q) ||
          (s.sessionTime || '').includes(q)
        );
      });
    }

    return result;
  }, [timeFilteredSessions, statusFilter, searchQuery]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredSessions.length / ITEMS_PER_PAGE),
  );
  const paginatedSessions = filteredSessions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery, filterMode, filterDate]);

  // Summary stats
  const totalStudentCount = useMemo(() => {
    if (!filteredSessions.length) return 0;
    const latest = filteredSessions.find((s) => s.totalStudents);
    return latest?.totalStudents || 0;
  }, [filteredSessions]);

  const totalPresent = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + (s.presentCount || 0), 0),
    [filteredSessions],
  );

  const totalAbsent = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + (s.absentCount || 0), 0),
    [filteredSessions],
  );

  const filterLabel = useMemo(() => {
    if (filterMode === 'day') {
      return formatDateVN(filterDate);
    } else if (filterMode === 'week') {
      const { start, end } = getWeekRange(filterDate);
      return `${formatDateVN(start)} – ${formatDateVN(end)}`;
    } else {
      return filterDate.toLocaleDateString('vi-VN', {
        month: 'long',
        year: 'numeric',
      });
    }
  }, [filterMode, filterDate]);

  const navigateFilter = (direction: -1 | 1) => {
    setFilterDate((prev) => {
      const d = new Date(prev);
      if (filterMode === 'day') d.setDate(d.getDate() + direction);
      else if (filterMode === 'week') d.setDate(d.getDate() + direction * 7);
      else d.setMonth(d.getMonth() + direction);
      return d;
    });
  };

  // ---------- Handlers ----------

  const handleClassChange = (value: string) => {
    setSelectedClass(value);
    const selectedCls = classes.find((c) => c.id.toString() === value);
    if (selectedCls) {
      setSelectedClassName(
        `${selectedCls.className} - ${selectedCls.classCode}`,
      );
    }
    if (value) loadSessions(value);
    setSelectedSessions(new Set());
    setCurrentPage(1);
  };

  const createSession = async (): Promise<number | null> => {
    const classIdNumber = Number(selectedClass);
    if (!classIdNumber) {
      toast.error('Mã lớp không hợp lệ');
      return null;
    }
    try {
      const now = new Date();
      const sessionPayload = {
        classId: classIdNumber,
        sessionDate: now.toISOString().split('T')[0],
        sessionTime: now.toTimeString().slice(0, 5),
        sessionName: `Điểm danh ${selectedClassName || ''}`.trim(),
        notes: '',
      };

      const res = await attendanceAPI.createSession(sessionPayload);
      const sessionId = res.data?.session?.id;
      if (!sessionId) {
        toast.error('Không lấy được mã buổi điểm danh');
        return null;
      }
      return sessionId;
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Không thể tạo buổi điểm danh',
      );
      return null;
    }
  };

  const handleStartAttendance = async () => {
    if (!selectedClass) {
      toast.error('Vui lòng chọn lớp học trước');
      return;
    }
    if (!currentSessionId) {
      const sessionId = await createSession();
      if (!sessionId) return;
      setCurrentSessionId(sessionId);
    }
    setIsLateMode(false);
    setIsRealtimeActive(true);
    setAttendanceMode('individual');
    setVerifiedStudents([]);
    setCheckoutStudents([]);
  };

  const handleReAttendance = (sessionId: number) => {
    setCurrentSessionId(sessionId);
    setIsLateMode(true);
    setIsRealtimeActive(true);
    setAttendanceMode('individual');
    setVerifiedStudents([]);
  };

  const handleFaceVerified = async (verified: boolean, userData?: any) => {
    if (!verified || !userData || !currentSessionId) return;

    const alreadyVerified = verifiedStudents.some(
      (s) => s.userId === userData.user_id,
    );
    if (alreadyVerified) return;

    try {
      await attendanceAPI.recordFaceAttendance(
        currentSessionId.toString(),
        userData.user_id,
        userData.confidence,
        isLateMode,
      );

      const now = new Date();
      setVerifiedStudents((prev) => {
        if (prev.some((student) => student.userId === userData.user_id))
          return prev;
        return [
          ...prev,
          {
            userId: userData.user_id,
            name: userData.name,
            confidence: userData.confidence,
            isLate: isLateMode,
            time: now.toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          },
        ];
      });

      toast.success(
        isLateMode
          ? `Điểm danh muộn: ${userData.name}`
          : `Đã điểm danh cho ${userData.name}`,
      );
    } catch (error: any) {
      if (error.response?.status === 409) return;
      toast.error(
        error.response?.data?.message || 'Lỗi khi ghi nhận điểm danh',
      );
    }
  };

  const handleEndIndividualAttendance = async () => {
    if (currentSessionId && !isLateMode) {
      try {
        await attendanceAPI.completeSession(currentSessionId.toString());
        toast.success('Đã kết thúc và lưu buổi điểm danh');
      } catch (error: any) {
        toast.error(
          error.response?.data?.message ||
            'Lỗi khi kết thúc buổi điểm danh',
        );
      }
    } else if (isLateMode) {
      toast.success('Đã lưu điểm danh muộn');
    }
    setAttendanceMode('none');
    setVerifiedStudents([]);
    setCheckoutStudents([]);
    setCheckedInStudents([]);
    setCurrentSessionId(null);
    setIsLateMode(false);
    setIsRealtimeActive(true);
    if (selectedClass) loadSessions(selectedClass);
  };

  // Bắt đầu chế độ checkout từ session đã hoàn thành
  const handleStartCheckout = async (sessionId: number) => {
    setCurrentSessionId(sessionId);
    setCheckoutStudents([]);
    // Lấy danh sách sinh viên đã check-in từ session
    try {
      const res = await attendanceAPI.getSession(sessionId.toString());
      const records = res.data.session?.records || [];
      const checkedIn = records
        .filter((r: any) => r.status === 'present' || r.status === 'late')
        .map((r: any) => ({
          studentId: r.student?.id || r.studentId,
          studentCode: r.student?.studentCode || '',
          name: r.student?.user?.fullName || '',
          checkInTime: r.checkInTime,
          alreadyCheckedOut: !!r.checkOutTime,
        }));
      setCheckedInStudents(checkedIn);
    } catch {
      toast.error('Không thể tải danh sách sinh viên');
    }
    setIsRealtimeActive(true);
    setAttendanceMode('checkout');
  };

  // Handler khi face verification nhận diện được trong checkout mode
  const handleCheckoutFaceVerified = async (verified: boolean, userData?: any) => {
    if (!verified || !userData || !currentSessionId) return;
    const alreadyDone = checkoutStudents.some((s) => s.name === userData.name);
    if (alreadyDone) return;
    try {
      await attendanceAPI.checkoutFace(
        currentSessionId.toString(),
        userData.user_id,
        userData.confidence,
      );
      // Socket sẽ tự cập nhật checkoutStudents qua event attendance:checkout
      toast.success(`Check-out: ${userData.name}`);
    } catch (error: any) {
      if (error.response?.status === 409) return;
      if (error.response?.status === 400) {
        toast.error(error.response?.data?.message || 'Sinh viên chưa check-in');
        return;
      }
      toast.error(error.response?.data?.message || 'Lỗi khi check-out');
    }
  };

  // Check-out thủ công 1 sinh viên
  const handleManualCheckoutStudent = async (studentId: number) => {
    if (!currentSessionId) return;
    setCheckingOutManually(studentId);
    try {
      await attendanceAPI.manualCheckout(
        currentSessionId.toString(),
        [{ studentId }],
      );
      // Lấy thời gian hiện tại để cập nhật UI ngay (socket cũng sẽ cập nhật)
      const now = new Date();
      const student = checkedInStudents.find((s) => s.studentId === studentId);
      if (student) {
        const checkIn = student.checkInTime ? new Date(student.checkInTime) : now;
        const dur = Math.round((now.getTime() - checkIn.getTime()) / 60000);
        setCheckoutStudents((prev) => {
          if (prev.some((s) => s.studentId === studentId)) return prev;
          return [...prev, {
            studentId,
            studentCode: student.studentCode,
            name: student.name,
            checkOutTime: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            durationMinutes: dur,
            isManual: true,
          }];
        });
        toast.success(`Đã check-out: ${student.name}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Lỗi khi check-out thủ công');
    } finally {
      setCheckingOutManually(null);
    }
  };

  const handleEndCheckout = () => {
    setAttendanceMode('none');
    setCheckoutStudents([]);
    setCheckedInStudents([]);
    setCurrentSessionId(null);
    setIsRealtimeActive(true);
    if (selectedClass) loadSessions(selectedClass);
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (!confirmBulkDelete) {
      setConfirmBulkDelete(true);
      return;
    }
    setBulkDeleting(true);
    try {
      const ids = Array.from(selectedSessions);
      await Promise.all(
        ids.map((id) => attendanceAPI.deleteSession(id.toString())),
      );
      toast.success(`Đã xóa ${ids.length} buổi điểm danh`);
      setSelectedSessions(new Set());
      setConfirmBulkDelete(false);
      if (selectedClass) loadSessions(selectedClass);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Lỗi khi xóa');
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSessionSelect = (id: number) => {
    setSelectedSessions((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setConfirmBulkDelete(false);
  };

  const toggleSelectAll = () => {
    if (selectedSessions.size === paginatedSessions.length) {
      setSelectedSessions(new Set());
    } else {
      setSelectedSessions(new Set(paginatedSessions.map((s) => s.id)));
    }
    setConfirmBulkDelete(false);
  };

  // Export
  const exportData = (format: 'csv' | 'excel') => {
    if (!filteredSessions.length) {
      toast.error('Không có dữ liệu để xuất');
      return;
    }

    const headers = [
      'ID',
      'Ngày',
      'Giờ',
      'Trạng thái',
      'Có mặt',
      'Vắng mặt',
    ];
    const rows = filteredSessions.map((s) => [
      s.id.toString(),
      s.sessionDate
        ? new Date(s.sessionDate).toLocaleDateString('vi-VN')
        : '-',
      s.sessionTime || '-',
      s.status === 'completed'
        ? 'Hoàn thành'
        : s.status === 'pending'
          ? 'Đang xử lý'
          : s.status,
      (s.presentCount ?? 0).toString(),
      (s.absentCount ?? 0).toString(),
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], {
      type:
        format === 'excel'
          ? 'application/vnd.ms-excel;charset=utf-8'
          : 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `diem-danh-${selectedClassName || 'all'}-${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xls' : 'csv'}`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất file ${format.toUpperCase()}`);
  };

  const hasActiveFilters =
    statusFilter !== 'all' || searchQuery.trim() !== '';

  // ---------- Render ----------

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Điểm danh"
        subtitle="Sử dụng AI nhận diện khuôn mặt để điểm danh tự động"
        action={
          attendanceMode === 'none'
            ? {
                label: 'Bắt đầu điểm danh',
                icon: <CameraIcon className="h-5 w-5" />,
                onPress: handleStartAttendance,
              }
            : undefined
        }
      />

      {/* ===== Individual Attendance Mode ===== */}
      {attendanceMode === 'individual' && currentSessionId && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera + FaceVerificationInline */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={handleEndIndividualAttendance}
                    >
                      <ArrowLeftIcon className="h-4 w-4" />
                    </Button>
                    <div>
                      <div className="flex items-center gap-2">
                        <Card.Title>
                          {isLateMode
                            ? 'Điểm danh muộn'
                            : 'Điểm danh cá nhân'}
                        </Card.Title>
                        {isLateMode && (
                          <Chip color="warning" variant="soft" size="sm">
                            <ClockIcon className="h-3 w-3 inline mr-1" />
                            Muộn
                          </Chip>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        Lớp: {selectedClassName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => setIsRealtimeActive((v) => !v)}
                    >
                      {isRealtimeActive ? (
                        <>
                          <PauseCircleIcon className="h-4 w-4 text-yellow-500" />
                          <span className="text-xs text-yellow-600 ml-1">
                            Tạm dừng
                          </span>
                        </>
                      ) : (
                        <>
                          <PlayCircleIcon className="h-4 w-4 text-green-500" />
                          <span className="text-xs text-green-600 ml-1">
                            Bật lại
                          </span>
                        </>
                      )}
                    </Button>
                    <Chip color="accent" variant="soft" size="sm">
                      Phiên #{currentSessionId}
                    </Chip>
                  </div>
                </div>
              </Card.Header>
              <Card.Content>
                <FaceVerificationInline
                  onVerified={handleFaceVerified}
                  continueAfterSuccess
                  autoVerify={isRealtimeActive}
                  verifyIntervalMs={2000}
                  cooldownMs={3500}
                  dedupeWindowMs={15000}
                />
              </Card.Content>
            </Card>
          </div>

          {/* Verified Students List */}
          <div className="space-y-4">
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between w-full">
                  <Card.Title>
                    {isLateMode ? 'Điểm danh muộn' : 'Đã điểm danh'}
                  </Card.Title>
                  <Chip
                    color={isLateMode ? 'warning' : 'success'}
                    variant="soft"
                    size="sm"
                  >
                    {verifiedStudents.length} sinh viên
                  </Chip>
                </div>
              </Card.Header>
              <Card.Content>
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {verifiedStudents.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-8">
                      Chưa có sinh viên nào điểm danh
                    </p>
                  ) : (
                    verifiedStudents.map((student, index) => (
                      <div
                        key={student.userId}
                        className={`flex items-center gap-3 p-3 rounded-lg border ${student.isLate ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'}`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${student.isLate ? 'bg-yellow-500' : 'bg-green-500'}`}
                        >
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-800 truncate">
                              {student.name}
                            </p>
                            {student.isLate && (
                              <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                                Muộn
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            {student.studentCode && (
                              <span className="font-mono mr-1">
                                {student.studentCode} ·
                              </span>
                            )}
                            {student.time} •{' '}
                            {(student.confidence * 100).toFixed(1)}%
                          </p>
                        </div>
                        {student.isLate ? (
                          <ClockIcon className="h-5 w-5 text-yellow-500 shrink-0" />
                        ) : (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 shrink-0" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </Card.Content>
            </Card>

            <Button
              variant="primary"
              className="w-full"
              onPress={handleEndIndividualAttendance}
            >
              Kết thúc điểm danh
            </Button>
          </div>
        </div>
      )}

      {/* ===== Checkout Mode ===== */}
      {attendanceMode === 'checkout' && currentSessionId && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera + FaceVerification */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" onPress={handleEndCheckout}>
                      <ArrowLeftIcon className="h-4 w-4" />
                    </Button>
                    <div>
                      <div className="flex items-center gap-2">
                        <Card.Title>Check-out / Xin về sớm</Card.Title>
                        <Chip color="warning" variant="soft" size="sm">
                          <ClockIcon className="h-3 w-3 inline mr-1" />
                          Checkout
                        </Chip>
                      </div>
                      <p className="text-sm text-gray-500">Lớp: {selectedClassName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => setIsRealtimeActive((v) => !v)}
                    >
                      {isRealtimeActive ? (
                        <>
                          <PauseCircleIcon className="h-4 w-4 text-yellow-500" />
                          <span className="text-xs text-yellow-600 ml-1">Tạm dừng</span>
                        </>
                      ) : (
                        <>
                          <PlayCircleIcon className="h-4 w-4 text-green-500" />
                          <span className="text-xs text-green-600 ml-1">Bật lại</span>
                        </>
                      )}
                    </Button>
                    <Chip color="accent" variant="soft" size="sm">
                      Phiên #{currentSessionId}
                    </Chip>
                  </div>
                </div>
              </Card.Header>
              <Card.Content>
                <FaceVerificationInline
                  onVerified={handleCheckoutFaceVerified}
                  continueAfterSuccess
                  autoVerify={isRealtimeActive}
                  verifyIntervalMs={2000}
                  cooldownMs={3500}
                  dedupeWindowMs={15000}
                />
              </Card.Content>
            </Card>
          </div>

          {/* Right panel: checkout list + manual */}
          <div className="space-y-4">
            {/* Checked-out list */}
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between w-full">
                  <Card.Title>Đã check-out</Card.Title>
                  <Chip color="success" variant="soft" size="sm">
                    {checkoutStudents.length} sinh viên
                  </Chip>
                </div>
              </Card.Header>
              <Card.Content>
                <div className="space-y-2 max-h-[240px] overflow-y-auto">
                  {checkoutStudents.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">
                      Chưa có sinh viên nào check-out
                    </p>
                  ) : (
                    checkoutStudents.map((s, idx) => (
                      <div
                        key={s.studentId}
                        className="flex items-center gap-3 p-3 rounded-lg bg-orange-50 border border-orange-200"
                      >
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold bg-orange-500">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium text-gray-800 truncate text-sm">{s.name}</p>
                            {s.isManual && (
                              <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">Thủ công</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            {s.studentCode && <span className="font-mono mr-1">{s.studentCode} ·</span>}
                            Ra: {s.checkOutTime} · {s.durationMinutes} phút
                          </p>
                        </div>
                        <ClockIcon className="h-4 w-4 text-orange-500 shrink-0" />
                      </div>
                    ))
                  )}
                </div>
              </Card.Content>
            </Card>

            {/* Manual checkout list */}
            <Card>
              <Card.Header>
                <Card.Title>Check-out thủ công</Card.Title>
              </Card.Header>
              <Card.Content>
                <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
                  {checkedInStudents.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">
                      Không có sinh viên đã check-in
                    </p>
                  ) : (
                    checkedInStudents.map((s: any) => {
                      const doneCheckout = checkoutStudents.some((c) => c.studentId === s.studentId);
                      return (
                        <div
                          key={s.studentId}
                          className={`flex items-center justify-between p-2.5 rounded-lg border ${
                            doneCheckout || s.alreadyCheckedOut
                              ? 'bg-gray-50 border-gray-100 opacity-60'
                              : 'bg-white border-gray-200 hover:border-orange-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-800 truncate">{s.name}</p>
                            <p className="text-xs text-gray-400 font-mono">{s.studentCode}</p>
                          </div>
                          {doneCheckout || s.alreadyCheckedOut ? (
                            <span className="text-xs text-gray-400 shrink-0">Đã ra</span>
                          ) : (
                            <button
                              onClick={() => handleManualCheckoutStudent(s.studentId)}
                              disabled={checkingOutManually === s.studentId}
                              className="text-xs font-medium text-orange-600 hover:text-orange-800 shrink-0 disabled:opacity-50"
                            >
                              {checkingOutManually === s.studentId ? 'Đang...' : 'Check-out'}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </Card.Content>
            </Card>

            <Button variant="primary" className="w-full" onPress={handleEndCheckout}>
              Kết thúc check-out
            </Button>
          </div>
        </div>
      )}

      {/* ===== Class Selection + History (non-attendance mode) ===== */}
      {attendanceMode === 'none' && (
        <>
          {/* Class Selector */}
          <div className="glass-card p-5">
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <Select
                  className="w-full"
                  placeholder="Chọn lớp để xem lịch sử điểm danh"
                  value={selectedClass}
                  onChange={(value) => handleClassChange(value as string)}
                >
                  <Label>Chọn lớp học</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {classes.map((cls) => (
                        <ListBox.Item
                          key={cls.id}
                          id={cls.id.toString()}
                          textValue={`${cls.className} - ${cls.classCode}`}
                        >
                          <div className="flex justify-between w-full">
                            <span>{cls.className}</span>
                            <span className="text-xs text-gray-400 ml-2">
                              {cls.classCode}
                            </span>
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>
              <Button
                variant="primary"
                className="shrink-0"
                onPress={handleStartAttendance}
                isDisabled={!selectedClass}
              >
                <CameraIcon className="h-5 w-5" />
                Bắt đầu điểm danh
              </Button>
            </div>
          </div>

          {/* Attendance History */}
          {selectedClass && (
            <>
              {/* Stats Cards */}
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                    <UserGroupIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">
                      Tổng buổi
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {filteredSessions.length}
                    </p>
                    {totalStudentCount > 0 && (
                      <p className="text-xs text-gray-400">
                        Sĩ số: {totalStudentCount} SV
                      </p>
                    )}
                  </div>
                </div>

                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                    <CheckCircleIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">
                      Tổng có mặt
                    </p>
                    <p className="text-2xl font-bold text-emerald-700">
                      {totalPresent}
                    </p>
                    <p className="text-xs text-gray-400">lượt điểm danh</p>
                  </div>
                </div>

                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-red-50 text-red-600">
                    <XCircleIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">
                      Tổng vắng mặt
                    </p>
                    <p className="text-2xl font-bold text-red-700">
                      {totalAbsent}
                    </p>
                    <p className="text-xs text-gray-400">lượt vắng</p>
                  </div>
                </div>
              </div>

              {/* Time Navigation + Filters */}
              <div className="glass-card p-4 space-y-4">
                {/* Top row: time filter + actions */}
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  {/* Time filter */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-lg bg-gray-100 p-0.5">
                      {(['day', 'week', 'month'] as FilterMode[]).map(
                        (mode) => (
                          <button
                            key={mode}
                            onClick={() => {
                              setFilterMode(mode);
                              setFilterDate(new Date());
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                              filterMode === mode
                                ? 'bg-white text-indigo-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                          >
                            {mode === 'day'
                              ? 'Ngày'
                              : mode === 'week'
                                ? 'Tuần'
                                : 'Tháng'}
                          </button>
                        ),
                      )}
                    </div>

                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => navigateFilter(-1)}
                        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                      >
                        <ChevronLeftIcon className="h-4 w-4" />
                      </button>
                      <span className="text-sm font-medium text-gray-700 min-w-[140px] text-center flex items-center justify-center gap-1.5">
                        <CalendarDaysIcon className="h-4 w-4 text-gray-400" />
                        {filterLabel}
                      </span>
                      <button
                        onClick={() => navigateFilter(1)}
                        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                      >
                        <ChevronRightIcon className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => setFilterDate(new Date())}
                      className="px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                    >
                      Hôm nay
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setShowFilters((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                        showFilters || hasActiveFilters
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <FunnelIcon className="h-3.5 w-3.5" />
                      Bộ lọc
                      {hasActiveFilters && (
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      )}
                    </button>

                    <button
                      onClick={() => exportData('csv')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                      CSV
                    </button>
                    <button
                      onClick={() => exportData('excel')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                      Excel
                    </button>
                  </div>
                </div>

                {/* Expanded filter panel */}
                {showFilters && (
                  <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-gray-100">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-gray-500">
                        Tìm kiếm
                      </label>
                      <div className="relative">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Tìm theo ngày, ID buổi..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="glass-input text-sm pl-9 w-full"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-gray-500">
                        Trạng thái
                      </label>
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as StatusFilterType)
                        }
                        className="glass-input text-sm"
                      >
                        <option value="all">Tất cả</option>
                        <option value="completed">Hoàn thành</option>
                        <option value="pending">Đang xử lý</option>
                      </select>
                    </div>

                    {hasActiveFilters && (
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          onClick={() => {
                            setStatusFilter('all');
                            setSearchQuery('');
                          }}
                          className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                        >
                          <XMarkIcon className="h-3.5 w-3.5" />
                          Xóa bộ lọc
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bulk delete bar */}
              {selectedSessions.size > 0 && (
                <div className="glass-card p-3 flex items-center justify-between">
                  <span className="text-sm text-gray-700">
                    Đã chọn{' '}
                    <strong className="text-indigo-600">
                      {selectedSessions.size}
                    </strong>{' '}
                    buổi điểm danh
                  </span>
                  <div className="flex items-center gap-2">
                    {confirmBulkDelete ? (
                      <>
                        <span className="text-xs text-red-600 font-medium">
                          Xác nhận xóa {selectedSessions.size} buổi?
                        </span>
                        <Button
                          size="sm"
                          variant="danger"
                          onPress={handleBulkDelete}
                          isDisabled={bulkDeleting}
                        >
                          {bulkDeleting ? 'Đang xóa...' : 'Xóa'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onPress={() => setConfirmBulkDelete(false)}
                        >
                          Hủy
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="danger-soft"
                          onPress={handleBulkDelete}
                        >
                          <TrashIcon className="h-4 w-4" />
                          Xóa đã chọn
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onPress={() => setSelectedSessions(new Set())}
                        >
                          Bỏ chọn
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Sessions Table */}
              <div className="glass-card p-0 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      Lịch sử điểm danh
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {filteredSessions.length} buổi
                      {hasActiveFilters ? ' (đã lọc)' : ''}
                      {filteredSessions.length === 0 &&
                        sessions.length > 0 &&
                        ' — Không có buổi điểm danh trong khoảng thời gian này'}
                    </p>
                  </div>
                  <Chip color="accent" variant="soft" size="sm">
                    {selectedClassName}
                  </Chip>
                </div>

                <Table aria-label="Bảng lịch sử điểm danh">
                  <TableHeader>
                    <TableColumn>
                      <input
                        type="checkbox"
                        checked={
                          paginatedSessions.length > 0 &&
                          selectedSessions.size === paginatedSessions.length
                        }
                        onChange={toggleSelectAll}
                        className="rounded border-gray-300"
                      />
                    </TableColumn>
                    <TableColumn>NGÀY</TableColumn>
                    <TableColumn>TRẠNG THÁI</TableColumn>
                    <TableColumn>CÓ MẶT</TableColumn>
                    <TableColumn>VẮNG MẶT</TableColumn>
                    <TableColumn>THAO TÁC</TableColumn>
                  </TableHeader>
                  <TableBody
                    items={paginatedSessions}
                    isLoading={loading}
                    loadingContent={
                      <div className="flex justify-center p-4">
                        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
                      </div>
                    }
                    emptyContent="Chưa có buổi điểm danh nào"
                  >
                    {(item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedSessions.has(item.id)}
                            onChange={() => toggleSessionSelect(item.id)}
                            className="rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <span className="font-medium text-gray-800">
                              {item.sessionDate
                                ? new Date(
                                    item.sessionDate,
                                  ).toLocaleDateString('vi-VN')
                                : '-'}
                            </span>
                            {item.sessionTime && (
                              <span className="text-xs text-gray-400 ml-1.5">
                                {item.sessionTime}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Chip
                            color={
                              item.status === 'completed'
                                ? 'success'
                                : item.status === 'pending'
                                  ? 'warning'
                                  : 'default'
                            }
                            variant="soft"
                            size="sm"
                          >
                            {item.status === 'completed'
                              ? 'Hoàn thành'
                              : item.status === 'pending'
                                ? 'Đang xử lý'
                                : 'Khác'}
                          </Chip>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="font-medium text-gray-800">
                              {item.presentCount ?? 0}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-red-500" />
                            <span className="font-medium text-gray-800">
                              {item.absentCount ?? 0}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onPress={() => setSelectedSessionId(item.id)}
                            >
                              <EyeIcon className="h-4 w-4" />
                              Chi tiết
                            </Button>
                            {item.status === 'completed' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onPress={() => {
                                  setSelectedClassName(
                                    classes.find(
                                      (c) =>
                                        c.id.toString() === selectedClass,
                                    )
                                      ? `${classes.find((c) => c.id.toString() === selectedClass)?.className} - ${classes.find((c) => c.id.toString() === selectedClass)?.classCode}`
                                      : selectedClassName,
                                  );
                                  handleReAttendance(item.id);
                                }}
                              >
                                <ClockIcon className="h-4 w-4 text-yellow-600" />
                                <span className="text-yellow-700">Muộn</span>
                              </Button>
                            )}
                            {item.status === 'completed' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onPress={() => {
                                  setSelectedClassName(
                                    classes.find((c) => c.id.toString() === selectedClass)
                                      ? `${classes.find((c) => c.id.toString() === selectedClass)?.className} - ${classes.find((c) => c.id.toString() === selectedClass)?.classCode}`
                                      : selectedClassName,
                                  );
                                  handleStartCheckout(item.id);
                                }}
                              >
                                <ArrowLeftIcon className="h-4 w-4 rotate-180 text-orange-500" />
                                <span className="text-orange-600">Check-out</span>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="danger-soft"
                              onPress={async () => {
                                if (
                                  !confirm(
                                    'Bạn có chắc chắn muốn xóa buổi điểm danh này?',
                                  )
                                )
                                  return;
                                try {
                                  await attendanceAPI.deleteSession(
                                    item.id.toString(),
                                  );
                                  toast.success('Đã xóa buổi điểm danh');
                                  loadSessions(selectedClass);
                                } catch (error: any) {
                                  toast.error(
                                    error.response?.data?.message ||
                                      'Lỗi khi xóa',
                                  );
                                }
                              }}
                            >
                              <TrashIcon className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                    <p className="text-xs text-gray-400">
                      Trang {currentPage} / {totalPages} ·{' '}
                      {filteredSessions.length} buổi
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={currentPage === 1}
                        className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronLeftIcon className="h-4 w-4 text-gray-600" />
                      </button>
                      {Array.from(
                        { length: Math.min(totalPages, 5) },
                        (_, i) => {
                          let page: number;
                          if (totalPages <= 5) {
                            page = i + 1;
                          } else if (currentPage <= 3) {
                            page = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            page = totalPages - 4 + i;
                          } else {
                            page = currentPage - 2 + i;
                          }
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                                page === currentPage
                                  ? 'bg-indigo-600 text-white shadow-sm'
                                  : 'text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        },
                      )}
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                        className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronRightIcon className="h-4 w-4 text-gray-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Session Detail Modal */}
      {selectedSessionId && (
        <SessionDetailModal
          sessionId={selectedSessionId}
          onClose={() => setSelectedSessionId(null)}
          onDeleted={() => {
            if (selectedClass) loadSessions(selectedClass);
          }}
        />
      )}
    </div>
  );
}
