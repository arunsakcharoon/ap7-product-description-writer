import type { ProductInput } from "@/types";
import { MAX_CSV_SIZE_BYTES, MAX_CSV_ROWS, MAX_FIELD_LENGTH, REQUIRED_CSV_COLUMNS } from "@/config/constants";

export function sanitizeString(input: string): string {
  return input
    .trim()
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .slice(0, MAX_FIELD_LENGTH);
}

export function validateProductInput(
  input: unknown
): { valid: true; data: ProductInput } | { valid: false; error: string } {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid input: expected an object" };
  }

  const obj = input as Record<string, unknown>;

  if (!obj.name || typeof obj.name !== "string" || obj.name.trim().length === 0) {
    return { valid: false, error: "Product name is required" };
  }

  if (!obj.category || typeof obj.category !== "string" || obj.category.trim().length === 0) {
    return { valid: false, error: "Product category is required" };
  }

  if (!obj.features || typeof obj.features !== "string" || obj.features.trim().length === 0) {
    return { valid: false, error: "Product features are required" };
  }

  const data: ProductInput = {
    name: sanitizeString(obj.name as string),
    category: sanitizeString(obj.category as string),
    features: sanitizeString(obj.features as string),
  };

  if (obj.targetCustomer && typeof obj.targetCustomer === "string" && obj.targetCustomer.trim().length > 0) {
    data.targetCustomer = sanitizeString(obj.targetCustomer as string);
  }

  return { valid: true, data };
}

export function validateCsvFile(
  size: number,
  type: string
): { valid: true } | { valid: false; error: string } {
  if (size > MAX_CSV_SIZE_BYTES) {
    return { valid: false, error: `File too large. Maximum size is ${MAX_CSV_SIZE_BYTES / (1024 * 1024)} MB` };
  }

  const allowedTypes = ["text/csv", "application/vnd.ms-excel", "text/plain"];
  if (!allowedTypes.includes(type) && !type.includes("csv")) {
    return { valid: false, error: "Invalid file type. Please upload a CSV file" };
  }

  return { valid: true };
}

export function validateCsvData(
  headers: string[],
  rowCount: number
): { valid: true } | { valid: false; error: string } {
  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase());

  const missingColumns = REQUIRED_CSV_COLUMNS.filter(
    (col) => !normalizedHeaders.includes(col)
  );

  if (missingColumns.length > 0) {
    return {
      valid: false,
      error: `Missing required columns: ${missingColumns.join(", ")}. Required: ${REQUIRED_CSV_COLUMNS.join(", ")}`,
    };
  }

  if (rowCount === 0) {
    return { valid: false, error: "CSV file is empty — no data rows found" };
  }

  if (rowCount > MAX_CSV_ROWS) {
    return { valid: false, error: `Too many rows (${rowCount}). Maximum is ${MAX_CSV_ROWS}` };
  }

  return { valid: true };
}
