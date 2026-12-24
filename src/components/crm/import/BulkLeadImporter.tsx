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
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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

const DUPLICATE_POLICY_OPTIONS = [
  { value: "SKIP", label: "Skip Duplicates (Default)" },
  { value: "UPDATE", label: "Update Existing Lead" },
  { value: "IMPORT_ANYWAY", label: "Import Anyway" },
];

const LEAD_SOURCE_OPTIONS = LEAD_SOURCES.map((src) => ({
  value: src.value,
  label: src.label,
}));

const PRIMARY_BTN_CLASS =
  "rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)] disabled:opacity-50";

const SECONDARY_BTN_CLASS =
  "rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] disabled:opacity-50";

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
        className:
          "border-[var(--admin-accent)]/60 bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
      };
    }
    return {
      label: "Optional",
      className:
        "border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]",
    };
  }
  if (source === "manual") {
    return {
      label: "Manual",
      className:
        "border-[var(--admin-primary)]/25 bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
    };
  }
  return {
    label: "Auto-matched",
    className:
      "border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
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
        label: "Valid",
        className:
          "border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
      };
    case "DUPLICATE_DB":
      return {
        label: "Duplicate: DB",
        className:
          "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
      };
    case "DUPLICATE_IN_FILE":
      return {
        label: "Duplicate: File",
        className:
          "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
      };
    case "INVALID":
      return {
        label: "Invalid",
        className:
          "border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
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

  const staffSelectOptions = useMemo(
    () => [
      { value: "", label: "Unassigned" },
      ...staffUsers.map((staff) => ({
        value: staff.id,
        label: `${staff.name} (${staff.role})`,
      })),
    ],
    [staffUsers],
  );

  const mappingSelectOptions = useMemo(() => {
    if (!preview) return [];
    return [
      { value: "", label: "— Not Mapped —" },
      ...preview.headers.map((header) => {
        const optSample = preview.columnSamples?.[header];
        const shortSample = optSample
          ? ` (e.g., ${truncateSample(optSample, 24)})`
          : "";
        return {
          value: header,
          label: `${header}${shortSample}`,
        };
      }),
    ];
  }, [preview]);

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
    setNotice(
      `Loaded "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB). Click Preview CSV to check rows.`,
    );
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
      setError(
        "No valid rows available to import. Fix invalid rows or adjust column mapping.",
      );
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
    <div className="min-w-0 max-w-full space-y-6 text-[var(--admin-text)]">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--admin-border)] pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[var(--admin-text-muted)]">
            <Link
              href="/crm"
              className="underline decoration-[var(--admin-border)] underline-offset-2 hover:text-[var(--admin-primary)]"
            >
              CRM
            </Link>{" "}
            /{" "}
            <Link
              href="/crm/leads"
              className="underline decoration-[var(--admin-border)] underline-offset-2 hover:text-[var(--admin-primary)]"
            >
              Leads
            </Link>{" "}
            / <span className="text-[var(--admin-text)]">Bulk Import</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Bulk Lead Import
          </h1>
          <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
            Import leads from a Google Sheets link or CSV file with automatic duplicate checks.
          </p>
        </div>
        <Button asChild size="sm" variant="secondary" className={SECONDARY_BTN_CLASS}>
          <Link href="/crm/leads">← Back to Leads</Link>
        </Button>
      </div>

      {/* Stepper */}
      <div
        aria-label="Import steps"
        className="grid grid-cols-1 overflow-hidden rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs shadow-[var(--admin-shadow-sm)] sm:grid-cols-3"
      >
        {[
          { num: 1 as const, label: "01. Source" },
          { num: 2 as const, label: "02. Preview & Duplicates" },
          { num: 3 as const, label: "03. Result Summary" },
        ].map((item, idx) => {
          const isActive = step === item.num;
          const isCompleted = step > item.num;
          return (
            <div
              key={item.num}
              className={`px-3.5 py-2.5 font-semibold transition-colors ${
                idx > 0
                  ? "border-t border-[var(--admin-border)] sm:border-t-0 sm:border-l"
                  : ""
              } ${
                isActive
                  ? "bg-[var(--admin-primary)] text-white"
                  : isCompleted
                    ? "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
                    : "bg-[var(--admin-surface-creme)]/60 text-[var(--admin-text-muted)]"
              }`}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      {/* Feedback banners */}
      {error && (
        <div
          role="alert"
          className="break-words rounded-[var(--admin-radius-md)] border border-[var(--admin-danger)]/35 bg-[var(--admin-danger-bg)] px-4 py-3 text-xs font-semibold text-[var(--admin-danger)] shadow-[var(--admin-shadow-sm)]"
        >
          {error}
        </div>
      )}
      {notice && !error && (
        <div
          role="status"
          className="break-words rounded-[var(--admin-radius-md)] border border-[var(--admin-primary)]/20 bg-[var(--admin-primary-soft)] px-4 py-2.5 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]"
        >
          <strong className="font-semibold text-[var(--admin-primary)]">Note:</strong>{" "}
          {notice}
        </div>
      )}

      {/* STEP 1: SOURCE */}
      {step === 1 && (
        <Card className="min-w-0 gap-4 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] sm:p-5">
          <div className="flex flex-col gap-3 border-b border-[var(--admin-border)] pb-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={sourceTab === "GOOGLE_SHEET" ? "default" : "secondary"}
                onClick={() => {
                  setSourceTab("GOOGLE_SHEET");
                  setError(null);
                  setNotice(null);
                }}
                className={
                  sourceTab === "GOOGLE_SHEET" ? PRIMARY_BTN_CLASS : SECONDARY_BTN_CLASS
                }
              >
                Paste Google Sheets Link
              </Button>
              <Button
                type="button"
                size="sm"
                variant={sourceTab === "CSV_FILE" ? "default" : "secondary"}
                onClick={() => {
                  setSourceTab("CSV_FILE");
                  setError(null);
                  setNotice(null);
                }}
                className={
                  sourceTab === "CSV_FILE" ? PRIMARY_BTN_CLASS : SECONDARY_BTN_CLASS
                }
              >
                Upload CSV File
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleDownloadSampleCsv}
              className={SECONDARY_BTN_CLASS}
            >
              Download Sample CSV Template
            </Button>
          </div>

          {sourceTab === "GOOGLE_SHEET" ? (
            <div key="sheet-source" className="min-w-0 space-y-3">
              <label
                htmlFor="google-sheet-url"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--admin-text)]"
              >
                Google Sheets URL
              </label>
              <input
                id="google-sheet-url"
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit#gid=0"
                className="w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] placeholder:text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-primary)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
              />
              <p className="text-xs text-[var(--admin-text-muted)]">
                Tip: In Google Sheets, set sharing to{" "}
                <strong className="text-[var(--admin-text)]">
                  &quot;Anyone with the link → Viewer&quot;
                </strong>{" "}
                so the CRM can fetch rows.
              </p>
              <Button
                type="button"
                disabled={busy}
                onClick={() => runPreview()}
                className={PRIMARY_BTN_CLASS}
              >
                {busy ? "Fetching & Checking..." : "Preview Google Sheet →"}
              </Button>
            </div>
          ) : (
            <div key="csv-source" className="min-w-0 space-y-3">
              <label
                htmlFor="csv-upload-input"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--admin-text)]"
              >
                Choose CSV File (.csv, max 5 MB, max 1,000 rows)
              </label>
              <input
                id="csv-upload-input"
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="block w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/50 p-2 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] file:mr-3 file:rounded-[var(--admin-radius-sm)] file:border file:border-[var(--admin-border)] file:bg-[var(--admin-surface)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--admin-primary)] hover:border-[var(--admin-primary)]"
              />
              {csvFileName && (
                <p className="break-all text-xs text-[var(--admin-text-muted)]">
                  Selected file:{" "}
                  <strong className="text-[var(--admin-text)]">{csvFileName}</strong>
                </p>
              )}
              <Button
                type="button"
                disabled={busy || !csvText}
                onClick={() => runPreview()}
                className={PRIMARY_BTN_CLASS}
              >
                {busy ? "Analyzing CSV..." : "Preview CSV →"}
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* STEP 2: PREVIEW & DUPLICATE REVIEW */}
      {step === 2 && preview && (
        <div className="min-w-0 space-y-5">
          {/* Plain-English alert for unmapped required columns */}
          {missingRequiredMappings.length > 0 && (
            <div
              role="alert"
              className="space-y-1 break-words rounded-[var(--admin-radius-md)] border border-[var(--admin-accent)]/60 bg-[var(--admin-accent-soft)] px-4 py-3 text-xs text-[var(--admin-accent-text)] shadow-[var(--admin-shadow-sm)]"
            >
              <p className="font-bold uppercase tracking-wide">
                Action Required — Column Matching
              </p>
              {missingRequiredMappings.map((label) => (
                <p key={label}>
                  Could not detect <strong>{label}</strong> column — please select it below.
                </p>
              ))}
            </div>
          )}

          {/* Summary counters */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-shadow-sm)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                Total Rows
              </p>
              <p className="text-2xl font-bold text-[var(--admin-text)]">
                {preview.totalRows}
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)]/60 p-4 shadow-[var(--admin-shadow-sm)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-success)]">
                Ready to Import
              </p>
              <p className="text-2xl font-bold text-[var(--admin-success)]">
                {preview.validCount}
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)]/60 p-4 shadow-[var(--admin-shadow-sm)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-warning)]">
                Duplicates Found
              </p>
              <p className="text-2xl font-bold text-[var(--admin-warning)]">
                {preview.duplicateCount}
              </p>
              <p className="text-[11px] text-[var(--admin-warning)]/90">
                {preview.duplicateDbCount} DB / {preview.duplicateInFileCount} in file
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)]/60 p-4 shadow-[var(--admin-shadow-sm)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-danger)]">
                Invalid Rows
              </p>
              <p className="text-2xl font-bold text-[var(--admin-danger)]">
                {preview.invalidCount}
              </p>
            </Card>
          </div>

          {/* Column mapping */}
          <Card className="min-w-0 gap-3 overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-2.5">
              <div className="min-w-0">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--admin-text)]">
                  Column Mapping
                </h2>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Preview updates automatically when you change a dropdown.
                  {(preview.skippedLeadingRows ?? 0) > 0
                    ? ` (Header detected on row ${preview.headerRowNumber})`
                    : ""}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => runPreview(mapping)}
                className={SECONDARY_BTN_CLASS}
              >
                {busy ? "Re-checking..." : "Re-check Preview"}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 overflow-visible md:grid-cols-2">
              {MAPPING_FIELDS.map(({ key, required }) => {
                const selectedHeader = mapping[key] ?? "";
                const badge = getFieldMatchBadge(
                  preview.matchSources?.[key],
                  Boolean(selectedHeader),
                  required,
                );
                const firstRowValue =
                  selectedHeader && preview.rows[0]
                    ? (preview.rows[0].raw[selectedHeader] ?? "").trim()
                    : "";

                return (
                  <Card
                    key={key}
                    className={`min-w-0 gap-2 overflow-visible rounded-[var(--admin-radius-sm)] border p-3 shadow-none ${
                      required && !selectedHeader
                        ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]/50"
                        : "border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label
                        htmlFor={`map-${key}`}
                        className="text-xs font-semibold text-[var(--admin-text)]"
                      >
                        {IMPORT_FIELD_LABELS[key]}
                        {required ? " *" : ""}
                      </label>
                      <Badge
                        variant="outline"
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    </div>

                    <div className="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                      <AdminSelect
                        id={`map-${key}`}
                        ariaLabel={`Map column for ${IMPORT_FIELD_LABELS[key]}`}
                        value={selectedHeader}
                        onChange={(val) => handleMappingChange(key, val)}
                        options={mappingSelectOptions}
                        placeholder="— Not Mapped —"
                        className="min-w-0"
                      />
                      <span
                        title={firstRowValue || undefined}
                        className="min-w-0 truncate rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 py-1.5 text-[11px] text-[var(--admin-text-muted)]"
                      >
                        {selectedHeader ? (
                          <>
                            <span className="font-semibold text-[var(--admin-text)]">
                              Row 1:
                            </span>{" "}
                            {firstRowValue || "(empty)"}
                          </>
                        ) : required ? (
                          "Select column"
                        ) : (
                          "Optional"
                        )}
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </Card>

          {/* Import options */}
          <Card className="min-w-0 gap-3 overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
            <h2 className="border-b border-[var(--admin-border)] pb-2 text-sm font-bold uppercase tracking-wide text-[var(--admin-text)]">
              Import Options
            </h2>
            <div className="grid grid-cols-1 gap-4 overflow-visible md:grid-cols-3">
              <div className="min-w-0">
                <label
                  htmlFor="duplicate-policy"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Duplicate Policy
                </label>
                <AdminSelect
                  id="duplicate-policy"
                  ariaLabel="Duplicate policy"
                  value={duplicatePolicy}
                  onChange={(val) => setDuplicatePolicy(val as DuplicatePolicy)}
                  options={DUPLICATE_POLICY_OPTIONS}
                  className="w-full"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="default-source"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Default Lead Source
                </label>
                <AdminSelect
                  id="default-source"
                  ariaLabel="Default lead source"
                  value={defaultSource}
                  onChange={(val) => setDefaultSource(val as LeadSourceValue)}
                  options={LEAD_SOURCE_OPTIONS}
                  className="w-full"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="assign-staff"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Assign to Staff (Optional)
                </label>
                <AdminSelect
                  id="assign-staff"
                  ariaLabel="Assign to staff"
                  value={assignedToUserId}
                  onChange={setAssignedToUserId}
                  options={staffSelectOptions}
                  placeholder="Unassigned"
                  className="w-full"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 pt-1 text-xs text-[var(--admin-text)]">
              <input
                type="checkbox"
                checked={enrollInDrip}
                onChange={(e) => setEnrollInDrip(e.target.checked)}
                className="accent-[var(--admin-primary)]"
              />
              <span>Enroll imported leads in active drip sequence</span>
            </label>
          </Card>

          {/* Filterable preview table / mobile cards */}
          <Card className="min-w-0 gap-0 overflow-hidden rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-0 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
            <div className="flex flex-col gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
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
                  <Button
                    key={f.key}
                    type="button"
                    size="xs"
                    variant={rowFilter === f.key ? "default" : "secondary"}
                    onClick={() => setRowFilter(f.key)}
                    className={`rounded-full px-2.5 text-[11px] font-semibold ${
                      rowFilter === f.key
                        ? "bg-[var(--admin-primary)] text-white hover:bg-[var(--admin-primary-hover)]"
                        : "border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
                    }`}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>
              <p
                className="min-w-0 break-all text-[11px] text-[var(--admin-text-muted)]"
                title={preview.sourceLabel}
              >
                Source:{" "}
                <strong className="font-semibold text-[var(--admin-text)]">
                  {formatSourceLabel(preview.sourceLabel)}
                </strong>
              </p>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]">
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Row
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Status
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Name
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Phone
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Email
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Destination
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Pax
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                      Details / Reason
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-6 text-center text-[var(--admin-text-muted)]"
                      >
                        No rows match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const badge = getStatusBadge(row.status);
                      return (
                        <tr
                          key={row.rowIndex}
                          className={`border-b border-[var(--admin-border)] last:border-b-0 ${
                            row.status === "DUPLICATE_DB" ||
                            row.status === "DUPLICATE_IN_FILE"
                              ? "bg-[var(--admin-warning-bg)]/25"
                              : row.status === "INVALID"
                                ? "bg-[var(--admin-danger-bg)]/25"
                                : "bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-creme)]/40"
                          }`}
                        >
                          <td className="px-3 py-2.5 font-mono text-[var(--admin-text-muted)]">
                            {row.rowNumber}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <Badge
                              variant="outline"
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </Badge>
                          </td>
                          <td className="max-w-[160px] break-words px-3 py-2.5 font-medium text-[var(--admin-text)]">
                            {row.data.name || "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[var(--admin-text)]">
                            {row.data.phone || "—"}
                          </td>
                          <td className="max-w-[180px] break-all px-3 py-2.5 text-[var(--admin-text-muted)]">
                            {row.data.email || "—"}
                          </td>
                          <td className="max-w-[180px] break-words px-3 py-2.5 text-[var(--admin-text)]">
                            {row.data.destination || "—"}
                          </td>
                          <td className="px-3 py-2.5 text-[var(--admin-text)]">
                            {row.data.numTravelers ?? "—"}
                          </td>
                          <td
                            className={`max-w-[240px] break-words px-3 py-2.5 ${
                              row.status === "INVALID"
                                ? "font-semibold text-[var(--admin-danger)]"
                                : "text-[var(--admin-text-muted)]"
                            }`}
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

            {/* Mobile stacked cards */}
            <div className="space-y-2.5 p-3 md:hidden">
              {filteredRows.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--admin-text-muted)]">
                  No rows match this filter.
                </p>
              ) : (
                filteredRows.map((row) => {
                  const badge = getStatusBadge(row.status);
                  return (
                    <Card
                      key={row.rowIndex}
                      className={`min-w-0 gap-2 rounded-[var(--admin-radius-sm)] border p-3 text-xs shadow-none ${
                        row.status === "DUPLICATE_DB" ||
                        row.status === "DUPLICATE_IN_FILE"
                          ? "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)]/25"
                          : row.status === "INVALID"
                            ? "border-[var(--admin-danger)]/35 bg-[var(--admin-danger-bg)]/25"
                            : "border-[var(--admin-border)] bg-[var(--admin-surface)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--admin-text-muted)]">
                          Row {row.rowNumber}
                        </span>
                        <Badge
                          variant="outline"
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="break-words font-semibold text-[var(--admin-text)]">
                          {row.data.name || "—"}
                        </p>
                        <p className="break-all font-mono text-[11px] text-[var(--admin-text)]">
                          {row.data.phone || "—"}
                        </p>
                        {row.data.email && (
                          <p className="break-all text-[11px] text-[var(--admin-text-muted)]">
                            {row.data.email}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--admin-border)] pt-2 text-[11px]">
                        <span className="min-w-0 break-words text-[var(--admin-text-muted)]">
                          Dest:{" "}
                          <strong className="font-medium text-[var(--admin-text)]">
                            {row.data.destination || "—"}
                          </strong>
                        </span>
                        <span className="text-[var(--admin-text-muted)]">
                          Pax:{" "}
                          <strong className="font-medium text-[var(--admin-text)]">
                            {row.data.numTravelers ?? "—"}
                          </strong>
                        </span>
                      </div>
                      <p
                        className={`break-words text-[11px] ${
                          row.status === "INVALID"
                            ? "font-semibold text-[var(--admin-danger)]"
                            : "text-[var(--admin-text-muted)]"
                        }`}
                      >
                        {row.reason ?? "Ready to import"}
                      </p>
                    </Card>
                  );
                })
              )}
            </div>
          </Card>

          {/* Action bar */}
          <Card className="flex flex-col gap-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-shadow-sm)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setStep(1)}
              className={SECONDARY_BTN_CLASS}
            >
              ← Change Source
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[var(--admin-text-muted)]">
                Sending{" "}
                <strong className="text-[var(--admin-text)]">
                  {eligibleRowCount}
                </strong>{" "}
                non-invalid row(s) with{" "}
                <strong className="text-[var(--admin-text)]">
                  {duplicatePolicy}
                </strong>{" "}
                policy.
              </span>
              <Button
                type="button"
                disabled={
                  busy ||
                  eligibleRowCount === 0 ||
                  missingRequiredMappings.length > 0
                }
                onClick={handleCommit}
                className={PRIMARY_BTN_CLASS}
              >
                {busy ? "Importing Leads..." : "Import Leads"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* STEP 3: RESULT SUMMARY */}
      {step === 3 && commitResult && (
        <Card className="min-w-0 gap-5 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] sm:p-5">
          <div className="border-b border-[var(--admin-border)] pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-success)]">
              Import Complete
            </p>
            <h2 className="mt-1 break-all text-xl font-bold text-[var(--admin-text)]">
              Batch Summary — {formatSourceLabel(commitResult.batch.sourceLabel)}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)]/60 p-4 shadow-none">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-success)]">
                Imported
              </p>
              <p className="text-2xl font-bold text-[var(--admin-success)]">
                {commitResult.imported}
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-primary)]/25 bg-[var(--admin-primary-soft)]/70 p-4 shadow-none">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-primary)]">
                Updated
              </p>
              <p className="text-2xl font-bold text-[var(--admin-primary)]">
                {commitResult.updated}
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)]/60 p-4 shadow-none">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-warning)]">
                Skipped
              </p>
              <p className="text-2xl font-bold text-[var(--admin-warning)]">
                {commitResult.skipped}
              </p>
            </Card>
            <Card className="gap-1 rounded-[var(--admin-radius-md)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)]/60 p-4 shadow-none">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-danger)]">
                Failed
              </p>
              <p className="text-2xl font-bold text-[var(--admin-danger)]">
                {commitResult.failed}
              </p>
            </Card>
          </div>

          {commitResult.rowErrors.length > 0 && (
            <Card className="min-w-0 gap-0 overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-surface)] py-0 shadow-none">
              <p className="border-b border-[var(--admin-danger)]/25 bg-[var(--admin-danger-bg)] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--admin-danger)]">
                Row Errors ({commitResult.rowErrors.length})
              </p>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]">
                      <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">
                        Row
                      </th>
                      <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">
                        Name
                      </th>
                      <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">
                        Reason
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {commitResult.rowErrors.map((err, idx) => (
                      <tr
                        key={`${err.rowNumber}-${idx}`}
                        className="border-b border-[var(--admin-border)] last:border-b-0"
                      >
                        <td className="px-3 py-2 font-mono text-[var(--admin-text-muted)]">
                          {err.rowNumber}
                        </td>
                        <td className="break-words px-3 py-2 font-medium text-[var(--admin-text)]">
                          {err.name}
                        </td>
                        <td className="break-words px-3 py-2 text-[var(--admin-danger)]">
                          {err.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-2 p-3 md:hidden">
                {commitResult.rowErrors.map((err, idx) => (
                  <div
                    key={`${err.rowNumber}-${idx}`}
                    className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/25 bg-[var(--admin-danger-bg)]/20 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-[var(--admin-text)] break-words">
                      <span className="font-mono text-[var(--admin-text-muted)]">
                        Row {err.rowNumber} ·
                      </span>{" "}
                      {err.name}
                    </p>
                    <p className="mt-1 break-words text-[var(--admin-danger)]">
                      {err.reason}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild className={PRIMARY_BTN_CLASS}>
              <Link href="/crm/leads">View Leads →</Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={resetWizard}
              className={SECONDARY_BTN_CLASS}
            >
              Import Another File
            </Button>
          </div>
        </Card>
      )}

      {/* RECENT IMPORT HISTORY */}
      <Card className="min-w-0 gap-0 overflow-hidden rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-0 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 px-4 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--admin-text)]">
            Recent Import History
          </h2>
          <Badge
            variant="outline"
            className="rounded-full border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--admin-text-muted)]"
          >
            Latest {history.length} batch(es)
          </Badge>
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]">
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Date
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Source
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  File / Sheet
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Policy
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Total
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Imported
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Updated
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Skipped
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Failed
                </th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  By
                </th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="p-6 text-center text-[var(--admin-text-muted)]"
                  >
                    No bulk imports recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[var(--admin-border)] last:border-b-0 hover:bg-[var(--admin-surface-creme)]/40"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[var(--admin-text-muted)]">
                      {formatHistoryDate(item.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <Badge
                        variant="outline"
                        className="rounded-full border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-text)]"
                      >
                        {item.sourceType === "GOOGLE_SHEET_LINK"
                          ? "Google Sheet"
                          : "CSV"}
                      </Badge>
                    </td>
                    <td
                      className="max-w-[220px] break-all px-3 py-2.5 text-[var(--admin-text)]"
                      title={item.sourceLabel}
                    >
                      {formatSourceLabel(item.sourceLabel)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[var(--admin-text-muted)]">
                      {item.duplicatePolicy}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--admin-text)]">
                      {item.totalRows}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[var(--admin-success)]">
                      {item.importedCount}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--admin-primary)]">
                      {item.updatedCount}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--admin-warning)]">
                      {item.skippedCount}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--admin-danger)]">
                      {item.failedCount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-[var(--admin-text-muted)]">
                      {item.createdByName}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked history cards */}
        <div className="space-y-2.5 p-3 md:hidden">
          {history.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--admin-text-muted)]">
              No bulk imports recorded yet.
            </p>
          ) : (
            history.map((item) => (
              <Card
                key={item.id}
                className="min-w-0 gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-xs shadow-none"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                    {formatHistoryDate(item.createdAt)}
                  </span>
                  <Badge
                    variant="outline"
                    className="rounded-full border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-text)]"
                  >
                    {item.sourceType === "GOOGLE_SHEET_LINK"
                      ? "Google Sheet"
                      : "CSV"}
                  </Badge>
                </div>
                <p
                  className="break-all font-medium text-[var(--admin-text)]"
                  title={item.sourceLabel}
                >
                  {item.sourceLabel}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span>
                    Policy:{" "}
                    <strong className="font-mono text-[var(--admin-text)]">
                      {item.duplicatePolicy}
                    </strong>
                  </span>
                  <span>
                    By:{" "}
                    <strong className="font-medium text-[var(--admin-text)]">
                      {item.createdByName}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 border-t border-[var(--admin-border)] pt-2 text-center text-[10px]">
                  <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 py-1">
                    <p className="text-[var(--admin-text-muted)]">Total</p>
                    <p className="font-bold text-[var(--admin-text)]">
                      {item.totalRows}
                    </p>
                  </div>
                  <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-success)]/25 bg-[var(--admin-success-bg)]/60 py-1">
                    <p className="text-[var(--admin-success)]">Imp</p>
                    <p className="font-bold text-[var(--admin-success)]">
                      {item.importedCount}
                    </p>
                  </div>
                  <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-primary)]/20 bg-[var(--admin-primary-soft)]/70 py-1">
                    <p className="text-[var(--admin-primary)]">Upd</p>
                    <p className="font-bold text-[var(--admin-primary)]">
                      {item.updatedCount}
                    </p>
                  </div>
                  <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-warning)]/30 bg-[var(--admin-warning-bg)]/60 py-1">
                    <p className="text-[var(--admin-warning)]">Skip</p>
                    <p className="font-bold text-[var(--admin-warning)]">
                      {item.skippedCount}
                    </p>
                  </div>
                  <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/25 bg-[var(--admin-danger-bg)]/60 py-1">
                    <p className="text-[var(--admin-danger)]">Fail</p>
                    <p className="font-bold text-[var(--admin-danger)]">
                      {item.failedCount}
                    </p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
