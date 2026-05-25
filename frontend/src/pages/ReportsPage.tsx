import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Key } from "react";
import { Select, Button, Label, ListBox } from "@heroui/react";
import {
  CalendarDaysIcon,
  UserGroupIcon,
  UserMinusIcon,
  ChartBarIcon,
  ExclamationCircleIcon,
  BoltIcon,
  PrinterIcon,
  ArrowDownTrayIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import PageHeader from "../components/common/PageHeader";
import KPICard from "../components/dashboard/KPICard";
import AttendanceTrend from "../components/dashboard/AttendanceTrend";
import DistributionChart from "../components/dashboard/DistributionChart";
import RecentSessionsTable from "../components/dashboard/RecentSessionsTable";
import { SessionPoint } from "../components/dashboard/types";
import { attendanceAPI, classAPI, teacherAPI } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import toast from "react-hot-toast";

interface ClassOption {
  id: number;
  className: string;
  classCode: string;
}

interface ClassReportData {
  classId: string;
  totalSessions: number;
  totalPresent: number;
  totalAbsent: number;
  attendanceRate: string;
  sessions: SessionPoint[];
}

const formatDateInput = (date: Date) => date.toISOString().split("T")[0];

export default function ReportsPage() {
  const { user } = useAuthStore();

  const today = useMemo(() => new Date(), []);
  const defaultFrom = useMemo(() => {
    const copy = new Date(today);
    copy.setDate(copy.getDate() - 7);
    return copy;
  }, [today]);

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [classReport, setClassReport] = useState<ClassReportData | null>(null);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [liveMode, setLiveMode] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [trendWindow, setTrendWindow] = useState(6);
  const [dateRange, setDateRange] = useState({
    from: formatDateInput(defaultFrom),
    to: formatDateInput(today),
  });
  const [selectedSession, setSelectedSession] = useState<SessionPoint | null>(null);

  const handleApiError = useCallback((error: any, fallback: string) => {
    const message = error?.response?.data?.message || error?.message || fallback;
    toast.error(message);
  }, []);

  const handleExport = useCallback(
    async (format: "xlsx" | "csv") => {
      if (!selectedClass) return;
      setExporting(true);
      setShowExportMenu(false);
      try {
        const response = await attendanceAPI.exportClassReport(selectedClass, format);
        const blob = new Blob([response.data]);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const cls = classes.find((c) => c.id.toString() === selectedClass);
        const code = cls?.classCode || selectedClass;
        a.download = `bao-cao-lop-${code}-${new Date().toISOString().split("T")[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success(`Đã xuất file ${format.toUpperCase()} thành công`);
      } catch (error: any) {
        handleApiError(error, "Không thể xuất báo cáo");
      } finally {
        setExporting(false);
      }
    },
    [selectedClass, classes, handleApiError],
  );

  const loadClasses = useCallback(async () => {
    if (!user) return;
    setLoadingClasses(true);
    try {
      let teacherId: number | null = null;
      if (user.role === "teacher") {
        const teacherResponse = await teacherAPI.getAll();
        const match = teacherResponse.data.teachers?.find(
          (item: any) => item.user?.id === user.id,
        );
        if (match) {
          teacherId = match.id;
        }
      }

      const params: any = { limit: 100 };
      if (teacherId) params.teacherId = teacherId;

      const response = await classAPI.getAll(params);
      const fetchedClasses: ClassOption[] = response.data.classes || [];
      setClasses(fetchedClasses);

      if (!selectedClass && fetchedClasses.length > 0) {
        setSelectedClass(fetchedClasses[0].id.toString());
      }
    } catch (error: any) {
      handleApiError(error, "Không thể tải danh sách lớp");
    } finally {
      setLoadingClasses(false);
    }
  }, [user, selectedClass, handleApiError]);

  const loadClassReport = useCallback(
    async (classId: string) => {
      setLoadingReport(true);
      try {
        const response = await attendanceAPI.getClassReport(classId);
        const report: ClassReportData = {
          ...response.data,
          sessions: (response.data.sessions || []).map((session: any) => ({
            ...session,
            status: session.status || "completed",
          })),
        };
        setClassReport(report);
        setLastUpdated(new Date().toLocaleTimeString("vi-VN"));
      } catch (error: any) {
        handleApiError(error, "Không thể tải báo cáo lớp");
      } finally {
        setLoadingReport(false);
      }
    },
    [handleApiError],
  );

  const hasFetched = useRef(false);

  useEffect(() => {
    if (!user) return;
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadClasses();
  }, [user, loadClasses]);

  useEffect(() => {
    if (!selectedClass) return;
    loadClassReport(selectedClass);
  }, [selectedClass, loadClassReport]);

  const filteredSessions = useMemo(() => {
    if (!classReport) return [];
    const from = new Date(dateRange.from);
    const to = new Date(dateRange.to);
    to.setHours(23, 59, 59, 999);
    return classReport.sessions.filter((session) => {
      const sessionDate = new Date(session.date);
      return sessionDate >= from && sessionDate <= to;
    });
  }, [classReport, dateRange]);

  useEffect(() => {
    const maxWindow = Math.max(3, filteredSessions.length);
    if (trendWindow > maxWindow) {
      setTrendWindow(maxWindow);
    }
  }, [filteredSessions.length, trendWindow]);

  const totalSessions = filteredSessions.length;
  const latestSession = filteredSessions[filteredSessions.length - 1];
  const previousSession = filteredSessions[filteredSessions.length - 2];

  const latestRate = latestSession
    ? Number(
        (
          (latestSession.presentCount /
            (latestSession.presentCount + latestSession.absentCount)) *
          100
        ).toFixed(1),
      )
    : 0;
  const previousRate = previousSession
    ? Number(
        (
          (previousSession.presentCount /
            (previousSession.presentCount + previousSession.absentCount)) *
          100
        ).toFixed(1),
      )
    : latestRate;

  const rateTrend = latestRate - previousRate;
  const anomalySessions = filteredSessions.filter((session) => {
    const total = session.presentCount + session.absentCount;
    if (total === 0) return true;
    const percent = (session.presentCount / total) * 100;
    return percent < 70;
  }).length;

  const kpiRates = filteredSessions.map((session) => {
    const total = session.presentCount + session.absentCount;
    return total > 0 ? (session.presentCount / total) * 100 : 0;
  });

  const maxWindow = Math.max(3, filteredSessions.length);
  const safeWindow = Math.max(3, Math.min(trendWindow, maxWindow));
  const sparklineData = kpiRates.slice(-10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Báo cáo điểm danh"
        subtitle="Theo dõi tỷ lệ có mặt theo thời gian và từng buổi"
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <Select
          className="max-w-full"
          value={selectedClass}
          onSelectionChange={(value: Key | null) =>
            setSelectedClass(value != null ? String(value) : "")
          }
          isDisabled={loadingClasses || classes.length === 0}
          placeholder={classes.length === 0 ? "Chưa có lớp" : "Chọn lớp"}
        >
          <Label className="text-sm">Chọn lớp</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox selectionMode="single">
              {classes.map((cls) => (
                <ListBox.Item
                  key={cls.id}
                  id={cls.id.toString()}
                  textValue={`${cls.className} ${cls.classCode}`}
                >
                  <div className="flex justify-between">
                    <span>{cls.className}</span>
                    <span className="text-xs text-gray-400">{cls.classCode}</span>
                  </div>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-gray-500">Từ ngày</label>
          <input
            type="date"
            value={dateRange.from}
            onChange={(event) =>
              setDateRange((prev) => ({ ...prev, from: event.target.value }))
            }
            className="glass-input"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm text-gray-500">Đến ngày</label>
          <input
            type="date"
            value={dateRange.to}
            onChange={(event) =>
              setDateRange((prev) => ({ ...prev, to: event.target.value }))
            }
            className="glass-input"
          />
        </div>
        <div className="flex items-center gap-2 justify-end">
          <Button
            variant={liveMode ? "primary" : "secondary"}
            onPress={() => setLiveMode((prev) => !prev)}
            className="gap-1"
          >
            <BoltIcon className="h-4 w-4" />
            {liveMode ? "Live" : "Manual"}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-gray-500">
          Đã cập nhật lúc {lastUpdated || "-"}
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Button
              variant="secondary"
              className="gap-1"
              isDisabled={!selectedClass || exporting}
              onPress={() => setShowExportMenu((prev) => !prev)}
            >
              <ArrowDownTrayIcon className="h-4 w-4" />
              {exporting ? "Đang xuất..." : "Xuất báo cáo"}
            </Button>
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-[160px]">
                <button
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 rounded-t-lg flex items-center gap-2"
                  onClick={() => handleExport("xlsx")}
                >
                  📊 Xuất Excel (.xlsx)
                </button>
                <button
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 rounded-b-lg flex items-center gap-2 border-t border-gray-100"
                  onClick={() => handleExport("csv")}
                >
                  📄 Xuất CSV (.csv)
                </button>
              </div>
            )}
          </div>
          <Button
            variant="secondary"
            className="gap-1"
            onPress={() => window.print()}
          >
            <PrinterIcon className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <KPICard
          label="Tổng buổi học"
          value={totalSessions || "-"}
          icon={<CalendarDaysIcon className="h-5 w-5" />}
          trend={rateTrend >= 0 ? "up" : "down"}
          trendLabel={`${rateTrend >= 0 ? "+" : ""}${rateTrend.toFixed(1)} pt`}
        />
        <KPICard
          label="Sinh viên có mặt"
          value={latestSession?.presentCount ?? "-"}
          icon={<UserGroupIcon className="h-5 w-5" />}
          trend={rateTrend >= 0 ? "up" : "down"}
          trendLabel={`${rateTrend >= 0 ? "+" : ""}${rateTrend.toFixed(1)} pt`}
          sparkline={sparklineData}
          accent="bg-emerald-50 text-emerald-700"
        />
        <KPICard
          label="Sinh viên vắng"
          value={latestSession?.absentCount ?? "-"}
          icon={<UserMinusIcon className="h-5 w-5" />}
          trend={rateTrend >= 0 ? "down" : "up"}
          trendLabel={`${rateTrend >= 0 ? "-" : "+"}${Math.abs(rateTrend).toFixed(1)} pt`}
          accent="bg-orange-50 text-orange-600"
        />
        <KPICard
          label="Tỷ lệ có mặt"
          value={`${classReport?.attendanceRate ?? "-"}`}
          icon={<ChartBarIcon className="h-5 w-5" />}
          trend={rateTrend >= 0 ? "up" : "down"}
          trendLabel={`${rateTrend >= 0 ? "+" : ""}${rateTrend.toFixed(1)} pt`}
          sparkline={sparklineData}
          accent="bg-cyan-50 text-cyan-700"
        />
        <KPICard
          label="Buổi anomaly"
          value={anomalySessions}
          icon={<ExclamationCircleIcon className="h-5 w-5" />}
          trend={anomalySessions === 0 ? "up" : "down"}
          trendLabel={anomalySessions === 0 ? "Stable" : "Needs review"}
          accent={
            anomalySessions === 0
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-600"
          }
        />
      </div>

      <div className="space-y-4">
        <AttendanceTrend
          sessions={filteredSessions}
          windowSize={safeWindow}
          threshold={80}
          anomalyThreshold={70}
        />
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-gray-600">
            Zoom: {safeWindow} buổi gần nhất
          </label>
          <input
            type="range"
            min={3}
            max={Math.max(3, maxWindow)}
            value={trendWindow}
            onChange={(event) => setTrendWindow(Number(event.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <DistributionChart sessions={filteredSessions} threshold={70} />
      <RecentSessionsTable
        sessions={filteredSessions}
        isLoading={loadingReport}
        onView={setSelectedSession}
      />

      {selectedSession && (
        <div
          className="fixed inset-0 bg-black/30 flex justify-end"
          onClick={() => setSelectedSession(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full p-6 shadow-2xl overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold">Chi tiết buổi</p>
                <p className="text-sm text-gray-500">#{selectedSession.id}</p>
              </div>
              <button onClick={() => setSelectedSession(null)}>
                <XMarkIcon className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3">
              <p>Thời gian: {new Date(selectedSession.date).toLocaleString("vi-VN")}</p>
              <p>
                Có mặt: {selectedSession.presentCount} / {
                  selectedSession.presentCount + selectedSession.absentCount
                }
              </p>
              <p>Trạng thái: {selectedSession.status}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}