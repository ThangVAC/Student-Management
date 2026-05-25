import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    icon?: ReactNode;
    onPress: () => void;
    variant?: "primary" | "secondary";
  };
}

export default function PageHeader({
  title,
  subtitle,
  action,
}: PageHeaderProps) {
  return (
    <div className="flex justify-between items-start gap-4 flex-wrap">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold text-indigo-900 drop-shadow-sm">
          {title}
        </h1>
        {subtitle && <p className="text-indigo-700/80 mt-2">{subtitle}</p>}
      </div>
      {action && (
        <button
          onClick={action.onPress}
          className={
            action.variant === "secondary"
              ? "glass-button-secondary"
              : "glass-button-primary"
          }
        >
          {action.icon}
          {action.label}
        </button>
      )}
    </div>
  );
}
