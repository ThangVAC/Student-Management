import { Button } from "@heroui/react";
import { ComponentType } from "react";

interface EmptyStateProps {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="glass-card">
      <div className="py-12">
        <div className="flex flex-col items-center justify-center text-center">
          {Icon && (
            <div className="bg-purple-100/60 p-6 rounded-full mb-4">
              <Icon className="h-12 w-12 text-purple-400" />
            </div>
          )}
          <h3 className="text-lg font-semibold text-indigo-900 mb-2">
            {title}
          </h3>
          {description && (
            <p className="text-gray-500 mb-6 max-w-md">{description}</p>
          )}
          {action && (
            <Button variant="primary" onPress={action.onPress}>
              {action.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
