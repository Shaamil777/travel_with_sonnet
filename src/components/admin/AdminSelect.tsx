"use client";

import { useEffect, useRef, useState } from "react";

export interface AdminSelectOption {
  value: string;
  label: string;
}

interface AdminSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: AdminSelectOption[];
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  placeholder?: string;
  direction?: "auto" | "up" | "down";
}

export function AdminSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  disabled = false,
  compact = false,
  className = "",
  placeholder = "Select...",
  direction = "auto",
}: AdminSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(direction === "up");
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      if (direction === "up") {
        setOpenUpward(true);
      } else if (direction === "down") {
        setOpenUpward(false);
      } else if (rootRef.current) {
        const rect = rootRef.current.getBoundingClientRect();
        const estimatedHeight = Math.min(options.length * 34 + 16, 224);
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < estimatedHeight && spaceAbove > spaceBelow);
      }
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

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

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 rounded-[var(--admin-radius-sm)] border bg-[var(--admin-surface)] text-left text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--admin-surface-creme)] disabled:opacity-50 ${
          compact ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs"
        } ${
          open
            ? "border-[var(--admin-primary)] ring-2 ring-[#5b2d90]/15"
            : "border-[var(--admin-border)] hover:border-[var(--admin-primary)]"
        }`}
      >
        <span className="truncate font-medium">
          {selected ? selected.label : placeholder}
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-3.5 w-3.5 shrink-0 text-[var(--admin-primary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute left-0 z-40 max-h-56 w-full min-w-[160px] overflow-y-auto rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1 text-xs shadow-lg ${
            openUpward ? "bottom-full mb-1" : "mt-1"
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left transition-colors ${
                    isSelected
                      ? "bg-[var(--admin-primary-soft)] font-semibold text-[var(--admin-primary)]"
                      : "text-[var(--admin-text)] hover:bg-[var(--admin-surface-creme)]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <span className="text-[11px] font-bold text-[var(--admin-primary)]">✓</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
