interface AuthBackgroundProps {
  children: React.ReactNode;
  maxWidth?: "md" | "lg" | "xl" | "4xl";
}

const maxWidthMap: Record<string, string> = {
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "4xl": "max-w-4xl",
};

export default function AuthBackground({
  children,
  maxWidth = "md",
}: AuthBackgroundProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient floating blobs */}
      <div className="floating-shape floating-shape-1" />
      <div className="floating-shape floating-shape-2" />
      <div className="floating-shape floating-shape-3" />
      <div className="floating-shape floating-shape-4" />

      {/* Page content */}
      <div className={`relative z-10 w-full ${maxWidthMap[maxWidth]}`}>
        {children}
      </div>
    </div>
  );
}
