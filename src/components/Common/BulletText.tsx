import React from 'react';

const PLAIN_TERMS: Record<string, string> = {
  NDWI: 'water index',
  MNDWI: 'water index',
  NDVI: 'greenery index',
  WQI: 'water quality score',
  STAC: 'satellite archive',
  FTL: 'official lake edge',
  L2A: 'processed satellite view',
  GeoJSON: 'boundary map file',
  Wayback: 'past map views',
};

function simplify(s: string): string {
  const terms = Object.keys(PLAIN_TERMS).join('|');
  return s
    .replace(new RegExp('\\b(' + terms + ')\\b', 'g'), (m) => PLAIN_TERMS[m] ?? m)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toPoints(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])|;\s+/)
    .map((s) => simplify(s.replace(/^[•\-*]\s*/, '')))
    .filter(Boolean)
    .map((pt) => (pt.length > 95 ? pt.slice(0, 92).trimEnd() + '...' : pt))
    .slice(0, 3);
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
