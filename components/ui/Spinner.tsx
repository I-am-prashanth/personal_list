
"use client";

interface SpinnerProps {
  size?: number;
  color?: string;
  className?: string;
}

export default function Spinner({
  size = 60,
  color = "border-blue-500",
  className = "",
}: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-4 border-gray-300 border-t-transparent animate-spin ml-45 my-20 ${color} ${className}`}
      style={{
        width: size,
        height: size,
      }}
    />
  );
}
