'use client';

import React, { useEffect, useRef, useState } from 'react';
import { parseIntegerInputDraft } from '@/lib/number';

export interface NumericInputProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  emptyFallback?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  'aria-label'?: string;
}

/**
 * Controlled integer input without sticky-zero / sticky-min UX friction.
 * Users can freely Backspace to clear "0" (showing a muted placeholder) or type digits directly ("0" + "2" -> "2").
 * On blur, an empty or out-of-range field cleanly normalizes to the clamped numeric value.
 */
export function NumericInput({
  value,
  onValueChange,
  min = 0,
  max,
  step = 1,
  emptyFallback,
  placeholder,
  disabled = false,
  className = 'input',
  style,
  id,
  'aria-label': ariaLabel,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const lastCommittedRef = useRef<number>(value);

  useEffect(() => {
    if (value !== lastCommittedRef.current) {
      lastCommittedRef.current = value;
      setDraft(null);
    }
  }, [value]);

  const safeValue = Number.isFinite(value) ? value : (emptyFallback ?? min);
  const resolvedPlaceholder = placeholder ?? String(emptyFallback ?? min);

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={className}
      style={style}
      aria-label={ariaLabel}
      placeholder={resolvedPlaceholder}
      value={draft !== null ? draft : String(safeValue)}
      onFocus={() => {
        if (draft === null) {
          setDraft(String(safeValue));
        }
      }}
      onChange={(e) => {
        const parsed = parseIntegerInputDraft(e.target.value, { min, max, emptyFallback });
        setDraft(parsed.display);
        lastCommittedRef.current = parsed.numericValue;
        onValueChange(parsed.numericValue);
      }}
      onBlur={() => {
        setDraft(null);
      }}
    />
  );
}
