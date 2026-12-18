import React from 'react';

const PLAIN_TERMS: Record<string, string> = {
  NDWI: 'water index',
  MNDWI: 'water index',
  NDVI: 'greenery index',
  STAC: 'satellite catalog',
  FTL: 'official lake boundary',
  L2A: 'processed satellite view',
};

function simplify(s: string): string {
  return s
    .replace(/\b(NDWI|MNDWI|NDVI|STAC|FTL|L2A)\b/g, (m) => PLAIN_TERMS[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

export function toPoints(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])|;\s+/)
    .map((s) => simplify(s.replace(/^[•\-*]\s*/, '')))
    .filter(Boolean)
    .slice(0, 5);
}

export const BulletText: React.FC<{ text?: string | null; className?: string }> = ({
  text,
  className = 'space-y-1 list-disc pl-4',
}) => {
  if (!text) return null;
  const points = toPoints(text);
  return points.length ? (
    <ul className={className}>
      {points.map((pt, i) => (
        <li key={i}>{pt}</li>
      ))}
    </ul>
  ) : null;
};
