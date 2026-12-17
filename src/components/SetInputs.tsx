import { useEffect, useRef, useState } from 'react';
import type { TrackingType, WorkoutSet } from '../db/types';
import { fromDisplay, parseNum, round, toDisplay } from '../lib/units';

export type Col = { key: 'weight' | 'reps' | 'duration' | 'distance'; label: string; decimal: boolean };

export function columnsFor(t: TrackingType, unit: 'kg' | 'lb', dist: 'km' | 'mi'): Col[] {
  const w = (label: string): Col => ({ key: 'weight', label, decimal: true });
  const reps: Col = { key: 'reps', label: 'Reps', decimal: false };
  switch (t) {
    case 'weight_reps': return [w(unit), reps];
    case 'reps': return [reps];
    case 'added_weight_reps': return [w(`+${unit}`), reps];
    case 'assisted_reps': return [w(`−${unit}`), reps];
    case 'duration': return [{ key: 'duration', label: 'Sec', decimal: false }];
    case 'distance': return [{ key: 'distance', label: dist, decimal: true }];
    case 'distance_duration': return [{ key: 'distance', label: dist, decimal: true }, { key: 'duration', label: 'Min', decimal: true }];
    case 'load_distance': return [w(unit), { key: 'distance', label: 'm', decimal: true }];
    case 'load_duration': return [w(unit), { key: 'duration', label: 'Sec', decimal: false }];
  }
}

/** Convert a stored value to the number shown in a column. */
export function toCol(col: Col, s: Partial<WorkoutSet>, t: TrackingType, unit: 'kg' | 'lb', dist: 'km' | 'mi'): number | undefined {
  const v = s[col.key];
  if (v == null) return undefined;
  if (col.key === 'weight') return toDisplay(v, unit);
  if (col.key === 'distance') return t === 'load_distance' ? v : dist === 'km' ? round(v / 1000, 3) : round(v / 1609.344, 3);
  if (col.key === 'duration') return t === 'distance_duration' ? round(v / 60, 2) : v;
  return v;
}

export function fromCol(col: Col, n: number | undefined, t: TrackingType, unit: 'kg' | 'lb', dist: 'km' | 'mi'): number | undefined {
  if (n == null) return undefined;
  if (col.key === 'weight') return fromDisplay(n, unit);
  if (col.key === 'distance') return t === 'load_distance' ? n : dist === 'km' ? round(n * 1000, 1) : round(n * 1609.344, 1);
  if (col.key === 'duration') return t === 'distance_duration' ? Math.round(n * 60) : Math.round(n);
  if (col.key === 'reps') return Math.round(n);
  return n;
}

export function NumInput({ value, onCommit, decimal, placeholder, label, className = '' }: { value: number | undefined; onCommit: (n: number | undefined) => void; decimal: boolean; placeholder?: string; label: string; className?: string }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(value == null ? '' : String(value)); }, [value]);
  return (
    <input
      aria-label={label}
      inputMode={decimal ? 'decimal' : 'numeric'}
      pattern={decimal ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}
      enterKeyHint="next"
      className={`tnum h-11 w-full min-w-0 rounded-lg border border-transparent bg-elevated text-center text-[17px] font-semibold text-text outline-none placeholder:text-muted/50 focus:border-accent ${className}`}
      value={text}
      placeholder={placeholder}
      onFocus={(e) => { focused.current = true; e.target.select(); }}
      onBlur={() => { focused.current = false; setText(value == null ? '' : String(value)); }}
      onChange={(e) => {
        const raw = e.target.value.replace(decimal ? /[^0-9.,]/g : /[^0-9]/g, '').slice(0, 8);
        setText(raw);
        const n = parseNum(raw);
        if (raw === '' || n != null) onCommit(n);
      }}
    />
  );
}
