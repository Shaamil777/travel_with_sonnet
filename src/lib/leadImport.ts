export type ImportFieldKey =
  | "name"
  | "lastName"
  | "phone"
  | "email"
  | "destination"
  | "travelDates"
  | "numTravelers"
  | "additionalDetails";

export type LeadColumnMapping = Partial<Record<ImportFieldKey, string>>;

export type MappingMatchSource = "header" | "value" | "unmapped";
export type MappingSourceMap = Partial<Record<ImportFieldKey, MappingMatchSource>>;

export interface SuggestedMappingResult {
  mapping: LeadColumnMapping;
  matchSources: MappingSourceMap;
  columnSamples: Record<string, string>;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  headerRowNumber?: number; // 1-based original spreadsheet row detected as the header
  skippedLeadingRows?: number; // count of blank/title rows skipped before the header row
}

export interface ExistingLeadSnapshot {
  id: string;
  name?: string | null;
  phone: string;
  email: string;
}

export type ImportRowStatus =
  | "VALID"
  | "DUPLICATE_DB"
  | "DUPLICATE_IN_FILE"
  | "INVALID";

export interface ParsedLeadData {
  name: string;
  phone: string;
  email: string;
  destination: string;
  travelDates: string;
  numTravelers: number | null;
  additionalDetails: string;
}

export interface AnalyzedImportRow {
  rowIndex: number; // 0-based index in rawRows
  rowNumber: number; // 1-based spreadsheet row (header is row 1, first data row is row 2)
  status: ImportRowStatus;
  reason: string | null;
  errors: string[];
  matchedLeadId: string | null;
  matchedLeadName: string | null;
  duplicateOfRowNumber: number | null;
  duplicateField: "phone" | "email" | "phone+email" | null;
  normalizedPhone: string;
  normalizedEmail: string;
  data: ParsedLeadData;
  raw: Record<string, string>;
}

export interface ImportAnalysisResult {
  totalRows: number;
  validCount: number;
  duplicateDbCount: number;
  duplicateInFileCount: number;
  duplicateCount: number;
  invalidCount: number;
  rows: AnalyzedImportRow[];
}

export const IMPORT_FIELD_LABELS: Record<ImportFieldKey, string> = {
  name: "Full Name / First Name",
  lastName: "Last Name",
  phone: "Phone / WhatsApp",
  email: "Email Address",
  destination: "Destination / Package",
  travelDates: "Travel Dates",
  numTravelers: "Travelers (Pax)",
  additionalDetails: "Notes / Details",
};

const REQUIRED_FIELDS: ImportFieldKey[] = ["name", "phone"];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SHEET_ID_PATH_REGEX = /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})(?:\/|$)/;
const GID_REGEX = /^\d+$/;

/**
 * Converts a Google Sheets share/edit URL into a direct CSV export URL.
 * SSRF guard: strictly allows only https://docs.google.com/spreadsheets/d/<SHEET_ID>...
 * Returns null for any invalid or non-Google-Sheets URL.
 */
