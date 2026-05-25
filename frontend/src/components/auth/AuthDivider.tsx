interface AuthDividerProps {
  text?: string;
}

export default function AuthDivider({ text = "Hoặc" }: AuthDividerProps) {
  return (
    <div className="relative my-1">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t auth-divider-line" />
      </div>
      <div className="relative flex justify-center text-sm">
        <span className="px-4 auth-divider-label">{text}</span>
      </div>
    </div>
  );
}
