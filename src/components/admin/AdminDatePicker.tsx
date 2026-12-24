"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface AdminDatePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string; // "YYYY-MM-DD" or ""
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function formatReadable(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  return `${pad2(parsed.day)} ${MONTHS[parsed.month].slice(0, 3)} ${parsed.year}`;
}

export function AdminDatePicker({
  id,
  ariaLabel,
  value,
  onChange,
  placeholder = "Pick date...",
  disabled = false,
  compact = false,
  className = "",
}: AdminDatePickerProps) {
  const today = useMemo(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
  }, []);

  const todayIso = toIsoDate(today.year, today.month, today.day);
  const parsedVal = parseIsoDate(value);

  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [viewYear, setViewYear] = useState(parsedVal?.year ?? today.year);
  const [viewMonth, setViewMonth] = useState(parsedVal?.month ?? today.month);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      const p = parseIsoDate(value);
      setViewYear(p?.year ?? today.year);
      setViewMonth(p?.month ?? today.month);
      if (rootRef.current) {
        const rect = rootRef.current.getBoundingClientRect();
        const bottomReserve = window.innerWidth < 768 ? 84 : 16;
        const spaceBelow = window.innerHeight - rect.bottom - bottomReserve;
        const spaceAbove = rect.top - 16;
        setOpenUpward(spaceBelow < 290 && spaceAbove > spaceBelow);
      }
    }
    setOpen((prev) => !prev);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedIso = value ? value.slice(0, 10) : "";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 rounded-[var(--admin-radius-sm)] border bg-[var(--admin-surface)] text-left text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--admin-surface-creme)] disabled:opacity-50 ${compact ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs"
          } ${open
            ? "border-[var(--admin-primary)] ring-2 ring-[#5b2d90]/15"
            : "border-[var(--admin-border)] hover:border-[var(--admin-primary)]"
          }`}
      >
        <span className={`truncate ${selectedIso ? "font-medium" : "text-[var(--admin-text-muted)]"}`}>
          {selectedIso ? formatReadable(selectedIso) : placeholder}
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 shrink-0 text-[var(--admin-primary)]"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className={`absolute left-0 z-20 w-64 max-w-[calc(100vw-2rem)] rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text)] shadow-xl ${
            openUpward ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          {/* Month Navigation */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={prevMonth}
              className="rounded px-2 py-1 font-bold text-[var(--admin-primary)] hover:bg-[var(--admin-surface-creme)]"
            >
              ‹
            </button>
            <span className="font-bold text-[var(--admin-primary)]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={nextMonth}
              className="rounded px-2 py-1 font-bold text-[var(--admin-primary)] hover:bg-[var(--admin-surface-creme)]"
            >
              ›
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-[var(--admin-text-muted)]">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {cells.map((day, idx) => {
              if (day === null) {
                return <span key={`empty-${idx}`} />;
              }
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = iso === selectedIso;
              const isToday = iso === todayIso;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`rounded py-1 text-[11px] transition-colors ${isSelected
                    ? "bg-[var(--admin-primary)] font-bold text-white"
                    : isToday
                      ? "border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] font-semibold text-[var(--admin-accent-text)]"
                      : "text-[var(--admin-text)] hover:bg-[var(--admin-surface-creme)]"
                    }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--admin-border)] pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="rounded px-2 py-0.5 font-semibold text-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="rounded px-2 py-0.5 text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-creme)]"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
