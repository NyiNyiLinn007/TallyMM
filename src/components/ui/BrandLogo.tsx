import React from 'react';

interface BrandLogoIconProps {
  size?: number;
  className?: string;
}

/**
 * TallyMM signature rounded-square Cobalt Blue (#1F559E) + Cyan (#50BCD9) + White tally mark "T" icon.
 */
export function BrandLogoIcon({ size = 32, className }: BrandLogoIconProps) {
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
      <rect x="0" y="0" width="512" height="512" rx="112" fill="#1F559E" />
      <rect x="98" y="106" width="316" height="24" fill="#50BCD9" />
      <rect x="98" y="154" width="316" height="24" fill="#FFFFFF" />
      <rect x="172" y="210" width="24" height="198" fill="#FFFFFF" />
      <rect x="220" y="210" width="24" height="198" fill="#FFFFFF" />
      <rect x="268" y="210" width="24" height="198" fill="#50BCD9" />
      <rect x="316" y="210" width="24" height="198" fill="#50BCD9" />
    </svg>
  );
}

interface BrandWordmarkProps {
  iconSize?: number;
  fontSize?: number | string;
  showIcon?: boolean;
  className?: string;
}

/**
 * TallyMM horizontal brand lockup: Cobalt Blue icon + "Tally" (adaptive Dark Navy / White) + "MM" (Cyan #50BCD9).
 */
export function BrandWordmark({
  iconSize = 32,
  fontSize = '1.125rem',
  showIcon = true,
  className,
}: BrandWordmarkProps) {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(8, Math.round(iconSize * 0.28)),
        fontWeight: 800,
        fontSize,
        letterSpacing: '-0.025em',
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      {showIcon && <BrandLogoIcon size={iconSize} />}
      <span>
        <span style={{ color: 'var(--text-primary)' }}>Tally</span>
        <span style={{ color: '#50BCD9' }}>MM</span>
      </span>
    </span>
  );
}
