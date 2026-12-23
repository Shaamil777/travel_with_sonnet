"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";

export interface PackageDestinationPickerProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
}

interface PickerPackage {
  slug: string;
  title: string;
  status: string;
}

interface MatchedValue {
  selectedTitles: string[];
  isCustom: boolean;
}

const ALLOWED_STATUSES = new Set(["Published", "Upcoming", "Fully booked"]);
const CUSTOM_OPTION_VALUE = "__CUSTOM_DESTINATION__";
const MAX_PACKAGES = 2;
const MAX_DESTINATION_LENGTH = 160;

function matchValueToPackages(
  rawValue: string,
  packages: PickerPackage[],
): MatchedValue {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { selectedTitles: [], isCustom: false };
  }

  const titles = packages.map((pkg) => pkg.title);

  // Match a single whole title first (handles titles containing commas).
  for (const title of titles) {
    if (trimmed === title) {
      return { selectedTitles: [title], isCustom: false };
    }
  }

  // Match two distinct whole titles joined with ", " without splitting on commas.
  for (let i = 0; i < titles.length; i++) {
    const first = titles[i];
    if (!trimmed.startsWith(`${first}, `)) continue;
    const remainder = trimmed.slice(first.length + 2);
    for (let j = 0; j < titles.length; j++) {
      if (i === j) continue;
      if (remainder === titles[j]) {
        return { selectedTitles: [first, titles[j]], isCustom: false };
      }
    }
  }

  return { selectedTitles: [], isCustom: true };
}

export function PackageDestinationPicker({
  id,
  value,
  onChange,
  label,
}: PackageDestinationPickerProps) {
  const [packages, setPackages] = useState<PickerPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [manualCustomMode, setManualCustomMode] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadPackages() {
      try {
        const res = await fetch("/api/packages", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as { packages?: unknown };
        if (!active) return;

        const rawList = Array.isArray(data?.packages) ? data.packages : [];
        const eligible: PickerPackage[] = [];
        const seenTitles = new Set<string>();

        for (const item of rawList) {
          if (!item || typeof item !== "object") continue;
          const record = item as Record<string, unknown>;
          const slug = typeof record.slug === "string" ? record.slug : "";
          const title = typeof record.title === "string" ? record.title.trim() : "";
          const status = typeof record.status === "string" ? record.status : "";
          if (!slug || !title || !ALLOWED_STATUSES.has(status)) continue;
          if (seenTitles.has(title)) continue;
          seenTitles.add(title);
          eligible.push({ slug, title, status });
        }

        setPackages(eligible);
        setFetchFailed(false);
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setFetchFailed(true);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPackages();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const matched = useMemo(
    () => matchValueToPackages(value, packages),
    [value, packages],
  );

  const selectedTitles = matched.selectedTitles;
  const showCustomInput = manualCustomMode || matched.isCustom;
  const availablePackages = useMemo(
    () => packages.filter((pkg) => !selectedTitles.includes(pkg.title)),
    [packages, selectedTitles],
  );

  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const choice = e.target.value;
    if (!choice) return;

    if (choice === CUSTOM_OPTION_VALUE) {
      setLimitError(null);
      setManualCustomMode(true);
      onChange("");
      return;
    }

    if (selectedTitles.length >= MAX_PACKAGES) {
      setLimitError(
        "You can select up to 2 packages. Remove a package to choose another.",
      );
      return;
    }

    if (selectedTitles.includes(choice)) {
      return;
    }

    const nextSelected = [...selectedTitles, choice];
    const joined = nextSelected.join(", ");

    if (selectedTitles.length === 1 && joined.length > MAX_DESTINATION_LENGTH) {
      setLimitError(
        `Cannot add "${choice}" because the combined destination (${joined.length} characters) exceeds the ${MAX_DESTINATION_LENGTH}-character limit.`,
      );
      return;
    }

    setLimitError(null);
    onChange(joined);
  };

  const handleRemoveTitle = (titleToRemove: string) => {
    setLimitError(null);
    const nextSelected = selectedTitles.filter((title) => title !== titleToRemove);
    onChange(nextSelected.join(", "));
  };

  const handleCustomChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLimitError(null);
    setManualCustomMode(true);
    onChange(e.target.value);
  };

  const handleBackToPackages = () => {
    setLimitError(null);
    setManualCustomMode(false);
    if (matched.isCustom) {
      onChange("");
    }
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold uppercase">
        {label}
      </label>

      {loading ? (
        <div>
          <input
            id={id}
            type="text"
            value={value}
            readOnly
            disabled
            placeholder="Loading packages..."
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-black/70">Loading packages...</p>
        </div>
      ) : fetchFailed ? (
        <div>
          <input
            id={id}
            type="text"
            maxLength={MAX_DESTINATION_LENGTH}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Enter destination"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <p className="mt-1 text-xs text-black/70">
            Could not load packages — enter your destination manually.
          </p>
        </div>
      ) : showCustomInput ? (
        <div className="space-y-2">
          <input
            id={id}
            type="text"
            maxLength={MAX_DESTINATION_LENGTH}
            value={value}
            onChange={handleCustomChange}
            placeholder="Enter custom destination"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={handleBackToPackages}
              className="border border-black bg-white px-3 py-1 font-medium text-black hover:opacity-70"
            >
              Back to packages
            </button>
            <span className="text-black/70">
              {value.length}/{MAX_DESTINATION_LENGTH}
            </span>
          </div>
        </div>
      ) : (
        <div>
          {selectedTitles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {selectedTitles.map((title) => (
                <span
                  key={title}
                  className="inline-flex items-center gap-2 border border-black bg-white px-2.5 py-1 text-xs font-medium text-black"
                >
                  <span className="break-words">{title}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTitle(title)}
                    aria-label={`Remove ${title}`}
                    className="font-bold leading-none hover:opacity-60"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <select
            id={id}
            value=""
            onChange={handleSelectChange}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="">
              {selectedTitles.length >= MAX_PACKAGES
                ? "Maximum 2 packages selected"
                : selectedTitles.length === 1
                  ? "Add a second package (optional)..."
                  : "Select a package..."}
            </option>
            {availablePackages.map((pkg) => (
              <option
                key={pkg.slug}
                value={pkg.title}
                disabled={selectedTitles.length >= MAX_PACKAGES}
              >
                {pkg.status === "Published"
                  ? pkg.title
                  : `${pkg.title} (${pkg.status})`}
              </option>
            ))}
            <option value={CUSTOM_OPTION_VALUE}>
              Custom / Other Destination
            </option>
          </select>

          {packages.length === 0 && (
            <p className="mt-1 text-xs text-black/70">
              No active packages available — choose Custom / Other Destination.
            </p>
          )}

          {limitError && (
            <p
              role="alert"
              className="mt-2 border border-black bg-white px-2.5 py-1.5 text-xs font-bold text-black"
            >
              {limitError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
