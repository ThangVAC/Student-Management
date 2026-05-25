import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { SessionPoint } from "./types";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface DistributionChartProps {
  sessions: SessionPoint[];
  threshold?: number;
}

export default function DistributionChart({
  sessions,
  threshold = 70,
}: DistributionChartProps) {
  const labels = sessions.map((session) => {
    const date = new Date(session.date);
    return `${date.toLocaleDateString("vi-VN")} ${session.time || ""}`.trim();
  });

  const rates = sessions.map((session) => {
    const total = session.presentCount + session.absentCount;
    return total > 0
      ? Number(((session.presentCount / total) * 100).toFixed(2))
      : 0;
  });

  const data: ChartData<"bar"> = {
    labels,
    datasets: [
      {
        label: "Attendance rate",
        data: rates,
        backgroundColor: rates.map((rate) =>
          rate < threshold ? "#fb923c" : "#14b8a6",
        ),
        borderRadius: 6,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => {
            const index = context.dataIndex;
            const session = sessions[index];
            const present = session.presentCount;
            const absent = session.absentCount;
            const rate = rates[index];
            return `Present: ${present} | Absent: ${absent} | ${rate}%`;
          },
        },
      },
    },
    scales: {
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
      x: {
        ticks: {
          color: "#4b5563",
        },
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Distribution</p>
          <p className="text-lg font-bold text-gray-900">Theo từng buổi</p>
        </div>
        <div className="text-xs text-gray-500">
          Highlight &lt; 70%
        </div>
      </div>
      <div className="h-56">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}