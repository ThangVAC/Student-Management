import { ComponentType } from "react";

interface StatCardProps {
  name: string;
  value: number | string;
  icon: ComponentType<{ className?: string }>;
  gradient: string;
}

export default function StatCard({
  name,
  value,
  icon: Icon,
  gradient,
}: StatCardProps) {
  return (
    <div className="glass-card group cursor-pointer">
      <div className="flex items-center gap-5">
        {/* Icon well */}
        <div
          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-lg`}
        >
          <Icon className="h-7 w-7 text-white" />
        </div>

        {/* Stats text */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-500 mb-1">{name}</p>
          <p className="text-3xl font-extrabold tracking-tight text-indigo-900">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
