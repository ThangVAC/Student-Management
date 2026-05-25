interface LoadingStateProps {
  label?: string;
}

export default function LoadingState({
  label = "Đang tải...",
}: LoadingStateProps) {
  return (
    <div className="flex justify-center items-center py-12">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin h-12 w-12 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}
