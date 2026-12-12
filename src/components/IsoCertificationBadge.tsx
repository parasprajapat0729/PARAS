import React from 'react';

export interface ParsedIsoStandard {
  prefix: 'ISO' | 'ISO/IEC';
  number: string;
  year?: string;
  shortLabel: string;
  subtitle: string;
  accentColor: string;
  ringColor: string;
}

const ISO_SUBTITLES: Record<string, { subtitle: string; accentColor: string; ringColor: string }> = {
  '9001': {
    subtitle: 'QUALITY MGMT',
    accentColor: '#065f46',
    ringColor: '#047857',
  },
  '14001': {
    subtitle: 'ENVIRONMENT',
    accentColor: '#15803d',
    ringColor: '#166534',
  },
  '45001': {
    subtitle: 'HEALTH & SAFETY',
    accentColor: '#0f4c81',
    ringColor: '#1d4ed8',
  },
  '27001': {
    subtitle: 'INFO SECURITY',
    accentColor: '#1e3a5f',
    ringColor: '#0f172a',
  },
  '50001': {
    subtitle: 'ENERGY MGMT',
    accentColor: '#0e7490',
    ringColor: '#155e75',
  },
};

export function parseIsoStandard(
  certificateNumber?: string,
  titleEn?: string
): ParsedIsoStandard | null {
  const combined = `${titleEn || ''} ${certificateNumber || ''}`;
  const match = combined.match(/\b(ISO(?:\/IEC)?)\s*(\d{4,5})(?::(\d{4}))?\b/i);
  if (!match) return null;

  const prefix = match[1].toUpperCase().includes('IEC') ? 'ISO/IEC' : 'ISO';
  const number = match[2];
  const year = match[3];
  const meta = ISO_SUBTITLES[number] || {
    subtitle: 'CERTIFIED STD',
    accentColor: '#065f46',
    ringColor: '#047857',
  };

  return {
    prefix,
    number,
    year,
    shortLabel: `${prefix} ${number}${year ? `:${year}` : ''}`,
    subtitle: meta.subtitle,
    accentColor: meta.accentColor,
    ringColor: meta.ringColor,
  };
}

interface IsoCertificationBadgeProps {
  standard: ParsedIsoStandard;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Authoritative ISO certification seal SVG with the ISO standard number
 * embedded directly inside the emblem (e.g. ISO 9001, 14001, 45001, 27001, 50001).
 */
export const IsoCertificationBadge: React.FC<IsoCertificationBadgeProps> = ({
  standard,
  size = 'md',
  className = '',
}) => {
  const sizeClass =
    size === 'sm'
      ? 'w-16 h-16'
      : size === 'lg'
      ? 'w-24 h-24'
      : 'w-20 h-20';

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${standard.shortLabel} Certified Seal`}
      className={`${sizeClass} shrink-0 select-none ${className}`}
    >
      {/* Outer certification seal ring */}
      <circle
        cx="60"
        cy="60"
        r="56"
        fill="#ffffff"
        stroke={standard.ringColor}
        strokeWidth="3.5"
      />
      <circle
        cx="60"
        cy="60"
        r="50.5"
        fill="none"
        stroke={standard.ringColor}
        strokeWidth="1"
        strokeDasharray="2.5 2.5"
        opacity="0.65"
      />

      {/* Subtle globe meridian lines in upper half */}
      <g stroke={standard.ringColor} strokeWidth="0.9" fill="none" opacity="0.22">
        <circle cx="60" cy="40" r="22" />
        <ellipse cx="60" cy="40" rx="11" ry="22" />
        <line x1="38" y1="40" x2="82" y2="40" />
        <path d="M41 31 Q60 36 79 31" />
      </g>

      {/* Top curved/centered CERTIFIED header */}
      <text
        x="60"
        y="25"
        textAnchor="middle"
        fill={standard.accentColor}
        fontSize="7.5"
        fontWeight="700"
        letterSpacing="1.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        CERTIFIED
      </text>

      {/* Bold ISO / ISO/IEC label */}
      <text
        x="60"
        y="43"
        textAnchor="middle"
        fill="#0f172a"
        fontSize={standard.prefix === 'ISO/IEC' ? '13.5' : '18'}
        fontWeight="900"
        letterSpacing="0.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {standard.prefix}
      </text>

      {/* Central solid ribbon band holding the ISO number */}
      <rect
        x="11"
        y="49"
        width="98"
        height="25"
        rx="4"
        fill={standard.accentColor}
      />
      <text
        x="60"
        y="67"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="18.5"
        fontWeight="800"
        letterSpacing="0.9"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {standard.number}
      </text>

      {/* Standard scope subtitle */}
      <text
        x="60"
        y="86.5"
        textAnchor="middle"
        fill="#334155"
        fontSize="7.2"
        fontWeight="700"
        letterSpacing="0.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {standard.subtitle}
      </text>

      {/* Verified checkmark emblem at bottom */}
      <circle cx="60" cy="99" r="7.5" fill="#ecfdf5" stroke={standard.accentColor} strokeWidth="1.2" />
      <path
        d="M56.6 99.1 L59.1 101.6 L63.7 96.7"
        fill="none"
        stroke={standard.accentColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
