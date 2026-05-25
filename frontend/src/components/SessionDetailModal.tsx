import { useState, useEffect, useMemo } from 'react';
import { Button, Chip } from '@heroui/react';
import { Table, TableHeader, TableColumn, TableBody, TableRow, TableCell } from './common/Table';
import {
  XMarkIcon,
  CheckCircleIcon,
  XCircleIcon,
  TrashIcon,
  CalendarIcon,
  ClockIcon,
  UserGroupIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { attendanceAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import toast from 'react-hot-toast';

type StatusFilter = 'all' | 'present' | 'late' | 'absent' | 'left_early';

interface SessionDetailModalProps {
  sessionId: number;
  onClose: () => void;
  onDeleted?: () => void;
}

interface RecordData {
  id: number;
  status: string;
  checkInTime?: string;
  checkOutTime?: string;
  checkOutConfidenceScore?: number;
  durationMinutes?: number;
  confidenceScore?: number;
  detectedFacePath?: string;
  student?: {
    id: number;
    studentCode: string;
    user?: {
      id: number;
      fullName: string;
      username: string;
      email: string;
    };
  };
}

interface SessionDetail {
  id: number;
  classId: number;
  sessionDate: string;
  sessionTime?: string;
  sessionName?: string;
  status: string;
  presentCount: number;
  absentCount: number;
  totalStudents: number;
  notes?: string;
  class?: {
    id: number;
    className: string;
    classCode: string;
  };
  records?: RecordData[];
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export default function SessionDetailModal({ sessionId, onClose, onDeleted }: SessionDetailModalProps) {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<RecordData | null>(null);
  const [editedStatuses, setEditedStatuses] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSessionDetail();
  }, [sessionId]);

  const loadSessionDetail = async () => {
    setLoading(true);
    try {
      const res = await attendanceAPI.getSession(sessionId.toString());
      setSession(res.data.session || res.data);
      setEditedStatuses({});
    } catch {
      toast.error('Không thể tải chi tiết buổi điểm danh');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveChanges = async () => {
    const changes = Object.entries(editedStatuses);
    if (changes.length === 0) return;
    setSaving(true);
    let successCount = 0;
    for (const [recordId, status] of changes) {
      try {
        await attendanceAPI.updateRecordStatus(Number(recordId), status, sessionId);
        successCount++;
      } catch (error: any) {
        toast.error(error.response?.data?.message || `Lỗi cập nhật`);
      }
    }
    if (successCount > 0) {
      toast.success(`Đã cập nhật ${successCount}/${changes.length} bản ghi`);
      await loadSessionDetail();
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await attendanceAPI.deleteSession(sessionId.toString());
      toast.success('Đã xóa buổi điểm danh');
      onDeleted?.();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Lỗi khi xóa buổi điểm danh');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const exportRecords = (format: 'csv' | 'excel') => {
    if (!session || !displayedRecords.length) {
      toast.error('Không có dữ liệu để xuất');
      return;
    }

    const headers = ['STT', 'MSSV', 'Họ tên', 'Trạng thái', 'Giờ vào', 'Giờ ra', 'Thời gian (phút)', 'Độ chính xác'];
    const rows = displayedRecords.map((r, i) => [
      (i + 1).toString(),
      r.student?.studentCode || r.student?.user?.username || '-',
      r.student?.user?.fullName || '-',
      r.status === 'present' ? 'Có mặt' : r.status === 'late' ? 'Muộn' : r.status === 'left_early' ? 'Về sớm' : 'Vắng mặt',
      r.checkInTime
        ? new Date(r.checkInTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : '-',
      r.checkOutTime
        ? new Date(r.checkOutTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : '-',
      r.durationMinutes != null ? r.durationMinutes.toString() : '-',
      r.confidenceScore ? `${(r.confidenceScore * 100).toFixed(1)}%` : '-',
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], {
      type: format === 'excel' ? 'application/vnd.ms-excel;charset=utf-8' : 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const className = session.class ? `${session.class.classCode}` : `session-${session.id}`;
    const dateStr = session.sessionDate ? new Date(session.sessionDate).toLocaleDateString('vi-VN').replace(/\//g, '-') : '';
    link.download = `diem-danh-${className}-${dateStr}.${format === 'excel' ? 'xls' : 'csv'}`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất file ${format.toUpperCase()}`);
  };

  const records = session?.records || [];
  const presentRecords = useMemo(() => records.filter(r => r.status === 'present'), [records]);
  const lateRecords = useMemo(() => records.filter(r => r.status === 'late'), [records]);
  const leftEarlyRecords = useMemo(() => records.filter(r => r.status === 'left_early'), [records]);
  const absentRecords = useMemo(() => records.filter(r => r.status === 'absent' || (r.status !== 'present' && r.status !== 'late' && r.status !== 'left_early')), [records]);

  const displayedRecords = useMemo(() => {
    let result = filterStatus === 'all'
      ? records
      : filterStatus === 'present'
        ? presentRecords
        : filterStatus === 'late'
          ? lateRecords
          : filterStatus === 'left_early'
            ? leftEarlyRecords
            : absentRecords;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((r) => {
        const code = (r.student?.studentCode || '').toLowerCase();
        const name = (r.student?.user?.fullName || '').toLowerCase();
        const username = (r.student?.user?.username || '').toLowerCase();
        return code.includes(q) || name.includes(q) || username.includes(q);
      });
    }

    return result;
  }, [records, presentRecords, lateRecords, leftEarlyRecords, absentRecords, filterStatus, searchQuery]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
        <div className="bg-white rounded-xl p-8" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-center">
            <div className="animate-spin h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full"></div>
          </div>
          <p className="mt-4 text-gray-500">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Chi tiết buổi điểm danh #{session.id}
            </h2>
            {session.class && (
              <p className="text-sm text-gray-500">
                {session.class.className} - {session.class.classCode}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-red-600 font-medium">Xác nhận xóa?</span>
                <Button size="sm" variant="danger" onPress={handleDelete} isDisabled={deleting}>
                  {deleting ? 'Đang xóa...' : 'Xóa'}
                </Button>
                <Button size="sm" variant="ghost" onPress={() => setConfirmDelete(false)}>
                  Hủy
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="danger-soft" onPress={handleDelete}>
                <TrashIcon className="h-4 w-4" />
                Xóa
              </Button>
            )}
            <Button size="sm" variant="ghost" onPress={onClose}>
              <XMarkIcon className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Session Info */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Ngày</p>
                <p className="text-sm font-medium">
                  {session.sessionDate ? new Date(session.sessionDate).toLocaleDateString('vi-VN') : '-'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Giờ</p>
                <p className="text-sm font-medium">{session.sessionTime || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <UserGroupIcon className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Sĩ số</p>
                <p className="text-sm font-medium">{session.totalStudents || records.length} sinh viên</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500">Trạng thái</p>
              <Chip
                color={session.status === 'completed' ? 'success' : session.status === 'pending' ? 'warning' : 'default'}
                variant="soft"
                size="sm"
              >
                {session.status === 'completed' ? 'Hoàn thành' : session.status === 'pending' ? 'Đang xử lý' : session.status}
              </Chip>
            </div>
          </div>

          {/* Summary stats */}
          <div className="flex items-center gap-6 mt-3 pt-3 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="h-5 w-5 text-green-500" />
              <span className="text-sm font-medium text-green-700">
                Có mặt: {presentRecords.length}
              </span>
            </div>
            {lateRecords.length > 0 && (
              <div className="flex items-center gap-2">
                <ClockIcon className="h-5 w-5 text-yellow-500" />
                <span className="text-sm font-medium text-yellow-700">
                  Muộn: {lateRecords.length}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <XCircleIcon className="h-5 w-5 text-red-500" />
              <span className="text-sm font-medium text-red-700">
                Vắng mặt: {absentRecords.length}
              </span>
            </div>
            {leftEarlyRecords.length > 0 && (
              <div className="flex items-center gap-2">
                <ClockIcon className="h-5 w-5 text-orange-500" />
                <span className="text-sm font-medium text-orange-700">
                  Về sớm: {leftEarlyRecords.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Records Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {records.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <UserGroupIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Chưa có dữ liệu điểm danh</p>
            </div>
          ) : (
            <>
              {/* Filter tabs + Search + Export */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg w-fit">
                  {([
                    { key: 'all', label: `Tất cả (${records.length})` },
                    { key: 'present', label: `Có mặt (${presentRecords.length})` },
                    { key: 'late', label: `Muộn (${lateRecords.length})` },
                    { key: 'left_early', label: `Về sớm (${leftEarlyRecords.length})` },
                    { key: 'absent', label: `Vắng (${absentRecords.length})` },
                  ] as { key: StatusFilter; label: string }[]).map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setFilterStatus(tab.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                        filterStatus === tab.key
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {/* Search */}
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Tìm SV..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-300 w-40"
                    />
                  </div>

                  {/* Export buttons */}
                  <button
                    onClick={() => exportRecords('csv')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                  >
                    <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                    CSV
                  </button>
                  <button
                    onClick={() => exportRecords('excel')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                  >
                    <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                    Excel
                  </button>
                </div>
              </div>

              {searchQuery.trim() && (
                <p className="text-xs text-gray-400 mb-2">
                  Tìm thấy {displayedRecords.length} kết quả cho &ldquo;{searchQuery}&rdquo;
                </p>
              )}

              <Table aria-label="Chi tiết điểm danh">
                <TableHeader>
                  <TableColumn>STT</TableColumn>
                  <TableColumn>MÃ SV</TableColumn>
                  <TableColumn>HỌ TÊN</TableColumn>
                  <TableColumn>TRẠNG THÁI</TableColumn>
                  <TableColumn>GIỜ VÀO</TableColumn>
                  <TableColumn>GIỜ RA</TableColumn>
                  <TableColumn>THỜI GIAN</TableColumn>
                  <TableColumn>ĐỘ CHÍNH XÁC</TableColumn>
                  <TableColumn>HÀNH ĐỘNG</TableColumn>
                </TableHeader>
                <TableBody items={displayedRecords} emptyContent="Không tìm thấy sinh viên">
                  {(record) => (
                    <TableRow key={record.id}>
                      <TableCell>{displayedRecords.indexOf(record) + 1}</TableCell>
                      <TableCell>
                        <span className="font-mono text-sm">
                          {record.student?.studentCode || record.student?.user?.username || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {record.student?.user?.fullName || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {isAdmin ? (
                          <select
                            value={editedStatuses[record.id] ?? record.status}
                            onChange={(e) => setEditedStatuses((prev) => ({ ...prev, [record.id]: e.target.value }))}
                            className={`text-xs border rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-300 ${
                              editedStatuses[record.id] && editedStatuses[record.id] !== record.status
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-gray-200'
                            }`}
                          >
                            <option value="present">Có mặt</option>
                            <option value="absent">Vắng mặt</option>
                            <option value="late">Muộn</option>
                            <option value="excused">Có phép</option>
                            <option value="left_early">Về sớm</option>
                          </select>
                        ) : record.status === 'present' ? (
                          <Chip color="success" variant="soft" size="sm">
                            <CheckCircleIcon className="h-3.5 w-3.5 inline mr-1" />
                            Có mặt
                          </Chip>
                        ) : record.status === 'late' ? (
                          <Chip color="warning" variant="soft" size="sm">
                            <ClockIcon className="h-3.5 w-3.5 inline mr-1" />
                            Muộn
                          </Chip>
                        ) : record.status === 'left_early' ? (
                          <Chip color="warning" variant="soft" size="sm">
                            <ClockIcon className="h-3.5 w-3.5 inline mr-1" />
                            Về sớm
                          </Chip>
                        ) : (
                          <Chip color="danger" variant="soft" size="sm">
                            <XCircleIcon className="h-3.5 w-3.5 inline mr-1" />
                            Vắng mặt
                          </Chip>
                        )}
                      </TableCell>
                      <TableCell>
                        {record.checkInTime
                          ? new Date(record.checkInTime).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {record.checkOutTime
                          ? new Date(record.checkOutTime).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {record.durationMinutes != null
                          ? `${record.durationMinutes} phút`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {record.confidenceScore ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-gray-200 rounded-full max-w-16">
                              <div
                                className={`h-1.5 rounded-full ${
                                  record.confidenceScore >= 0.8
                                    ? 'bg-emerald-500'
                                    : record.confidenceScore >= 0.6
                                      ? 'bg-amber-500'
                                      : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(record.confidenceScore * 100, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-gray-600">
                              {(record.confidenceScore * 100).toFixed(1)}%
                            </span>
                          </div>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => setSelectedRecord(record)}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          Xem chi tiết
                        </button>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          {isAdmin && Object.keys(editedStatuses).length > 0 ? (
            <>
              <span className="text-xs text-amber-600 font-medium">
                {Object.values(editedStatuses).filter((v, i) => {
                  const rec = records[i];
                  return rec ? v !== rec.status : true;
                }).length} thay đổi chưa lưu
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" onPress={() => setEditedStatuses({})}>
                  Hủy thay đổi
                </Button>
                <Button variant="primary" onPress={handleSaveChanges} isDisabled={saving}>
                  {saving ? 'Đang lưu...' : 'Cập nhật'}
                </Button>
              </div>
            </>
          ) : (
            <>
              <span />
              <Button variant="ghost" onPress={onClose}>
                Đóng
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Student Detail Side Panel */}
      {selectedRecord && (
        <div
          className="fixed inset-0 bg-black/30 z-60 flex justify-end"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full max-w-sm bg-white h-full shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900">
                Chi tiết sinh viên
              </h3>
              <button onClick={() => setSelectedRecord(null)}>
                <XMarkIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Student info */}
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">MSSV</p>
                  <p className="text-sm font-mono font-medium text-gray-800">
                    {selectedRecord.student?.studentCode || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Họ tên</p>
                  <p className="text-sm font-medium text-gray-800">
                    {selectedRecord.student?.user?.fullName || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Thời gian điểm danh</p>
                  <p className="text-sm font-medium text-gray-800">
                    {selectedRecord.checkInTime
                      ? new Date(selectedRecord.checkInTime).toLocaleString('vi-VN')
                      : 'Chưa điểm danh'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Trạng thái</p>
                  <div className="mt-1">
                    {selectedRecord.status === 'present' ? (
                      <Chip color="success" variant="soft" size="sm">
                        <CheckCircleIcon className="h-3.5 w-3.5 inline mr-1" />
                        Có mặt
                      </Chip>
                    ) : selectedRecord.status === 'late' ? (
                      <Chip color="warning" variant="soft" size="sm">
                        <ClockIcon className="h-3.5 w-3.5 inline mr-1" />
                        Muộn
                      </Chip>
                    ) : selectedRecord.status === 'left_early' ? (
                      <Chip color="warning" variant="soft" size="sm">
                        <ClockIcon className="h-3.5 w-3.5 inline mr-1" />
                        Về sớm
                      </Chip>
                    ) : (
                      <Chip color="danger" variant="soft" size="sm">
                        <XCircleIcon className="h-3.5 w-3.5 inline mr-1" />
                        Vắng mặt
                      </Chip>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Thời gian check-out</p>
                  <p className="text-sm font-medium text-gray-800">
                    {selectedRecord.checkOutTime
                      ? new Date(selectedRecord.checkOutTime).toLocaleString('vi-VN')
                      : 'Chưa check-out'}
                  </p>
                </div>
                {selectedRecord.durationMinutes != null && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Thời gian tham dự</p>
                    <p className="text-sm font-semibold text-blue-600">
                      {selectedRecord.durationMinutes} phút
                    </p>
                  </div>
                )}
                {selectedRecord.confidenceScore != null && selectedRecord.confidenceScore > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Độ chính xác AI</p>
                    <p className="text-sm font-semibold text-indigo-600">
                      {(selectedRecord.confidenceScore * 100).toFixed(1)}%
                    </p>
                  </div>
                )}
              </div>

              {/* Face image */}
              {selectedRecord.detectedFacePath && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">
                    Ảnh nhận diện khuôn mặt
                  </p>
                  <img
                    src={selectedRecord.detectedFacePath}
                    alt="Detected face"
                    className="w-full rounded-xl border border-gray-200"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
