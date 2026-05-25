import { ReactNode, useMemo } from "react";
import {
  ArrowDownIcon,
  ArrowTrendingUpIcon,
  ArrowUpIcon,
} from "@heroicons/react/24/outline";

const arrowMap = {
  up: ArrowUpIcon,
  down: ArrowDownIcon,
  neutral: ArrowTrendingUpIcon,
};

interface KPICardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  sparkline?: number[];
  accent?: string;
}

export default function KPICard({
  label,
  value,
  subtitle,
  icon,
  trend = "neutral",
  trendLabel,
  sparkline,
  accent = "bg-gray-100 text-gray-600",
}: KPICardProps) {
  const ArrowIcon = arrowMap[trend] || ArrowTrendingUpIcon;

  const sparklinePoints = useMemo(() => {
    if (!sparkline || sparkline.length === 0) return "";
    const len = sparkline.length;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    return sparkline
      .map((point, index) => {
        const x = (index / (len - 1 || 1)) * 100;
        const normalized = max === min ? 0.5 : (point - min) / (max - min);
        const y = 40 - normalized * 30;
        return `${x},${y}`;
      })
      .join(" ");
  }, [sparkline]);

  return (
    <div className="glass-card p-5 relative overflow-hidden border">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-2 rounded-lg shadow-sm border ${accent}`}
          >
            {icon}
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">
              {label}
            </p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <ArrowIcon className="h-5 w-5 text-gray-400" />
          {trendLabel && (
            <p className="text-xs text-gray-500">{trendLabel}</p>
          )}
        </div>
      </div>
      {subtitle && (
        <p className="mt-3 text-sm text-gray-500">{subtitle}</p>
      )}
      {sparkline && sparkline.length > 1 && (
        <svg
          viewBox="0 0 100 40"
          className="w-full mt-4"
          preserveAspectRatio="none"
        >
          <polyline
            fill="none"
            stroke="#4ade80"
            strokeWidth={2}
            strokeLinecap="round"
            points={sparklinePoints}
          />
        </svg>
      )}
    </div>
  );
}