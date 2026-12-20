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

function repairMojibake(s: string): string {
  return s
    .replaceAll('\u0393\u00C7\u00F6', ' - ')
    .replaceAll('\u00CE\u201C\u00C7\u00A6\u00F6', ' - ')
    .replaceAll('\u00E2\u20AC\u2014', ' - ')
    .replaceAll('\u00E2\u20AC\u00A2', '');
}

function simplify(s: string): string {
  const terms = Object.keys(PLAIN_TERMS).join('|');
  const cleaned = repairMojibake(s);
  return cleaned
    .replace(new RegExp('\\b(' + terms + ')\\b', 'g'), (m) => PLAIN_TERMS[m] ?? m)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toPoints(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])|;\s+/)
    .map((s) => simplify(s.replace(/^[\u2022\-*]\s*/, '')))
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
