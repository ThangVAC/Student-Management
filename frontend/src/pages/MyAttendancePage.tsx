import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";
import {
  CalendarDaysIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  FunnelIcon,
  XMarkIcon,
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import PageHeader from "../components/common/PageHeader";
import { LoadingState } from "../components/common";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableCell,
} from "../components/common/Table";
import { attendanceAPI, studentAPI, enrollmentAPI } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import toast from "react-hot-toast";

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
);

// ---------- Types ----------

interface StudentRecord {
  sessionId: number;
  date: string;
  className: string;
  status: string;
  confidenceScore?: number;
  faceImageUrl?: string;
  checkInTime?: string;
}

interface StudentReport {
  studentId: string;
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendanceRate: string;
  records: StudentRecord[];
}

interface ClassOption {
  id: number;
  className: string;
  classCode: string;
}

type StatusFilter = "all" | "present" | "absent" | "late" | "excused";

// ---------- Helpers ----------

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  present: {
    label: "Có mặt",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  absent: {
    label: "Vắng",
    bg: "bg-red-50",
    text: "text-red-700",
    dot: "bg-red-500",
  },
  late: {
    label: "Muộn",
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
  },
  excused: {
    label: "Có phép",
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-500",
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.absent;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatTime(dateStr: string, checkInTime?: string) {
  if (checkInTime) return checkInTime;
  const d = new Date(dateStr);
  if (d.getHours() === 0 && d.getMinutes() === 0) return "—";
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

const ITEMS_PER_PAGE = 10;

// ---------- Component ----------

export default function MyAttendancePage() {
  const { user } = useAuthStore();

  const [report, setReport] = useState<StudentReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<ClassOption[]>([]);

  // Filters
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Face evidence modal
  const [selectedRecord, setSelectedRecord] = useState<StudentRecord | null>(
    null,
  );

  const [exporting, setExporting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const studentIdRef = useRef<string | null>(null);

  const hasFetched = useRef(false);

  const loadData = useCallback(async () => {
    if (!user?.studentCode) return;
    setLoading(true);
    try {
      const [studentRes, classesRes] = await Promise.all([
        studentAPI.getByCode(user.studentCode),
        enrollmentAPI.getMyClasses().catch(() => ({ data: { classes: [] } })),
      ]);
      const student = studentRes.data.student;
      if (!student?.id) throw new Error("Sinh viên chưa được đăng ký");
      studentIdRef.current = String(student.id);

      const reportRes = await attendanceAPI.getStudentReport(
        String(student.id),
      );
      setReport(reportRes.data);

      const enrolled: ClassOption[] = (
        classesRes.data.classes ||
        classesRes.data.enrollments ||
        []
      ).map((item: any) => ({
        id: item.classId || item.id,
        className: item.className || item.class?.className || "",
        classCode: item.classCode || item.class?.classCode || "",
      }));
      setClasses(enrolled);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Không thể tải dữ liệu";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [user?.studentCode]);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadData();
  }, [loadData]);

  // ---------- Derived data ----------

  const filteredRecords = useMemo(() => {
    if (!report) return [];
    return report.records.filter((r) => {
      if (subjectFilter !== "all" && r.className !== subjectFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (dateFrom && new Date(r.date) < new Date(dateFrom)) return false;
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (new Date(r.date) > to) return false;
      }
      return true;
    });
  }, [report, subjectFilter, statusFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / ITEMS_PER_PAGE));
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [subjectFilter, statusFilter, dateFrom, dateTo]);

  const attendanceRate = report
    ? parseFloat(report.attendanceRate) || 0
    : 0;

  const excusedCount = report
    ? report.records.filter((r) => r.status === "excused").length
    : 0;

  const recentRecords = useMemo(() => {
    if (!report) return [];
    return [...report.records]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 7);
  }, [report]);

  const uniqueSubjects = useMemo(() => {
    if (!report) return [];
    return [...new Set(report.records.map((r) => r.className))];
  }, [report]);

  // Warning level
  const warningLevel: "green" | "yellow" | "red" =
    attendanceRate >= 85 ? "green" : attendanceRate >= 75 ? "yellow" : "red";

  const warningConfig = {
    green: {
      bg: "bg-emerald-50 border-emerald-200",
      text: "text-emerald-800",
      icon: "text-emerald-500",
      label: "Tốt — Tỷ lệ điểm danh đạt yêu cầu",
    },
    yellow: {
      bg: "bg-amber-50 border-amber-200",
      text: "text-amber-800",
      icon: "text-amber-500",
      label: "Cảnh báo — Tỷ lệ điểm danh dưới 85%",
    },
    red: {
      bg: "bg-red-50 border-red-200",
      text: "text-red-800",
      icon: "text-red-500",
      label: "Nguy hiểm — Tỷ lệ điểm danh dưới 75%, có nguy cơ cấm thi!",
    },
  };

  // ---------- Charts ----------

  const doughnutData = useMemo(() => {
    if (!report) return null;
    return {
      labels: ["Có mặt", "Vắng", "Muộn", "Có phép"],
      datasets: [
        {
          data: [
            report.presentCount,
            report.absentCount,
            report.lateCount,
            excusedCount,
          ],
          backgroundColor: ["#10b981", "#ef4444", "#f59e0b", "#3b82f6"],
          borderColor: ["#ecfdf5", "#fef2f2", "#fffbeb", "#eff6ff"],
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    };
  }, [report, excusedCount]);

  const subjectBarData = useMemo(() => {
    if (!report) return null;
    const subjectMap = new Map<
      string,
      { present: number; absent: number; late: number }
    >();
    for (const r of report.records) {
      const entry = subjectMap.get(r.className) || {
        present: 0,
        absent: 0,
        late: 0,
      };
      if (r.status === "present") entry.present++;
      else if (r.status === "absent") entry.absent++;
      else if (r.status === "late") entry.late++;
      subjectMap.set(r.className, entry);
    }
    const labels = [...subjectMap.keys()];
    const presentData = labels.map((l) => subjectMap.get(l)!.present);
    const absentData = labels.map((l) => subjectMap.get(l)!.absent);
    const lateData = labels.map((l) => subjectMap.get(l)!.late);

    return {
      labels,
      datasets: [
        {
          label: "Có mặt",
          data: presentData,
          backgroundColor: "#10b981",
          borderRadius: 4,
        },
        {
          label: "Vắng",
          data: absentData,
          backgroundColor: "#ef4444",
          borderRadius: 4,
        },
        {
          label: "Muộn",
          data: lateData,
          backgroundColor: "#f59e0b",
          borderRadius: 4,
        },
      ],
    };
  }, [report]);

  // ---------- Loading ----------

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Lịch sử điểm danh"
          subtitle="Theo dõi tình hình điểm danh cá nhân"
        />
        <LoadingState label="Đang tải dữ liệu điểm danh..." />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Lịch sử điểm danh"
          subtitle="Theo dõi tình hình điểm danh cá nhân"
        />
        <div className="glass-card text-center py-12">
          <XCircleIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-lg font-semibold text-gray-600">
            Chưa có dữ liệu điểm danh
          </p>
          <p className="text-sm text-gray-400 mt-1">
            Dữ liệu sẽ xuất hiện sau khi bạn tham gia các buổi điểm danh.
          </p>
        </div>
      </div>
    );
  }

  const warnCfg = warningConfig[warningLevel];
  const hasActiveFilters =
    subjectFilter !== "all" ||
    statusFilter !== "all" ||
    dateFrom !== "" ||
    dateTo !== "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <PageHeader
          title="Lịch sử điểm danh"
          subtitle="Theo dõi tình hình điểm danh cá nhân"
        />
        <div className="relative">
          <button
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors"
            disabled={exporting || !studentIdRef.current}
            onClick={() => setShowExportMenu((prev) => !prev)}
          >
            <ArrowDownTrayIcon className="h-4 w-4" />
            {exporting ? "Đang xuất..." : "Xuất báo cáo"}
          </button>
          {showExportMenu && (
            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-[160px]">
              <button
                className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 rounded-t-lg"
                onClick={async () => {
                  setShowExportMenu(false);
                  if (!studentIdRef.current) return;
                  setExporting(true);
                  try {
                    const res = await attendanceAPI.exportStudentReport(studentIdRef.current, "xlsx");
                    const blob = new Blob([res.data]);
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `bao-cao-diem-danh-${user?.studentCode || "sv"}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.URL.revokeObjectURL(url);
                    toast.success("Đã xuất file Excel thành công");
                  } catch { toast.error("Không thể xuất báo cáo"); }
                  finally { setExporting(false); }
                }}
              >
                📊 Xuất Excel (.xlsx)
              </button>
              <button
                className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 rounded-b-lg border-t border-gray-100"
                onClick={async () => {
                  setShowExportMenu(false);
                  if (!studentIdRef.current) return;
                  setExporting(true);
                  try {
                    const res = await attendanceAPI.exportStudentReport(studentIdRef.current, "csv");
                    const blob = new Blob([res.data]);
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `bao-cao-diem-danh-${user?.studentCode || "sv"}.csv`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.URL.revokeObjectURL(url);
                    toast.success("Đã xuất file CSV thành công");
                  } catch { toast.error("Không thể xuất báo cáo"); }
                  finally { setExporting(false); }
                }}
              >
                📄 Xuất CSV (.csv)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ===== 1. Warning Banner ===== */}
      <div className={`rounded-xl border p-4 flex items-start gap-3 ${warnCfg.bg}`}>
        <ExclamationTriangleIcon className={`h-6 w-6 shrink-0 mt-0.5 ${warnCfg.icon}`} />
        <div>
          <p className={`text-sm font-semibold ${warnCfg.text}`}>
            {warnCfg.label}
          </p>
          <p className={`text-xs mt-0.5 ${warnCfg.text} opacity-80`}>
            Tỷ lệ hiện tại: {attendanceRate.toFixed(1)}%
            {warningLevel === "red" &&
              " — Bạn cần cải thiện ngay để tránh bị cấm thi."}
          </p>
        </div>
      </div>

      {/* ===== 2. Summary KPI Cards ===== */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDaysIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              Tổng buổi
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {report.totalRecords}
            </p>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircleIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              Có mặt
            </p>
            <p className="text-2xl font-bold text-emerald-700">
              {report.presentCount}
            </p>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-2.5 rounded-xl bg-red-50 text-red-600">
            <XCircleIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              Vắng
            </p>
            <p className="text-2xl font-bold text-red-700">
              {report.absentCount}
            </p>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <ClockIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              Muộn
            </p>
            <p className="text-2xl font-bold text-amber-700">
              {report.lateCount}
            </p>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4 col-span-2 lg:col-span-1">
          <div
            className={`p-2.5 rounded-xl ${
              warningLevel === "green"
                ? "bg-emerald-50 text-emerald-600"
                : warningLevel === "yellow"
                  ? "bg-amber-50 text-amber-600"
                  : "bg-red-50 text-red-600"
            }`}
          >
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              Tỷ lệ
            </p>
            <p
              className={`text-2xl font-bold ${
                warningLevel === "green"
                  ? "text-emerald-700"
                  : warningLevel === "yellow"
                    ? "text-amber-700"
                    : "text-red-700"
              }`}
            >
              {attendanceRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* ===== 3. Charts Row ===== */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Doughnut Chart */}
        {doughnutData && (
          <div className="glass-card p-5">
            <p className="text-sm font-medium text-gray-500 mb-1">
              Phân bổ trạng thái
            </p>
            <p className="text-lg font-bold text-gray-900 mb-4">
              Biểu đồ tổng quan
            </p>
            <div className="flex justify-center">
              <div className="w-64 h-64">
                <Doughnut
                  data={doughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "65%",
                    plugins: {
                      legend: {
                        position: "bottom",
                        labels: {
                          usePointStyle: true,
                          pointStyle: "circle",
                          padding: 16,
                          font: { size: 12 },
                        },
                      },
                      tooltip: {
                        callbacks: {
                          label: (ctx) =>
                            ` ${ctx.label}: ${ctx.raw} buổi`,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Bar Chart by Subject */}
        {subjectBarData && subjectBarData.labels.length > 0 && (
          <div className="glass-card p-5">
            <p className="text-sm font-medium text-gray-500 mb-1">
              Theo môn học
            </p>
            <p className="text-lg font-bold text-gray-900 mb-4">
              Điểm danh từng môn
            </p>
            <div className="h-64">
              <Bar
                data={subjectBarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 16,
                        font: { size: 12 },
                      },
                    },
                  },
                  scales: {
                    x: {
                      stacked: true,
                      grid: { display: false },
                      ticks: { font: { size: 11 } },
                    },
                    y: {
                      stacked: true,
                      beginAtZero: true,
                      ticks: {
                        stepSize: 1,
                        font: { size: 11 },
                      },
                      grid: { color: "rgba(0,0,0,0.06)" },
                    },
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ===== 4. Recent Timeline ===== */}
      <div className="glass-card p-5">
        <p className="text-sm font-medium text-gray-500 mb-1">
          Hoạt động gần đây
        </p>
        <p className="text-lg font-bold text-gray-900 mb-4">
          Điểm danh gần nhất
        </p>

        {recentRecords.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">
            Chưa có bản ghi nào
          </p>
        ) : (
          <div className="space-y-0">
            {recentRecords.map((record, idx) => (
              <div
                key={`${record.sessionId}-${idx}`}
                className="flex items-center gap-4 py-3 border-b border-gray-100 last:border-0"
              >
                {/* Timeline dot */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-3 h-3 rounded-full ${STATUS_CONFIG[record.status]?.dot ?? "bg-gray-400"}`}
                  />
                  {idx < recentRecords.length - 1 && (
                    <div className="w-0.5 h-8 bg-gray-200 mt-1" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-800">
                      {record.className}
                    </span>
                    <StatusBadge status={record.status} />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDate(record.date)} ·{" "}
                    {formatTime(record.date, record.checkInTime)}
                  </p>
                </div>

                {/* Confidence */}
                {record.confidenceScore != null && (
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Confidence</p>
                    <p className="text-sm font-semibold text-indigo-600">
                      {(record.confidenceScore * 100).toFixed(1)}%
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== 5. Filter Bar ===== */}
      <div className="glass-card p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <FunnelIcon className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-semibold text-gray-700">
              Bộ lọc
            </span>
            {hasActiveFilters && (
              <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
                Đang lọc
              </span>
            )}
          </div>
          <button
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            {showFilters ? "Ẩn bộ lọc" : "Hiện bộ lọc"}
          </button>
        </div>

        {showFilters && (
          <div className="grid gap-4 mt-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Subject Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500">
                Môn học
              </label>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="glass-input text-sm"
              >
                <option value="all">Tất cả</option>
                {uniqueSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {classes
                  .filter((c) => !uniqueSubjects.includes(c.className))
                  .map((c) => (
                    <option key={c.id} value={c.className}>
                      {c.className}
                    </option>
                  ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500">
                Trạng thái
              </label>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                className="glass-input text-sm"
              >
                <option value="all">Tất cả</option>
                <option value="present">Có mặt</option>
                <option value="absent">Vắng</option>
                <option value="late">Muộn</option>
                <option value="excused">Có phép</option>
              </select>
            </div>

            {/* Date From */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500">
                Từ ngày
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="glass-input text-sm"
              />
            </div>

            {/* Date To */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500">
                Đến ngày
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="glass-input text-sm"
              />
            </div>

            {hasActiveFilters && (
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button
                  onClick={() => {
                    setSubjectFilter("all");
                    setStatusFilter("all");
                    setDateFrom("");
                    setDateTo("");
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

      {/* ===== 6. Full Attendance Table ===== */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-gray-900">
                Bảng điểm danh chi tiết
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {filteredRecords.length} bản ghi
                {hasActiveFilters ? " (đã lọc)" : ""}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <MagnifyingGlassIcon className="h-4 w-4" />
              Dùng bộ lọc phía trên để tìm kiếm
            </div>
          </div>
        </div>

        <Table aria-label="Chi tiết điểm danh">
          <TableHeader>
            <TableColumn>Ngày</TableColumn>
            <TableColumn>Môn học</TableColumn>
            <TableColumn>Trạng thái</TableColumn>
            <TableColumn>Giờ vào</TableColumn>
            <TableColumn>Confidence</TableColumn>
            <TableColumn>Hành động</TableColumn>
          </TableHeader>
          <TableBody<StudentRecord>
            items={paginatedRecords}
            isLoading={false}
            emptyContent="Không có bản ghi phù hợp"
          >
            {(record) => (
              <>
                <TableCell>{formatDate(record.date)}</TableCell>
                <TableCell>
                  <span className="font-medium text-gray-800">
                    {record.className}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={record.status} />
                </TableCell>
                <TableCell>
                  {formatTime(record.date, record.checkInTime)}
                </TableCell>
                <TableCell>
                  {record.confidenceScore != null ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-gray-200 rounded-full max-w-20">
                        <div
                          className={`h-1.5 rounded-full ${
                            record.confidenceScore >= 0.8
                              ? "bg-emerald-500"
                              : record.confidenceScore >= 0.6
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                          style={{
                            width: `${Math.min(record.confidenceScore * 100, 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs font-medium text-gray-600">
                        {(record.confidenceScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {record.faceImageUrl && (
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Xem ảnh
                      </button>
                    )}
                    <button
                      onClick={() =>
                        toast("Tính năng báo lỗi sẽ sớm được cập nhật", {
                          icon: "📝",
                        })
                      }
                      className="text-xs text-gray-400 hover:text-red-500"
                    >
                      Báo lỗi
                    </button>
                  </div>
                </TableCell>
              </>
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-400">
              Trang {currentPage} / {totalPages}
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
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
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
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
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

      {/* ===== 7. Face Evidence Modal ===== */}
      {selectedRecord && selectedRecord.faceImageUrl && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="glass-card max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-bold text-gray-900">
                  Ảnh nhận diện
                </p>
                <p className="text-xs text-gray-400">
                  {selectedRecord.className} ·{" "}
                  {formatDate(selectedRecord.date)}
                </p>
              </div>
              <button onClick={() => setSelectedRecord(null)}>
                <XMarkIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <img
              src={selectedRecord.faceImageUrl}
              alt="Face recognition evidence"
              className="w-full rounded-xl border border-gray-200"
            />
            <div className="mt-4 flex items-center justify-between">
              <StatusBadge status={selectedRecord.status} />
              {selectedRecord.confidenceScore != null && (
                <span className="text-sm font-semibold text-indigo-600">
                  Confidence: {(selectedRecord.confidenceScore * 100).toFixed(1)}
                  %
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