export function extractGoogleSheetCsvUrl(inputUrl: string): string | null {
  if (typeof inputUrl !== "string") return null;
  const trimmed = inputUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  // Strict SSRF whitelist: HTTPS + exact docs.google.com host + no credentials/non-standard port
  if (parsed.protocol !== "https:") return null;
  if (parsed.hostname.toLowerCase() !== "docs.google.com") return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== "443") return null;

  const pathMatch = parsed.pathname.match(SHEET_ID_PATH_REGEX);
  if (!pathMatch) return null;

  const sheetId = pathMatch[1];

  // Extract gid from query string (?gid=...) or hash fragment (#gid=...)
  let gid = parsed.searchParams.get("gid");
  if (!gid && parsed.hash) {
    const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
    gid = hashParams.get("gid");
  }

  const safeGid = gid && GID_REGEX.test(gid) ? gid : "0";
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${safeGid}`;
}

function countHeaderAliasMatches(cells: string[]): number {
  const fields = Object.keys(HEADER_EXACT_ALIASES) as ImportFieldKey[];
  let matches = 0;

  for (const rawCell of cells) {
    const norm = normalizeHeaderKey(rawCell);
    if (!norm) continue;
    const isExact = fields.some((f) => HEADER_EXACT_ALIASES[f].includes(norm));
    if (isExact) {
      matches++;
      continue;
    }
    const isSub = fields.some((f) =>
      HEADER_SUBSTRING_ALIASES[f].some((alias) => norm.includes(alias)),
    );
    if (isSub) {
      matches++;
    }
  }

  return matches;
}

/**
 * Picks the real header row among the first 10 non-empty rows:
 * - Skips single-cell title/banner rows when later rows have multiple columns.
 * - If a multi-column row matches 2+ known lead column aliases (e.g. Name, Phone, Email),
 *   prefers the row with the most alias matches (tie-broken by column count, then earliest row).
 * - Otherwise picks the first multi-column row (or row 0 if the entire sheet is 1 column).
 */
function detectHeaderRowIndex(nonEmptyRecords: { cells: string[] }[]): number {
  const scanLimit = Math.min(nonEmptyRecords.length, 10);
  const stats = [];
  let maxFilled = 0;

  for (let i = 0; i < scanLimit; i++) {
    const cells = nonEmptyRecords[i].cells;
    const filledCells = cells.filter((c) => c.trim().length > 0).length;
    if (filledCells > maxFilled) maxFilled = filledCells;
    stats.push({
      index: i,
      filledCells,
      aliasMatches: filledCells >= 2 ? countHeaderAliasMatches(cells) : 0,
    });
  }

  // If the sheet has multi-column rows, ignore single-cell title/banner rows
  const candidates =
    maxFilled >= 2 ? stats.filter((s) => s.filledCells >= 2) : stats;

  if (candidates.length === 0) return 0;

  const withStrongAliases = candidates.filter((s) => s.aliasMatches >= 2);
  if (withStrongAliases.length > 0) {
    withStrongAliases.sort((a, b) => {
      if (b.aliasMatches !== a.aliasMatches) return b.aliasMatches - a.aliasMatches;
      if (b.filledCells !== a.filledCells) return b.filledCells - a.filledCells;
      return a.index - b.index;
    });
    return withStrongAliases[0].index;
  }

  return candidates[0].index;
}

/**
 * RFC-4180 compliant CSV parser with automatic header row detection.
 * Handles quoted fields, escaped quotes (""), commas/newlines inside quotes,
 * UTF-8 BOM, CRLF/LF/CR endings, leading blank rows, and title/banner rows.
 */
export function parseCsvText(csvText: string): ParsedCsvResult {
  if (typeof csvText !== "string") {
    return { headers: [], rows: [], headerRowNumber: 0, skippedLeadingRows: 0 };
  }

  const input = csvText.replace(/^\uFEFF/, "");
  if (!input.trim()) {
    return { headers: [], rows: [], headerRowNumber: 0, skippedLeadingRows: 0 };
  }

  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const nextChar = input[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (char === "\r" && nextChar === "\n") {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = "";
      i++; // skip LF
    } else if (char === "\n" || char === "\r") {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  // Push final field/row
  currentRow.push(currentField);
  records.push(currentRow);

  // Track original 1-based spreadsheet row numbers while dropping completely blank rows
  const nonEmptyRecords = records
    .map((cells, idx) => ({ cells, originalRowNumber: idx + 1 }))
    .filter(({ cells }) => cells.some((cell) => cell.trim().length > 0));

  if (nonEmptyRecords.length === 0) {
    return { headers: [], rows: [], headerRowNumber: 0, skippedLeadingRows: 0 };
  }

  const headerIdx = detectHeaderRowIndex(nonEmptyRecords);
  const headerEntry = nonEmptyRecords[headerIdx];
  const dataEntries = nonEmptyRecords.slice(headerIdx + 1);

  const rawHeaders = headerEntry.cells.map((h) => h.trim());
  const seenHeaders = new Map<string, number>();
  const activeColumns: { index: number; header: string }[] = [];

  for (let colIdx = 0; colIdx < rawHeaders.length; colIdx++) {
    const base = rawHeaders[colIdx];
    const hasDataInColumn = dataEntries.some(
      (r) => (r.cells[colIdx] ?? "").trim().length > 0,
    );

    // Skip unnamed trailing/empty columns that carry no data
    if (!base && !hasDataInColumn) continue;

    const candidate = base || `Column ${colIdx + 1}`;
    const count = seenHeaders.get(candidate) ?? 0;
    seenHeaders.set(candidate, count + 1);
    const uniqueHeader = count === 0 ? candidate : `${candidate} (${count + 1})`;
    activeColumns.push({ index: colIdx, header: uniqueHeader });
  }

  const headers = activeColumns.map((c) => c.header);
  const rows: Record<string, string>[] = [];

  for (const entry of dataEntries) {
    const cells = entry.cells;
    const rowObj: Record<string, string> = {};
    let hasValue = false;

    for (const col of activeColumns) {
      const value = (cells[col.index] ?? "").trim();
      rowObj[col.header] = value;
      if (value.length > 0) hasValue = true;
    }

    if (hasValue) {
      rows.push(rowObj);
    }
  }

  return {
    headers,
    rows,
    headerRowNumber: headerEntry.originalRowNumber,
    skippedLeadingRows: headerEntry.originalRowNumber - 1,
  };
}

/**
 * Normalizes a phone number for duplicate comparison:
 * strips all non-digit characters and keeps the last 10 digits when longer
 * (so "+91 98450-11223", "09845011223", and "9845011223" match).
 */
export function normalizePhone(phone: string): string {
  if (typeof phone !== "string") return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Normalizes an email address for duplicate comparison: trimmed lowercase.
 */
export function normalizeEmail(email: string): string {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

function normalizeHeaderKey(header: string): string {
  return header
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const HEADER_EXACT_ALIASES: Record<ImportFieldKey, string[]> = {
  name: [
    "full name",
    "fullname",
    "name",
    "lead name",
    "lead names",
    "customer",
    "customers",
    "customer name",
    "client",
    "client name",
    "guest",
    "guest name",
    "traveller name",
    "traveler name",
    "traveller",
    "traveler",
    "contact name",
    "person",
    "first name",
    "firstname",
    "fname",
    "f name",
  ],
  lastName: [
    "last name",
    "lastname",
    "surname",
    "family name",
    "second name",
    "lname",
    "l name",
  ],
  phone: [
    "phone",
    "phone number",
    "phone no",
    "ph",
    "ph no",
    "ph number",
    "mob",
    "mob no",
    "mob number",
    "mobile",
    "mobile number",
    "mobile no",
    "contact",
    "contact number",
    "contact no",
    "wa",
    "wa number",
    "wa no",
    "whatsapp",
    "whatsapp number",
    "whatsapp no",
    "phone whatsapp",
    "whatsapp phone",
    "tel",
    "telephone",
    "cell",
    "call no",
  ],
  email: [
    "email",
    "email address",
    "e mail",
    "e mail id",
    "email id",
    "mail",
    "mail id",
    "gmail",
    "gmail id",
  ],
  destination: [
    "destination",
    "package",
    "package name",
    "preferred destination",
    "trip",
    "tour",
    "location",
    "place",
    "itinerary",
  ],
  travelDates: [
    "travel date",
    "travel dates",
    "dates",
    "date",
    "departure",
    "departure date",
    "trip dates",
    "trip date",
    "preferred dates",
    "preferred date",
    "month",
  ],
  numTravelers: [
    "pax",
    "travelers",
    "travellers",
    "num travelers",
    "no of travelers",
    "no of travellers",
    "number of travelers",
    "number of travellers",
    "group size",
    "guests",
    "no of guests",
    "number of guests",
    "headcount",
    "people",
    "persons",
    "no of pax",
    "count",
  ],
  additionalDetails: [
    "notes",
    "note",
    "message",
    "details",
    "additional details",
    "comments",
    "comment",
    "remarks",
    "remark",
    "enquiry",
    "inquiry",
    "requirements",
    "description",
    "query",
  ],
};

const HEADER_SUBSTRING_ALIASES: Record<ImportFieldKey, string[]> = {
  destination: ["destination", "package", "tour", "itinerary"],
  lastName: ["last name", "surname", "family name"],
  phone: [
    "whatsapp",
    "phone",
    "mobile",
    "telephone",
    "contact no",
    "contact num",
    "ph no",
    "mob no",
    "wa num",
    "wa no",
  ],
  email: ["email", "e mail", "gmail", "mail id"],
  travelDates: ["travel date", "departure", "trip date", "dates"],
  numTravelers: ["pax", "traveler", "traveller", "group size", "guests", "headcount"],
  additionalDetails: ["note", "message", "comment", "remark", "detail", "requirement", "enquir", "inquir"],
  name: [
    "full name",
    "lead name",
    "customer name",
    "client name",
    "guest name",
    "contact name",
    "first name",
    "customer",
    "client",
    "person",
    "name",
  ],
};

const MAPPING_PRIORITY: ImportFieldKey[] = [
  "destination",
  "lastName",
  "phone",
  "email",
  "travelDates",
  "numTravelers",
  "additionalDetails",
  "name",
];

const PHONE_VALUE_CHARS_REGEX = /^[+\d\s().-]+$/;
const DATE_LIKE_REGEX = /^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}$/;
const SMALL_INT_PAX_REGEX = /^\d{1,2}$/;
const PERSON_NAME_VALUE_REGEX = /^[A-Za-z][A-Za-z .']*$/;
const MAX_SAMPLE_VALUES = 10;

const SERIAL_HEADER_KEYS = new Set([
  "s no",
  "sno",
  "sl no",
  "slno",
  "sl",
  "sr no",
  "srno",
  "sr",
  "serial",
  "serial no",
  "serial number",
  "no",
  "num",
  "number",
  "id",
  "lead id",
  "row",
  "row no",
  "index",
  "idx",
  "seq",
  "hash",
]);

function isSerialLikeHeader(header: string): boolean {
  const trimmed = header.trim();
  if (trimmed === "#" || trimmed === "№") return true;
  const norm = normalizeHeaderKey(header);
  if (!norm) return false;
  return (
    SERIAL_HEADER_KEYS.has(norm) ||
    norm.startsWith("serial ") ||
    norm.startsWith("sr ") ||
    norm.startsWith("sl ") ||
    norm.endsWith(" id") ||
    norm.endsWith(" serial")
  );
}

function isSequentialCounterColumn(samples: string[]): boolean {
  if (samples.length < 2) return false;
  const nums: number[] = [];
  for (const sample of samples) {
    const trimmed = sample.trim();
    if (!/^\d+$/.test(trimmed)) return false;
    nums.push(Number(trimmed));
  }
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1] + 1) return false;
  }
  return true;
}

function isLikelyPersonNameValue(val: string): boolean {
  const trimmed = val.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  return PERSON_NAME_VALUE_REGEX.test(trimmed);
}

function getColumnNonEmptySamples(
  header: string,
  sampleRows: Record<string, string>[],
): string[] {
  const values: string[] = [];
  for (const row of sampleRows) {
    const val = (row[header] ?? "").trim();
    if (!val) continue;
    values.push(val);
    if (values.length >= MAX_SAMPLE_VALUES) break;
  }
  return values;
}

function isLikelyEmailValue(val: string): boolean {
  return EMAIL_REGEX.test(val.trim().toLowerCase());
}

function isLikelyPhoneValue(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed || trimmed.includes("@")) return false;
  if (DATE_LIKE_REGEX.test(trimmed)) return false;
  if (!PHONE_VALUE_CHARS_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function isLikelyTravelersValue(val: string): boolean {
  const trimmed = val.trim();
  if (!SMALL_INT_PAX_REGEX.test(trimmed)) return false;
  const n = Number(trimmed);
  return Number.isInteger(n) && n >= 1 && n <= 50;
}

function detectBestColumnByValue(
  headers: string[],
  usedHeaders: Set<string>,
  sampleRows: Record<string, string>[],
  matcher: (value: string) => boolean,
  minRatio: number,
  shouldSkipColumn?: (header: string, samples: string[]) => boolean,
): string | null {
  let bestHeader: string | null = null;
  let bestRatio = 0;
  let bestMatches = 0;

  for (const header of headers) {
    if (usedHeaders.has(header)) continue;
    const samples = getColumnNonEmptySamples(header, sampleRows);
    if (samples.length === 0) continue;
    if (shouldSkipColumn?.(header, samples)) continue;

    const matchCount = samples.filter(matcher).length;
    const ratio = matchCount / samples.length;
    if (matchCount >= 1 && ratio >= minRatio) {
      if (ratio > bestRatio || (ratio === bestRatio && matchCount > bestMatches)) {
        bestHeader = header;
        bestRatio = ratio;
        bestMatches = matchCount;
      }
    }
  }

  return bestHeader;
}

/**
 * Auto-guesses CRM field mappings from spreadsheet headers AND sample values:
 * - Pass 1: exact alias match on normalized header names
 * - Pass 2: substring alias match for remaining fields
 * - Pass 3: value-based smart detection (email, phone, travelers count)
 *   inspecting the first 5-10 non-empty rows of unmapped columns.
 */
export function suggestColumnMappingWithMeta(
  headers: string[],
  sampleRows: Record<string, string>[] = [],
): SuggestedMappingResult {
  const mapping: LeadColumnMapping = {};
  const matchSources: MappingSourceMap = {};
  const usedHeaders = new Set<string>();
  const normalizedHeaders = headers.map((header) => ({
    raw: header,
    norm: normalizeHeaderKey(header),
  }));

  // Build sample preview string per column for UI hints
  const columnSamples: Record<string, string> = {};
  for (const header of headers) {
    const samples = getColumnNonEmptySamples(header, sampleRows).slice(0, 2);
    columnSamples[header] = samples.join(", ");
  }

  // Pass 1: exact alias matches
  for (const field of MAPPING_PRIORITY) {
    const aliases = HEADER_EXACT_ALIASES[field];
    const match = normalizedHeaders.find(
      (h) => !usedHeaders.has(h.raw) && aliases.includes(h.norm),
    );
    if (match) {
      mapping[field] = match.raw;
      matchSources[field] = "header";
      usedHeaders.add(match.raw);
    }
  }

  // Pass 2: substring fallback for unmapped fields
  for (const field of MAPPING_PRIORITY) {
    if (mapping[field]) continue;
    const aliases = HEADER_SUBSTRING_ALIASES[field];
    const match = normalizedHeaders.find(
      (h) =>
        !usedHeaders.has(h.raw) &&
        aliases.some((alias) => h.norm.includes(alias)),
    );
    if (match) {
      mapping[field] = match.raw;
      matchSources[field] = "header";
      usedHeaders.add(match.raw);
    }
  }

  // Pass 3: value-based smart detection on remaining unmapped columns
  if (sampleRows.length > 0) {
    if (!mapping.email) {
      const detectedEmailCol = detectBestColumnByValue(
        headers,
        usedHeaders,
        sampleRows,
        isLikelyEmailValue,
        0.6,
      );
      if (detectedEmailCol) {
        mapping.email = detectedEmailCol;
        matchSources.email = "value";
        usedHeaders.add(detectedEmailCol);
      }
    }

    if (!mapping.phone) {
      const detectedPhoneCol = detectBestColumnByValue(
        headers,
        usedHeaders,
        sampleRows,
        isLikelyPhoneValue,
        0.6,
      );
      if (detectedPhoneCol) {
        mapping.phone = detectedPhoneCol;
        matchSources.phone = "value";
        usedHeaders.add(detectedPhoneCol);
      }
    }

    if (!mapping.name) {
      for (const header of headers) {
        if (usedHeaders.has(header)) continue;
        const samples = getColumnNonEmptySamples(header, sampleRows);
        if (samples.length === 0) continue;
        const matchCount = samples.filter(isLikelyPersonNameValue).length;
        if (matchCount / samples.length > 0.5) {
          mapping.name = header;
          matchSources.name = "value";
          usedHeaders.add(header);
          break;
        }
      }
    }

    if (!mapping.numTravelers) {
      const detectedPaxCol = detectBestColumnByValue(
        headers,
        usedHeaders,
        sampleRows,
        isLikelyTravelersValue,
        0.7,
        (header, samples) =>
          isSerialLikeHeader(header) || isSequentialCounterColumn(samples),
      );
      if (detectedPaxCol) {
        mapping.numTravelers = detectedPaxCol;
        matchSources.numTravelers = "value";
        usedHeaders.add(detectedPaxCol);
      }
    }
  }

  // Mark remaining fields explicitly as unmapped
  for (const field of MAPPING_PRIORITY) {
    if (!matchSources[field]) {
      matchSources[field] = "unmapped";
    }
  }

  return { mapping, matchSources, columnSamples };
}

/**
 * Convenience wrapper returning only the suggested mapping dictionary.
 */
export function suggestColumnMapping(
  headers: string[],
  sampleRows: Record<string, string>[] = [],
): LeadColumnMapping {
  return suggestColumnMappingWithMeta(headers, sampleRows).mapping;
}

function parseTravelersCount(rawValue: string): {
  value: number | null;
  error: string | null;
} {
  const trimmed = rawValue.trim();
  if (!trimmed) return { value: null, error: null };

  const numericMatch = trimmed.match(/^\d+/);
  if (!numericMatch) {
    return { value: null, error: `Invalid travelers count: "${trimmed}"` };
  }

  const parsed = Number(numericMatch[0]);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
    return { value: null, error: "Travelers count must be between 1 and 200" };
  }

  return { value: parsed, error: null };
}

function getMappedValue(
  row: Record<string, string>,
  mapping: LeadColumnMapping,
  field: ImportFieldKey,
): string {
  const header = mapping[field];
  if (!header) return "";
  return (row[header] ?? "").trim();
}

function describeDuplicateField(
  phoneMatched: boolean,
  emailMatched: boolean,
): "phone" | "email" | "phone+email" | null {
  if (phoneMatched && emailMatched) return "phone+email";
  if (phoneMatched) return "phone";
  if (emailMatched) return "email";
  return null;
}

/**
 * Validates mapped CSV/sheet rows and detects both:
 * 1) Existing PostgreSQL lead duplicates (DUPLICATE_DB) by normalized phone OR email
 * 2) Duplicate rows appearing earlier in the same import batch (DUPLICATE_IN_FILE)
 */
export function analyzeImportRows(
  rawRows: Record<string, string>[],
  mapping: LeadColumnMapping,
  existingLeads: ExistingLeadSnapshot[],
  headerRowNumber = 1,
): ImportAnalysisResult {
  const dbByPhone = new Map<string, ExistingLeadSnapshot>();
  const dbByEmail = new Map<string, ExistingLeadSnapshot>();

  for (const lead of existingLeads) {
    const normPhone = normalizePhone(lead.phone);
    const normEmail = normalizeEmail(lead.email);
    if (normPhone.length >= 7 && !dbByPhone.has(normPhone)) {
      dbByPhone.set(normPhone, lead);
    }
    if (normEmail && !dbByEmail.has(normEmail)) {
      dbByEmail.set(normEmail, lead);
    }
  }

  const seenInFileByPhone = new Map<string, number>();
  const seenInFileByEmail = new Map<string, number>();

  const analyzedRows: AnalyzedImportRow[] = [];
  let validCount = 0;
  let duplicateDbCount = 0;
  let duplicateInFileCount = 0;
  let invalidCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i];
    const rowNumber = headerRowNumber + i + 1;

    const firstName = getMappedValue(raw, mapping, "name");
    const lastName = getMappedValue(raw, mapping, "lastName");
    const name = [firstName, lastName].filter(Boolean).join(" ").trim();
    const phone = getMappedValue(raw, mapping, "phone");
    const email = getMappedValue(raw, mapping, "email");
    const destination = getMappedValue(raw, mapping, "destination").slice(0, 160);
    const travelDates = getMappedValue(raw, mapping, "travelDates").slice(0, 120);
    const rawTravelers = getMappedValue(raw, mapping, "numTravelers");
    const additionalDetails = getMappedValue(
      raw,
      mapping,
      "additionalDetails",
    ).slice(0, 2000);

    const rawDigits = phone.replace(/\D/g, "");
    const normPhone = normalizePhone(phone);
    const normEmail = normalizeEmail(email);

    const errors: string[] = [];

    if (!mapping.name || name.length < 2) {
      errors.push("Name must be at least 2 characters");
    } else if (name.length > 120) {
      errors.push("Name must be 120 characters or fewer");
    }

    if (!mapping.phone || rawDigits.length < 7) {
      errors.push("Phone must contain at least 7 digits");
    } else if (phone.length > 30) {
      errors.push("Phone must be 30 characters or fewer");
    }

    if (normEmail) {
      if (!EMAIL_REGEX.test(normEmail)) {
        errors.push("Enter a valid email address");
      } else if (normEmail.length > 160) {
        errors.push("Email must be 160 characters or fewer");
      }
    }

    const travelersParsed = parseTravelersCount(rawTravelers);
    if (travelersParsed.error) {
      errors.push(travelersParsed.error);
    }

    const data: ParsedLeadData = {
      name,
      phone,
      email: normEmail,
      destination,
      travelDates,
      numTravelers: travelersParsed.value,
      additionalDetails,
    };

    if (errors.length > 0) {
      invalidCount++;
      analyzedRows.push({
        rowIndex: i,
        rowNumber,
        status: "INVALID",
        reason: errors.join("; "),
        errors,
        matchedLeadId: null,
        matchedLeadName: null,
        duplicateOfRowNumber: null,
        duplicateField: null,
        normalizedPhone: normPhone,
        normalizedEmail: normEmail,
        data,
        raw,
      });
      continue;
    }

    // Check against existing PostgreSQL leads first (skip empty emails)
    const dbPhoneMatch = dbByPhone.get(normPhone);
    const dbEmailMatch = normEmail ? dbByEmail.get(normEmail) : undefined;
    const dbMatch = dbPhoneMatch ?? dbEmailMatch;

    if (dbMatch) {
      duplicateDbCount++;
      const field = describeDuplicateField(Boolean(dbPhoneMatch), Boolean(dbEmailMatch));
      const matchedLabel = dbMatch.name ? `${dbMatch.name} (${dbMatch.id})` : dbMatch.id;
      const reason = `Matches existing lead ${matchedLabel} by ${field}`;

      analyzedRows.push({
        rowIndex: i,
        rowNumber,
        status: "DUPLICATE_DB",
        reason,
        errors: [],
        matchedLeadId: dbMatch.id,
        matchedLeadName: dbMatch.name ?? null,
        duplicateOfRowNumber: null,
        duplicateField: field,
        normalizedPhone: normPhone,
        normalizedEmail: normEmail,
        data,
        raw,
      });

      // Still register in seen maps so later identical rows in the sheet show in-file duplicate info
      if (!seenInFileByPhone.has(normPhone)) seenInFileByPhone.set(normPhone, rowNumber);
      if (normEmail && !seenInFileByEmail.has(normEmail)) {
        seenInFileByEmail.set(normEmail, rowNumber);
      }
      continue;
    }

    // Check against earlier valid rows within this same file/sheet (skip empty emails)
    const filePhoneRow = seenInFileByPhone.get(normPhone);
    const fileEmailRow = normEmail ? seenInFileByEmail.get(normEmail) : undefined;
    const firstRowNumber = filePhoneRow ?? fileEmailRow;

    if (firstRowNumber !== undefined) {
      duplicateInFileCount++;
      const field = describeDuplicateField(
        filePhoneRow !== undefined,
        fileEmailRow !== undefined,
      );
      const reason = `Duplicate of row ${firstRowNumber} in this file (${field})`;

      analyzedRows.push({
        rowIndex: i,
        rowNumber,
        status: "DUPLICATE_IN_FILE",
        reason,
        errors: [],
        matchedLeadId: null,
        matchedLeadName: null,
        duplicateOfRowNumber: firstRowNumber,
        duplicateField: field,
        normalizedPhone: normPhone,
        normalizedEmail: normEmail,
        data,
        raw,
      });
      continue;
    }

    // Mark as valid and record keys for subsequent in-file duplicate detection
    seenInFileByPhone.set(normPhone, rowNumber);
    if (normEmail) seenInFileByEmail.set(normEmail, rowNumber);
    validCount++;

    analyzedRows.push({
      rowIndex: i,
      rowNumber,
      status: "VALID",
      reason: null,
      errors: [],
      matchedLeadId: null,
      matchedLeadName: null,
      duplicateOfRowNumber: null,
      duplicateField: null,
      normalizedPhone: normPhone,
      normalizedEmail: normEmail,
      data,
      raw,
    });
  }

  return {
    totalRows: rawRows.length,
    validCount,
    duplicateDbCount,
    duplicateInFileCount,
    duplicateCount: duplicateDbCount + duplicateInFileCount,
    invalidCount,
    rows: analyzedRows,
  };
}

export function getMissingRequiredMappings(
  mapping: LeadColumnMapping,
): ImportFieldKey[] {
  return REQUIRED_FIELDS.filter((field) => !mapping[field]);
}

