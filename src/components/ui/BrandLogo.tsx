import React from 'react';

interface BrandLogoIconProps {
  size?: number;
  variant?: 'mark' | 'badge';
  className?: string;
}

/**
 * TallyMM signature geometric 4-bar ascending emblem.
 * - variant="mark" (default): standalone adaptive emblem (#122236 Navy in Light Mode, #FAFAFA White in Dark Mode)
 * - variant="badge": Midnight Navy (#122236) rounded-square app icon tile with crisp white emblem
 */
export function BrandLogoIcon({ size = 32, variant = 'mark', className }: BrandLogoIconProps) {
  if (variant === 'badge') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        width={size}
        height={size}
        fill="none"
        className={className}
        aria-hidden="true"
        style={{ flexShrink: 0, display: 'block' }}
      >
        <rect x="0" y="0" width="512" height="512" rx="112" fill="#122236" />
        <g transform="translate(99.7, 93.2) scale(1.85)" fill="#FFFFFF">
          <path d="M0 28 H15 L39 52 V83 L22 66 V176 H0 Z" />
          <path d="M49 0 H71 V98 L169 0 V176 H147 V53 L71 129 V176 H49 Z" />
          <path d="M98 0 H120 V34 L98 56 Z" />
          <path d="M120 95 V176 H98 V117 Z" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 180"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block', color: 'var(--text-primary)' }}
    >
      <g transform="translate(5.5, 2)" fill="currentColor">
        <path d="M0 28 H15 L39 52 V83 L22 66 V176 H0 Z" />
        <path d="M49 0 H71 V98 L169 0 V176 H147 V53 L71 129 V176 H49 Z" />
        <path d="M98 0 H120 V34 L98 56 Z" />
        <path d="M120 95 V176 H98 V117 Z" />
      </g>
    </svg>
  );
}

interface BrandWordmarkProps {
  iconSize?: number;
  fontSize?: number | string;
  showIcon?: boolean;
  showTagline?: boolean;
  iconVariant?: 'mark' | 'badge';
  className?: string;
}

/**
 * TallyMM horizontal brand lockup: geometric 4-bar emblem + "Tally" (Midnight Navy / White) + "MM" (Emerald Teal #0AA592 / #14C4AE) + optional "BUSINESS SOLUTIONS" subtitle.
 */
export function BrandWordmark({
  iconSize = 32,
  fontSize = '1.125rem',
  showIcon = true,
  showTagline = false,
  iconVariant = 'mark',
  className,
}: BrandWordmarkProps) {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(8, Math.round(iconSize * 0.28)),
        userSelect: 'none',
      }}
    >
      {showIcon && <BrandLogoIcon size={iconSize} variant={iconVariant} />}
      <span
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: showIcon ? 'flex-start' : 'center',
          gap: showTagline ? 4 : 0,
        }}
      >
        <span
          style={{
            fontWeight: 800,
            fontSize,
            letterSpacing: '-0.025em',
            lineHeight: 1,
          }}
        >
          <span style={{ color: 'var(--text-primary)' }}>Tally</span>
          <span style={{ color: 'var(--brand-teal, #0AA592)' }}>MM</span>
        </span>
        {showTagline && (
          <span
            style={{
              fontSize: '0.5625rem',
              fontWeight: 600,
              letterSpacing: '0.2em',
              lineHeight: 1,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
            }}
          >
            BUSINESS SOLUTIONS
          </span>
        )}
      </span>
    </span>
  );
}
