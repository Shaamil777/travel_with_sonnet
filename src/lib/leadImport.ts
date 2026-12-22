export type ImportFieldKey =
  | "name"
  | "phone"
  | "email"
  | "destination"
  | "travelDates"
  | "numTravelers"
  | "additionalDetails";

export type LeadColumnMapping = Partial<Record<ImportFieldKey, string>>;

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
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
  name: "Full Name",
  phone: "Phone / WhatsApp",
  email: "Email Address",
  destination: "Destination / Package",
  travelDates: "Travel Dates",
  numTravelers: "Travelers (Pax)",
  additionalDetails: "Notes / Details",
};

const REQUIRED_FIELDS: ImportFieldKey[] = ["name", "phone", "email"];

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

/**
 * RFC-4180 compliant CSV parser.
 * Handles quoted fields, escaped quotes (""), commas/newlines inside quotes,
 * UTF-8 BOM, CRLF/LF/CR endings, and skips completely blank rows.
 */
export function parseCsvText(csvText: string): ParsedCsvResult {
  if (typeof csvText !== "string") {
    return { headers: [], rows: [] };
  }

  const input = csvText.replace(/^\uFEFF/, "");
  if (!input.trim()) {
    return { headers: [], rows: [] };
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

  // Filter out completely blank records
  const nonEmptyRecords = records.filter((cells) =>
    cells.some((cell) => cell.trim().length > 0),
  );

  if (nonEmptyRecords.length === 0) {
    return { headers: [], rows: [] };
  }

  const rawHeaders = nonEmptyRecords[0].map((h) => h.trim());
  const seenHeaders = new Map<string, number>();
  const activeColumns: { index: number; header: string }[] = [];

  for (let colIdx = 0; colIdx < rawHeaders.length; colIdx++) {
    const base = rawHeaders[colIdx];
    const hasDataInColumn = nonEmptyRecords
      .slice(1)
      .some((r) => (r[colIdx] ?? "").trim().length > 0);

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

  for (let rowIdx = 1; rowIdx < nonEmptyRecords.length; rowIdx++) {
    const cells = nonEmptyRecords[rowIdx];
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

  return { headers, rows };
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
    "customer name",
    "client name",
    "lead name",
    "traveller name",
    "traveler name",
    "traveller",
    "traveler",
    "contact name",
  ],
  phone: [
    "phone",
    "phone number",
    "mobile",
    "mobile number",
    "whatsapp",
    "whatsapp number",
    "whatsapp no",
    "contact number",
    "contact no",
    "phone no",
    "mobile no",
    "tel",
    "telephone",
    "cell",
  ],
  email: ["email", "email address", "e mail", "mail", "mail id", "email id"],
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
  phone: ["whatsapp", "phone", "mobile", "telephone", "contact no"],
  email: ["email", "e mail"],
  travelDates: ["travel date", "departure", "trip date", "dates"],
  numTravelers: ["pax", "traveler", "traveller", "group size", "guest", "headcount"],
  additionalDetails: ["note", "message", "comment", "remark", "detail", "requirement", "enquir", "inquir"],
  name: ["full name", "customer name", "client name", "lead name", "name"],
};

const MAPPING_PRIORITY: ImportFieldKey[] = [
  "destination",
  "phone",
  "email",
  "travelDates",
  "numTravelers",
  "additionalDetails",
  "name",
];

/**
 * Auto-guesses CRM field mappings from spreadsheet column headers.
 * Exact alias matches run first so specific headers (e.g., "Package Name")
 * never get mistakenly assigned to "name".
 */
export function suggestColumnMapping(headers: string[]): LeadColumnMapping {
  const mapping: LeadColumnMapping = {};
  const usedHeaders = new Set<string>();
  const normalizedHeaders = headers.map((header) => ({
    raw: header,
    norm: normalizeHeaderKey(header),
  }));

  // Pass 1: exact alias matches
  for (const field of MAPPING_PRIORITY) {
    const aliases = HEADER_EXACT_ALIASES[field];
    const match = normalizedHeaders.find(
      (h) => !usedHeaders.has(h.raw) && aliases.includes(h.norm),
    );
    if (match) {
      mapping[field] = match.raw;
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
      usedHeaders.add(match.raw);
    }
  }

  return mapping;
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
    const rowNumber = i + 2; // row 1 is header

    const name = getMappedValue(raw, mapping, "name");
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

    if (!mapping.email || !EMAIL_REGEX.test(normEmail)) {
      errors.push("Enter a valid email address");
    } else if (normEmail.length > 160) {
      errors.push("Email must be 160 characters or fewer");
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

    // Check against existing PostgreSQL leads first
    const dbPhoneMatch = dbByPhone.get(normPhone);
    const dbEmailMatch = dbByEmail.get(normEmail);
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
      if (!seenInFileByEmail.has(normEmail)) seenInFileByEmail.set(normEmail, rowNumber);
      continue;
    }

    // Check against earlier valid rows within this same file/sheet
    const filePhoneRow = seenInFileByPhone.get(normPhone);
    const fileEmailRow = seenInFileByEmail.get(normEmail);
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
    seenInFileByEmail.set(normEmail, rowNumber);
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

