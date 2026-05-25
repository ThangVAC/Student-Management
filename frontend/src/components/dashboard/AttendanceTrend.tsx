import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
  Plugin,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { SessionPoint } from "./types";

type ParsedPointElement = PointElement & { parsed?: { y?: number } };

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

interface AttendanceTrendProps {
  sessions: SessionPoint[];
  windowSize: number;
  threshold?: number;
  anomalyThreshold?: number;
}

const gradientPlugin: Plugin = {
  id: "trendGradient",
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!chartArea) {
      return;
    }
    const dataset = chart.data.datasets[0];
    if (!dataset) {
      return;
    }
    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    gradient.addColorStop(0, "rgba(16,185,129,0.4)");
    gradient.addColorStop(1, "rgba(16,185,129,0.03)");
    dataset.backgroundColor = gradient;
  },
};

const anomalyPlugin = (anomalyThreshold: number): Plugin => ({
  id: "anomalyHighlight",
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!chartArea) return;
    const meta = chart.getDatasetMeta(0);
    const points = meta.data as ParsedPointElement[];
    ctx.save();
    ctx.fillStyle = "rgba(248, 113, 113, 0.15)";
    points.forEach((point, index) => {
      const rate = typeof point.parsed?.y === "number" ? point.parsed!.y : 0;
      if (rate < anomalyThreshold) {
        const nextPoint = points[index + 1];
        const xStart = point.x;
        const xEnd = nextPoint ? nextPoint.x : xStart + 2;
        ctx.fillRect(xStart, chartArea.top, xEnd - xStart, chartArea.bottom - chartArea.top);
      }
    });
    ctx.restore();
  },
});

export default function AttendanceTrend({
  sessions,
  windowSize,
  threshold = 80,
  anomalyThreshold = 70,
}: AttendanceTrendProps) {
  const slice = useMemo(() => sessions.slice(-windowSize), [sessions, windowSize]);
  const labels = slice.map((session) => {
    const date = new Date(session.date);
    return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  });
  const rates = slice.map((session) =>
    Number((session.presentCount + session.absentCount > 0
      ? ((session.presentCount / (session.presentCount + session.absentCount)) * 100)
      : 0).toFixed(2)),
  );

  const data: ChartData<"line"> = useMemo(() => ({
    labels,
    datasets: [
      {
        label: "Tỷ lệ có mặt (%)",
        data: rates,
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.3)",
        tension: 0.45,
        fill: true,
        pointBackgroundColor: rates.map((rate) =>
          rate < anomalyThreshold ? "#f97316" : "#10b981",
        ),
        pointBorderWidth: 0,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: "Target",
        data: Array(rates.length).fill(threshold),
        borderColor: "#facc15",
        borderDash: [6, 6],
        pointRadius: 0,
        tension: 0,
      },
    ],
  }), [labels.join(""), rates.join(""), threshold, anomalyThreshold]);

  const tooltipOptions: ChartOptions<"line"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (tooltipItems) => {
              const index = tooltipItems[0]?.dataIndex ?? 0;
              const session = slice[index];
              return session
                ? new Date(session.date).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
            },
            label: (context) => {
              const session = slice[context.dataIndex];
              if (!session) return "";
              const present = session.presentCount;
              const absent = session.absentCount;
              const rate = rates[context.dataIndex];
              return `Có mặt: ${present} | Vắng: ${absent} | ${rate}%`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: "#4b5563",
          },
          grid: {
            display: false,
          },
        },
        y: {
          min: 0,
          max: 100,
          ticks: {
            callback: (value) => `${value}%`,
          },
          grid: {
            color: "rgba(15, 23, 42, 0.1)",
          },
        },
      },
    }),
    [rates, slice],
  );

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Attendance trend</p>
          <p className="text-lg font-bold text-gray-900">Theo thời gian</p>
        </div>
        <div className="text-sm text-gray-500">Target {threshold}%</div>
      </div>
      <div className="relative h-64">
        <Line
          data={data}
          options={tooltipOptions}
          plugins={[gradientPlugin, anomalyPlugin(anomalyThreshold)]}
        />
      </div>
    </div>
  );
}