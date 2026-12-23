"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LEAD_SOURCES, type LeadSourceValue } from "@/lib/crmConstants";
import {
  IMPORT_FIELD_LABELS,
  type AnalyzedImportRow,
  type ImportFieldKey,
  type ImportRowStatus,
  type LeadColumnMapping,
  type MappingMatchSource,
} from "@/lib/leadImport";

export interface StaffOption {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "STAFF";
}

export interface ImportBatchHistoryItem {
  id: string;
  sourceType: string;
  sourceLabel: string;
  totalRows: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  duplicatePolicy: string;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
}

type UiMatchSource = MappingMatchSource | "manual";

interface PreviewResponse {
  sourceType: "GOOGLE_SHEET_LINK" | "CSV_UPLOAD";
  sourceLabel: string;
  headers: string[];
  suggestedMapping: LeadColumnMapping;
  appliedMapping: LeadColumnMapping;
  matchSources?: Partial<Record<ImportFieldKey, UiMatchSource>>;
  columnSamples?: Record<string, string>;
  headerRowNumber?: number;
  skippedLeadingRows?: number;
  totalRows: number;
  validCount: number;
  duplicateDbCount: number;
  duplicateInFileCount: number;
  duplicateCount: number;
  invalidCount: number;
  rows: AnalyzedImportRow[];
}

interface CommitRowError {
  rowNumber: number;
  name: string;
  reason: string;
}

interface CommitResponse {
  batch: ImportBatchHistoryItem;
  imported: number;
  updated: number;
  skipped: number;
  failed: number;
  rowErrors: CommitRowError[];
}

interface BulkLeadImporterProps {
  staffUsers: StaffOption[];
  initialHistory: ImportBatchHistoryItem[];
}

type SourceTab = "GOOGLE_SHEET" | "CSV_FILE";
type DuplicatePolicy = "SKIP" | "UPDATE" | "IMPORT_ANYWAY";
type RowFilter = "ALL" | ImportRowStatus;

const MAPPING_FIELDS: { key: ImportFieldKey; required: boolean }[] = [
  { key: "name", required: true },
  { key: "lastName", required: false },
  { key: "phone", required: true },
  { key: "email", required: false },
  { key: "destination", required: false },
  { key: "travelDates", required: false },
  { key: "numTravelers", required: false },
  { key: "additionalDetails", required: false },
];

function truncateSample(value: string, maxLen = 40): string {
  if (value.length <= maxLen) return value;
  return `${value.slice(0, maxLen - 3)}...`;
}

function getFieldMatchBadge(
  source: UiMatchSource | undefined,
  isMapped: boolean,
  required: boolean,
): { label: string; className: string } {
  if (!isMapped) {
    if (required) {
      return {
        label: "Needs Selection",
        className: "border border-black bg-black text-white",
      };
    }
    return {
      label: "Optional",
      className: "border border-neutral-400 bg-white text-neutral-700",
    };
  }
  if (source === "value") {
    return {
      label: "Auto (Value)",
      className: "border border-black bg-neutral-200 text-black",
    };
  }
  if (source === "manual") {
    return {
      label: "Manual",
      className: "border border-black bg-white text-black",
    };
  }
  return {
    label: "Auto-matched",
    className: "border border-black bg-neutral-100 text-black",
  };
}

const SAMPLE_CSV_CONTENT = [
  "Full Name,Phone,Email,Destination,Travel Dates,Pax,Notes",
  '"Meera Nair","+91 98450-11223","meera.nair@example.com","Meghalaya 6D/5N","Feb 2027",2,"Prefers vegetarian meals"',
  '"Arjun Menon","9447012345","arjun.menon@example.com","Strangers Camp - Ziro Valley","Mar 2027",1,"Solo traveller inquiry"',
].join("\n");

const MAX_CSV_SIZE_BYTES = 5 * 1024 * 1024;

function formatHistoryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(status: ImportRowStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "VALID":
      return {
        label: "[VALID]",
        className: "border border-black bg-white text-black",
      };
    case "DUPLICATE_DB":
      return {
        label: "[DUPLICATE: DB]",
        className: "border border-black bg-neutral-200 text-black",
      };
    case "DUPLICATE_IN_FILE":
      return {
        label: "[DUPLICATE: FILE]",
        className: "border border-black bg-neutral-200 text-black",
      };
    case "INVALID":
      return {
        label: "[INVALID]",
        className: "border border-black bg-black text-white",
      };
  }
}

function formatSourceLabel(label: string): string {
  if (label.length <= 52) return label;
  return `${label.slice(0, 49)}...`;
}

export function BulkLeadImporter({
  staffUsers,
  initialHistory,
}: BulkLeadImporterProps) {
  const router = useRouter();
  const busyRef = useRef(false);
  const previewSeqRef = useRef(0);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sourceTab, setSourceTab] = useState<SourceTab>("GOOGLE_SHEET");
  const [sheetUrl, setSheetUrl] = useState("");
  const [csvFileName, setCsvFileName] = useState("");
  const [csvText, setCsvText] = useState("");

  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [mapping, setMapping] = useState<LeadColumnMapping>({});
  const [rowFilter, setRowFilter] = useState<RowFilter>("ALL");

  const [duplicatePolicy, setDuplicatePolicy] = useState<DuplicatePolicy>("SKIP");
  const [defaultSource, setDefaultSource] = useState<LeadSourceValue>("OTHER");
  const [assignedToUserId, setAssignedToUserId] = useState("");
  const [enrollInDrip, setEnrollInDrip] = useState(false);

  const [commitResult, setCommitResult] = useState<CommitResponse | null>(null);
  const [history, setHistory] = useState<ImportBatchHistoryItem[]>(initialHistory);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    if (!preview) return [];
    if (rowFilter === "ALL") return preview.rows;
    return preview.rows.filter((r) => r.status === rowFilter);
  }, [preview, rowFilter]);

  const missingRequiredMappings = useMemo(
    () =>
      MAPPING_FIELDS.filter((f) => f.required && !mapping[f.key]).map(
        (f) => IMPORT_FIELD_LABELS[f.key],
      ),
    [mapping],
  );

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sample-leads-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setNotice(null);
    const file = e.target.files?.[0];
    if (!file) {
      setCsvFileName("");
      setCsvText("");
      return;
    }

    if (file.size > MAX_CSV_SIZE_BYTES) {
      setError("CSV file exceeds the 5 MB limit. Please upload a smaller file.");
      setCsvFileName("");
      setCsvText("");
      return;
    }

    const text = await file.text();
    setCsvFileName(file.name);
    setCsvText(text);
    setNotice(`Loaded "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB). Click Preview CSV to check rows.`);
  };

  const runPreview = async (
    customMapping?: LeadColumnMapping,
    options?: { allowConcurrent?: boolean },
  ) => {
    if (busyRef.current && !options?.allowConcurrent) return;
    setError(null);
    setNotice(null);

    const payload: {
      sheetUrl?: string;
      csvText?: string;
      fileName?: string;
      columnMapping?: Record<string, string>;
    } = {};

    if (sourceTab === "GOOGLE_SHEET") {
      const trimmedUrl = sheetUrl.trim();
      if (!trimmedUrl) {
        setError("Paste a Google Sheets URL before previewing.");
        return;
      }
      payload.sheetUrl = trimmedUrl;
    } else {
      if (!csvText.trim()) {
        setError("Choose a CSV file before previewing.");
        return;
      }
      payload.csvText = csvText;
      payload.fileName = csvFileName || "uploaded.csv";
    }

    if (customMapping) {
      const cleaned: Record<string, string> = {};
      for (const [k, v] of Object.entries(customMapping)) {
        if (v) cleaned[k] = v;
      }
      payload.columnMapping = cleaned;
    }

    const requestId = ++previewSeqRef.current;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/leads/import/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (requestId !== previewSeqRef.current) return;
      if (!res.ok) {
        setError(data.error ?? "Failed to preview import source.");
        return;
      }

      const previewData = data as PreviewResponse;
      setPreview(previewData);
      setMapping(previewData.appliedMapping ?? previewData.suggestedMapping ?? {});
      setRowFilter("ALL");
      setStep(2);

      const skippedNote =
        (previewData.skippedLeadingRows ?? 0) > 0
          ? ` Skipped ${previewData.skippedLeadingRows} leading blank/title row(s) (header detected at row ${previewData.headerRowNumber}).`
          : "";

      setNotice(
        customMapping
          ? `Preview updated with your selected column mapping.${skippedNote}`
          : `Analyzed ${previewData.totalRows} row(s).${skippedNote} Review mapping and duplicates before importing.`,
      );
    } catch {
      if (requestId !== previewSeqRef.current) return;
      setError("Network error while previewing leads. Please try again.");
    } finally {
      if (requestId === previewSeqRef.current) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  };

  const handleMappingChange = (field: ImportFieldKey, headerValue: string) => {
    const nextMapping: LeadColumnMapping = {
      ...mapping,
      [field]: headerValue || undefined,
    };
    setMapping(nextMapping);
    // Auto re-run preview immediately so counters, badges, and row reasons stay accurate
    void runPreview(nextMapping, { allowConcurrent: true });
  };

  const handleCommit = async () => {
    if (busyRef.current || !preview) return;
    setError(null);
    setNotice(null);

    if (missingRequiredMappings.length > 0) {
      setError(
        `Map required columns before importing: ${missingRequiredMappings.join(", ")}.`,
      );
      return;
    }

    const rowsToSend = preview.rows
      .filter((r) => r.status !== "INVALID")
      .map((r) => ({
        rowNumber: r.rowNumber,
        name: r.data.name,
        phone: r.data.phone,
        email: r.data.email,
        destination: r.data.destination,
        travelDates: r.data.travelDates,
        numTravelers: r.data.numTravelers,
        additionalDetails: r.data.additionalDetails,
      }));

    if (rowsToSend.length === 0) {
      setError("No valid rows available to import. Fix invalid rows or adjust column mapping.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/leads/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: preview.sourceType,
          sourceLabel: preview.sourceLabel,
          rows: rowsToSend,
          duplicatePolicy,
          defaultSource,
          assignedToUserId: assignedToUserId || null,
          enrollInDrip,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to commit lead import.");
        return;
      }

      const result = data as CommitResponse;
      setCommitResult(result);
      setHistory((prev) => [result.batch, ...prev].slice(0, 20));
      setStep(3);
      router.refresh();
    } catch {
      setError("Network error while committing leads. Please try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const resetWizard = () => {
    setStep(1);
    setPreview(null);
    setMapping({});
    setRowFilter("ALL");
    setCommitResult(null);
    setError(null);
    setNotice(null);
  };

  const eligibleRowCount = preview
    ? preview.rows.filter((r) => r.status !== "INVALID").length
    : 0;

  return (
    <div className="space-y-6 bg-white text-black">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs">
            <Link href="/crm" className="underline">
              CRM
            </Link>{" "}
            /{" "}
            <Link href="/crm/leads" className="underline">
              Leads
            </Link>{" "}
            / <span>Bulk Import</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Bulk Lead Import</h1>
          <p className="mt-1 text-xs">
            Import leads from a Google Sheets link or CSV file with automatic duplicate checks.
          </p>
        </div>
        <Link
          href="/crm/leads"
          className="border border-black px-3 py-1.5 text-xs font-bold"
        >
          ← Back to Leads
        </Link>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 border border-black text-xs">
        {[
          { num: 1 as const, label: "01. Source" },
          { num: 2 as const, label: "02. Preview & Duplicates" },
          { num: 3 as const, label: "03. Result Summary" },
        ].map((item, idx) => (
          <div
            key={item.num}
            className={`px-3 py-2.5 font-bold ${idx > 0 ? "border-l border-black" : ""} ${
              step === item.num ? "bg-black text-white" : "bg-white text-black"
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>

      {/* Feedback banners */}
      {error && (
        <div
          role="alert"
          className="border-2 border-black bg-neutral-100 px-4 py-3 text-xs font-bold"
        >
          [ERROR] {error}
        </div>
      )}
      {notice && !error && (
        <div className="border border-black bg-white px-4 py-2.5 text-xs">
          [INFO] {notice}
        </div>
      )}

      {/* STEP 1: SOURCE */}
      {step === 1 && (
        <div className="space-y-4 border border-black bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSourceTab("GOOGLE_SHEET");
                  setError(null);
                  setNotice(null);
                }}
                className={`border border-black px-3 py-1.5 text-xs font-bold ${
                  sourceTab === "GOOGLE_SHEET"
                    ? "bg-black text-white"
                    : "bg-white text-black"
                }`}
              >
                Paste Google Sheets Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceTab("CSV_FILE");
                  setError(null);
                  setNotice(null);
                }}
                className={`border border-black px-3 py-1.5 text-xs font-bold ${
                  sourceTab === "CSV_FILE"
                    ? "bg-black text-white"
                    : "bg-white text-black"
                }`}
              >
                Upload CSV File
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="border border-black px-3 py-1.5 text-xs underline"
            >
              Download Sample CSV Template
            </button>
          </div>

          {sourceTab === "GOOGLE_SHEET" ? (
            <div className="space-y-3">
              <label
                htmlFor="google-sheet-url"
                className="block text-xs font-bold uppercase"
              >
                Google Sheets URL
              </label>
              <input
                id="google-sheet-url"
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit#gid=0"
                className="w-full border border-black px-3 py-2 text-sm"
              />
              <p className="text-xs">
                Tip: In Google Sheets, set sharing to{" "}
                <strong>&quot;Anyone with the link → Viewer&quot;</strong> so the CRM can fetch rows.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => runPreview()}
                className="border border-black bg-black px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? "Fetching & Checking..." : "Preview Google Sheet →"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <label
                htmlFor="csv-upload-input"
                className="block text-xs font-bold uppercase"
              >
                Choose CSV File (.csv, max 5 MB, max 1,000 rows)
              </label>
              <input
                id="csv-upload-input"
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="block w-full border border-black p-2 text-xs"
              />
              {csvFileName && (
                <p className="text-xs">
                  Selected file: <strong>{csvFileName}</strong>
                </p>
              )}
              <button
                type="button"
                disabled={busy || !csvText}
                onClick={() => runPreview()}
                className="border border-black bg-black px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? "Analyzing CSV..." : "Preview CSV →"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: PREVIEW & DUPLICATE REVIEW */}
      {step === 2 && preview && (
        <div className="space-y-5">
          {/* Plain-English alert for unmapped required columns */}
          {missingRequiredMappings.length > 0 && (
            <div
              role="alert"
              className="space-y-1 border-2 border-black bg-neutral-100 px-4 py-3 text-xs"
            >
              <p className="font-bold uppercase">Action Required — Column Matching</p>
              {missingRequiredMappings.map((label) => (
                <p key={label}>
                  Could not detect <strong>{label}</strong> column — please select it below.
                </p>
              ))}
            </div>
          )}

          {/* Summary counters */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-black bg-white p-4">
              <p className="text-[11px] font-bold uppercase">Total Rows</p>
              <p className="mt-1 text-2xl font-bold">{preview.totalRows}</p>
            </div>
            <div className="border border-black bg-white p-4">
              <p className="text-[11px] font-bold uppercase">Ready to Import</p>
              <p className="mt-1 text-2xl font-bold">{preview.validCount}</p>
            </div>
            <div className="border border-black bg-neutral-100 p-4">
              <p className="text-[11px] font-bold uppercase">Duplicates Found</p>
              <p className="mt-1 text-2xl font-bold">{preview.duplicateCount}</p>
              <p className="text-[11px]">
                {preview.duplicateDbCount} DB / {preview.duplicateInFileCount} in file
              </p>
            </div>
            <div className="border border-black bg-white p-4">
              <p className="text-[11px] font-bold uppercase">Invalid Rows</p>
              <p className="mt-1 text-2xl font-bold">{preview.invalidCount}</p>
            </div>
          </div>

          {/* Column mapping */}
          <div className="space-y-3 border border-black bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black pb-2">
              <div>
                <h2 className="text-sm font-bold uppercase">Column Mapping</h2>
                <p className="text-[11px] text-neutral-700">
                  Preview updates automatically when you change a dropdown.
                  {(preview.skippedLeadingRows ?? 0) > 0
                    ? ` (Header detected on row ${preview.headerRowNumber})`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runPreview(mapping)}
                className="border border-black px-3 py-1 text-xs font-bold disabled:opacity-50"
              >
                {busy ? "Re-checking..." : "Re-check Preview"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MAPPING_FIELDS.map(({ key, required }) => {
                const selectedHeader = mapping[key] ?? "";
                const badge = getFieldMatchBadge(
                  preview.matchSources?.[key],
                  Boolean(selectedHeader),
                  required,
                );
                const sampleText = selectedHeader
                  ? preview.columnSamples?.[selectedHeader] ?? ""
                  : "";

                return (
                  <div
                    key={key}
                    className={`border p-2.5 ${
                      required && !selectedHeader
                        ? "border-2 border-black bg-neutral-100"
                        : "border-neutral-300 bg-white"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                      <label
                        htmlFor={`map-${key}`}
                        className="text-xs font-bold"
                      >
                        {IMPORT_FIELD_LABELS[key]}
                        {required ? " *" : ""}
                      </label>
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[10px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <select
                      id={`map-${key}`}
                      value={selectedHeader}
                      onChange={(e) => handleMappingChange(key, e.target.value)}
                      className="w-full border border-black bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="">— Not Mapped —</option>
                      {preview.headers.map((header) => {
                        const optSample = preview.columnSamples?.[header];
                        const shortSample = optSample
                          ? ` (e.g., ${truncateSample(optSample, 24)})`
                          : "";
                        return (
                          <option key={header} value={header}>
                            {header}
                            {shortSample}
                          </option>
                        );
                      })}
                    </select>
                    <p
                      className="mt-1 truncate text-[11px] text-neutral-700"
                      title={sampleText || undefined}
                    >
                      {selectedHeader
                        ? sampleText
                          ? `Sample: ${sampleText}`
                          : "Sample: (empty values)"
                        : required
                          ? "Select the matching column above."
                          : "Optional — leave unmapped if not in sheet."}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Import options */}
          <div className="space-y-3 border border-black bg-white p-4">
            <h2 className="border-b border-black pb-2 text-sm font-bold uppercase">
              Import Options
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="duplicate-policy"
                  className="mb-1 block text-xs font-bold"
                >
                  Duplicate Policy
                </label>
                <select
                  id="duplicate-policy"
                  value={duplicatePolicy}
                  onChange={(e) =>
                    setDuplicatePolicy(e.target.value as DuplicatePolicy)
                  }
                  className="w-full border border-black bg-white px-2 py-1.5 text-xs"
                >
                  <option value="SKIP">Skip Duplicates (Default)</option>
                  <option value="UPDATE">Update Existing Lead</option>
                  <option value="IMPORT_ANYWAY">Import Anyway</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="default-source"
                  className="mb-1 block text-xs font-bold"
                >
                  Default Lead Source
                </label>
                <select
                  id="default-source"
                  value={defaultSource}
                  onChange={(e) =>
                    setDefaultSource(e.target.value as LeadSourceValue)
                  }
                  className="w-full border border-black bg-white px-2 py-1.5 text-xs"
                >
                  {LEAD_SOURCES.map((src) => (
                    <option key={src.value} value={src.value}>
                      {src.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="assign-staff"
                  className="mb-1 block text-xs font-bold"
                >
                  Assign to Staff (Optional)
                </label>
                <select
                  id="assign-staff"
                  value={assignedToUserId}
                  onChange={(e) => setAssignedToUserId(e.target.value)}
                  className="w-full border border-black bg-white px-2 py-1.5 text-xs"
                >
                  <option value="">Unassigned</option>
                  {staffUsers.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name} ({staff.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 pt-1 text-xs">
              <input
                type="checkbox"
                checked={enrollInDrip}
                onChange={(e) => setEnrollInDrip(e.target.checked)}
              />
              <span>Enroll imported leads in active drip sequence</span>
            </label>
          </div>

          {/* Filterable preview table */}
          <div className="border border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black p-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "ALL", label: `All (${preview.totalRows})` },
                    { key: "VALID", label: `Valid (${preview.validCount})` },
                    {
                      key: "DUPLICATE_DB",
                      label: `DB Dup (${preview.duplicateDbCount})`,
                    },
                    {
                      key: "DUPLICATE_IN_FILE",
                      label: `File Dup (${preview.duplicateInFileCount})`,
                    },
                    { key: "INVALID", label: `Invalid (${preview.invalidCount})` },
                  ] as { key: RowFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setRowFilter(f.key)}
                    className={`border border-black px-2.5 py-1 text-[11px] font-bold ${
                      rowFilter === f.key
                        ? "bg-black text-white"
                        : "bg-white text-black"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px]">
                Source: <strong>{formatSourceLabel(preview.sourceLabel)}</strong>
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-black bg-neutral-100">
                    <th className="p-2 font-bold">Row</th>
                    <th className="p-2 font-bold">Status</th>
                    <th className="p-2 font-bold">Name</th>
                    <th className="p-2 font-bold">Phone</th>
                    <th className="p-2 font-bold">Email</th>
                    <th className="p-2 font-bold">Destination</th>
                    <th className="p-2 font-bold">Pax</th>
                    <th className="p-2 font-bold">Details / Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-4 text-center">
                        No rows match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const badge = getStatusBadge(row.status);
                      return (
                        <tr
                          key={row.rowIndex}
                          className={`border-b border-black last:border-b-0 ${
                            row.status === "DUPLICATE_DB" ||
                            row.status === "DUPLICATE_IN_FILE"
                              ? "bg-neutral-50"
                              : row.status === "INVALID"
                                ? "bg-neutral-100"
                                : "bg-white"
                          }`}
                        >
                          <td className="p-2 font-mono">{row.rowNumber}</td>
                          <td className="whitespace-nowrap p-2">
                            <span
                              className={`inline-block px-1.5 py-0.5 font-mono text-[10px] font-bold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="p-2">{row.data.name || "—"}</td>
                          <td className="p-2 font-mono">{row.data.phone || "—"}</td>
                          <td className="p-2">{row.data.email || "—"}</td>
                          <td className="p-2">{row.data.destination || "—"}</td>
                          <td className="p-2">{row.data.numTravelers ?? "—"}</td>
                          <td
                            className={`p-2 ${row.status === "INVALID" ? "font-bold" : ""}`}
                          >
                            {row.reason ?? "Ready to import"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-black bg-white p-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(1)}
              className="border border-black px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              ← Change Source
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs">
                Sending <strong>{eligibleRowCount}</strong> non-invalid row(s) with{" "}
                <strong>{duplicatePolicy}</strong> policy.
              </span>
              <button
                type="button"
                disabled={
                  busy ||
                  eligibleRowCount === 0 ||
                  missingRequiredMappings.length > 0
                }
                onClick={handleCommit}
                className="border border-black bg-black px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? "Importing Leads..." : "Import Leads"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: RESULT SUMMARY */}
      {step === 3 && commitResult && (
        <div className="space-y-5 border border-black bg-white p-5">
          <div className="border-b border-black pb-3">
            <p className="text-xs font-bold uppercase">Import Complete</p>
            <h2 className="mt-1 text-xl font-bold">
              Batch Summary — {formatSourceLabel(commitResult.batch.sourceLabel)}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-black p-4">
              <p className="text-[11px] font-bold uppercase">Imported</p>
              <p className="mt-1 text-2xl font-bold">{commitResult.imported}</p>
            </div>
            <div className="border border-black p-4">
              <p className="text-[11px] font-bold uppercase">Updated</p>
              <p className="mt-1 text-2xl font-bold">{commitResult.updated}</p>
            </div>
            <div className="border border-black p-4">
              <p className="text-[11px] font-bold uppercase">Skipped</p>
              <p className="mt-1 text-2xl font-bold">{commitResult.skipped}</p>
            </div>
            <div className="border border-black p-4">
              <p className="text-[11px] font-bold uppercase">Failed</p>
              <p className="mt-1 text-2xl font-bold">{commitResult.failed}</p>
            </div>
          </div>

          {commitResult.rowErrors.length > 0 && (
            <div className="border border-black">
              <p className="border-b border-black bg-neutral-100 px-3 py-2 text-xs font-bold uppercase">
                Row Errors ({commitResult.rowErrors.length})
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-black">
                      <th className="p-2 font-bold">Row</th>
                      <th className="p-2 font-bold">Name</th>
                      <th className="p-2 font-bold">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commitResult.rowErrors.map((err, idx) => (
                      <tr
                        key={`${err.rowNumber}-${idx}`}
                        className="border-b border-black last:border-b-0"
                      >
                        <td className="p-2 font-mono">{err.rowNumber}</td>
                        <td className="p-2">{err.name}</td>
                        <td className="p-2">{err.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/crm/leads"
              className="border border-black bg-black px-4 py-2 text-xs font-bold text-white"
            >
              View Leads →
            </Link>
            <button
              type="button"
              onClick={resetWizard}
              className="border border-black px-4 py-2 text-xs font-bold"
            >
              Import Another File
            </button>
          </div>
        </div>
      )}

      {/* RECENT IMPORT HISTORY */}
      <div className="border border-black bg-white">
        <div className="flex items-center justify-between border-b border-black p-3">
          <h2 className="text-sm font-bold uppercase">Recent Import History</h2>
          <span className="text-[11px]">Latest {history.length} batch(es)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black bg-neutral-100">
                <th className="p-2 font-bold">Date</th>
                <th className="p-2 font-bold">Source</th>
                <th className="p-2 font-bold">File / Sheet</th>
                <th className="p-2 font-bold">Policy</th>
                <th className="p-2 font-bold">Total</th>
                <th className="p-2 font-bold">Imported</th>
                <th className="p-2 font-bold">Updated</th>
                <th className="p-2 font-bold">Skipped</th>
                <th className="p-2 font-bold">Failed</th>
                <th className="p-2 font-bold">By</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-4 text-center">
                    No bulk imports recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-black last:border-b-0"
                  >
                    <td className="whitespace-nowrap p-2 font-mono">
                      {formatHistoryDate(item.createdAt)}
                    </td>
                    <td className="whitespace-nowrap p-2">
                      {item.sourceType === "GOOGLE_SHEET_LINK"
                        ? "Google Sheet"
                        : "CSV"}
                    </td>
                    <td className="p-2" title={item.sourceLabel}>
                      {formatSourceLabel(item.sourceLabel)}
                    </td>
                    <td className="p-2 font-mono">{item.duplicatePolicy}</td>
                    <td className="p-2">{item.totalRows}</td>
                    <td className="p-2 font-bold">{item.importedCount}</td>
                    <td className="p-2">{item.updatedCount}</td>
                    <td className="p-2">{item.skippedCount}</td>
                    <td className="p-2">{item.failedCount}</td>
                    <td className="whitespace-nowrap p-2">
                      {item.createdByName}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
