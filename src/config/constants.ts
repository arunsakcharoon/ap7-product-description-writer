import type { Tone } from "@/types";

export const MAX_CSV_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_ROWS = 100;
export const MAX_FIELD_LENGTH = 500;
export const BATCH_CONCURRENCY = 3;

export const TONES: { value: Tone; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "casual", label: "Casual" },
  { value: "luxury", label: "Luxury" },
  { value: "budget-friendly", label: "Budget-Friendly" },
];

export const REQUIRED_CSV_COLUMNS = ["name", "category", "features"] as const;
