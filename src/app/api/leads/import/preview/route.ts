import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors } from "@/lib/crmValidation";
import {
  analyzeImportRows,
  extractGoogleSheetCsvUrl,
  parseCsvText,
  suggestColumnMappingWithMeta,
  type ImportFieldKey,
  type LeadColumnMapping,
  type MappingMatchSource,
} from "@/lib/leadImport";

const MAX_IMPORT_ROWS = 1000;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

const VALID_FIELD_KEYS: ImportFieldKey[] = [
  "name",
  "lastName",
  "phone",
  "email",
  "destination",
  "travelDates",
  "numTravelers",
  "additionalDetails",
];

const previewRequestSchema = z
  .object({
    sheetUrl: z.string().trim().max(2000).optional(),
    csvText: z.string().max(MAX_CSV_BYTES, "CSV content exceeds the 5 MB limit.").optional(),
    fileName: z.string().trim().max(255).optional(),
    columnMapping: z.record(z.string(), z.string()).optional(),
  })
  .refine(
    (data) => Boolean(data.sheetUrl?.trim()) || Boolean(data.csvText?.trim()),
    {
      message: "Provide either a Google Sheets URL or CSV content.",
      path: ["_form"],
    },
  );

function sanitizeClientMapping(
  rawMapping: Record<string, string>,
  validHeaders: string[],
): LeadColumnMapping {
  const headerSet = new Set(validHeaders);
  const cleaned: LeadColumnMapping = {};

  for (const field of VALID_FIELD_KEYS) {
    const selectedHeader = rawMapping[field]?.trim();
    if (selectedHeader && headerSet.has(selectedHeader)) {
      cleaned[field] = selectedHeader;
    }
  }

  return cleaned;
}

function looksLikeHtmlPage(contentType: string | null, body: string): boolean {
  if (contentType?.toLowerCase().includes("text/html")) return true;
  const head = body.trimStart().slice(0, 200).toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html");
}

async function fetchGoogleSheetCsv(
  sheetUrl: string,
): Promise<{ ok: true; csvText: string } | { ok: false; error: string }> {
  const exportUrl = extractGoogleSheetCsvUrl(sheetUrl);
  if (!exportUrl) {
    return {
      ok: false,
      error:
        "Invalid Google Sheets URL. Paste a valid https://docs.google.com/spreadsheets/d/... link.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(exportUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        Accept: "text/csv,text/plain;q=0.9,*/*;q=0.1",
      },
      cache: "no-store",
    });

    // Private sheets often redirect to Google sign-in instead of returning CSV
    if (response.url && response.url.includes("accounts.google.com")) {
      return {
        ok: false,
        error:
          'This Google Sheet appears to be private. Open the sheet -> Share -> General access -> set to "Anyone with the link" (Viewer), then try again.',
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        error:
          'Access denied for this Google Sheet. Make sure sharing is set to "Anyone with the link -> Viewer".',
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        error:
          "Google Sheet not found. Double-check the sheet URL and tab (gid).",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: `Failed to fetch Google Sheet (HTTP ${response.status}). Check that the sheet is publicly viewable and try again.`,
      };
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_CSV_BYTES) {
      return {
        ok: false,
        error: "Google Sheet CSV exceeds the 5 MB limit. Split it into smaller batches.",
      };
    }

    const csvText = await response.text();
    if (Buffer.byteLength(csvText, "utf8") > MAX_CSV_BYTES) {
      return {
        ok: false,
        error: "Google Sheet CSV exceeds the 5 MB limit. Split it into smaller batches.",
      };
    }

    if (looksLikeHtmlPage(response.headers.get("content-type"), csvText)) {
      return {
        ok: false,
        error:
          'Could not read CSV data from this Google Sheet. Ensure sharing is set to "Anyone with the link -> Viewer".',
      };
    }

    return { ok: true, csvText };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        error:
          "Timed out while fetching the Google Sheet (10s limit). Please try again or upload a CSV file.",
      };
    }
    return {
      ok: false,
      error:
        "Unable to reach Google Sheets right now. Check the URL and network connection, or upload a CSV file instead.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = previewRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatCrmZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const sheetUrl = parsed.data.sheetUrl?.trim() || "";
  const isSheetSource = Boolean(sheetUrl);
  const sourceType = isSheetSource ? "GOOGLE_SHEET_LINK" : "CSV_UPLOAD";
  const sourceLabel = isSheetSource
    ? sheetUrl
    : parsed.data.fileName?.trim() || "uploaded.csv";

  let csvText = "";

  if (isSheetSource) {
    const fetchResult = await fetchGoogleSheetCsv(sheetUrl);
    if (!fetchResult.ok) {
      return NextResponse.json({ error: fetchResult.error }, { status: 400 });
    }
    csvText = fetchResult.csvText;
  } else {
    csvText = parsed.data.csvText ?? "";
  }

  const { headers, rows, headerRowNumber, skippedLeadingRows } = parseCsvText(csvText);
  if (headers.length === 0 || rows.length === 0) {
    return NextResponse.json(
      { error: "No data rows found. Make sure the file has a header row and at least one lead row." },
      { status: 400 },
    );
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      {
        error: `This file contains ${rows.length} rows, which exceeds the ${MAX_IMPORT_ROWS}-row limit per import batch. Please split it into smaller batches.`,
      },
      { status: 400 },
    );
  }

  const {
    mapping: suggestedMapping,
    matchSources: suggestedSources,
    columnSamples,
  } = suggestColumnMappingWithMeta(headers, rows);

  const hasCustomMapping = Boolean(parsed.data.columnMapping);
  const appliedMapping = hasCustomMapping
    ? sanitizeClientMapping(parsed.data.columnMapping!, headers)
    : suggestedMapping;

  const matchSources: Partial<Record<ImportFieldKey, MappingMatchSource | "manual">> = {};
  for (const field of VALID_FIELD_KEYS) {
    const selectedHeader = appliedMapping[field];
    if (!selectedHeader) {
      matchSources[field] = "unmapped";
    } else if (hasCustomMapping && selectedHeader !== suggestedMapping[field]) {
      matchSources[field] = "manual";
    } else {
      matchSources[field] = suggestedSources[field] ?? "header";
    }
  }

  try {
    const existingLeads = await prisma.lead.findMany({
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
      },
    });

    const analysis = analyzeImportRows(
      rows,
      appliedMapping,
      existingLeads,
      headerRowNumber ?? 1,
    );

    return NextResponse.json({
      sourceType,
      sourceLabel,
      headers,
      suggestedMapping,
      appliedMapping,
      matchSources,
      columnSamples,
      headerRowNumber: headerRowNumber ?? 1,
      skippedLeadingRows: skippedLeadingRows ?? 0,
      totalRows: analysis.totalRows,
      validCount: analysis.validCount,
      duplicateDbCount: analysis.duplicateDbCount,
      duplicateInFileCount: analysis.duplicateInFileCount,
      duplicateCount: analysis.duplicateCount,
      invalidCount: analysis.invalidCount,
      rows: analysis.rows,
    });
  } catch (err) {
    console.error("Lead import preview error:", err);
    return NextResponse.json(
      { error: "Failed to check duplicates against the database. Please try again." },
      { status: 500 },
    );
  }
}
