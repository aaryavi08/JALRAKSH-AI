import React from "react";

export function toPoints(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean);
}

export const BulletText: React.FC<{ text?: string | null; className?: string }> = ({
  text,
  className = "space-y-1 list-disc pl-4",
}) => {
  if (!text) return null;
  const points = toPoints(text);
  if (points.length === 0) return null;
  return (
    <ul className={className}>
      {points.map((pt, i) => (
        <li key={i}>{pt}</li>
      ))}
    </ul>
  );
};
