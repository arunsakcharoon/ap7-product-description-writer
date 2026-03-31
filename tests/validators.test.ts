import { describe, it, expect } from "vitest";
import {
  validateProductInput,
  validateCsvData,
  validateCsvFile,
  sanitizeString,
} from "@/lib/validators";

describe("sanitizeString", () => {
  it("trims whitespace", () => {
    expect(sanitizeString("  hello  ")).toBe("hello");
  });

  it("removes control characters", () => {
    expect(sanitizeString("hello\x00world")).toBe("helloworld");
  });

  it("truncates to max length", () => {
    const long = "a".repeat(600);
    expect(sanitizeString(long).length).toBe(500);
  });
});

describe("validateProductInput", () => {
  it("accepts valid input", () => {
    const result = validateProductInput({
      name: "Headphones",
      category: "Electronics",
      features: "Noise cancellation, 30hr battery",
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.name).toBe("Headphones");
    }
  });

  it("accepts valid input with target customer", () => {
    const result = validateProductInput({
      name: "Headphones",
      category: "Electronics",
      features: "Noise cancellation",
      targetCustomer: "Commuters",
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.targetCustomer).toBe("Commuters");
    }
  });

  it("rejects missing name", () => {
    const result = validateProductInput({
      name: "",
      category: "Electronics",
      features: "Noise cancellation",
    });
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("name");
    }
  });

  it("rejects missing category", () => {
    const result = validateProductInput({
      name: "Headphones",
      category: "",
      features: "Noise cancellation",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects missing features", () => {
    const result = validateProductInput({
      name: "Headphones",
      category: "Electronics",
      features: "",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects null input", () => {
    expect(validateProductInput(null).valid).toBe(false);
  });

  it("rejects non-object input", () => {
    expect(validateProductInput("string").valid).toBe(false);
  });
});

describe("validateCsvFile", () => {
  it("accepts valid csv file", () => {
    expect(validateCsvFile(1000, "text/csv").valid).toBe(true);
  });

  it("rejects oversized file", () => {
    const result = validateCsvFile(3 * 1024 * 1024, "text/csv");
    expect(result.valid).toBe(false);
  });

  it("rejects invalid mime type", () => {
    const result = validateCsvFile(1000, "application/json");
    expect(result.valid).toBe(false);
  });
});

describe("validateCsvData", () => {
  it("accepts valid headers and count", () => {
    expect(validateCsvData(["name", "category", "features"], 5).valid).toBe(true);
  });

  it("accepts case-insensitive headers", () => {
    expect(validateCsvData(["Name", "CATEGORY", "Features"], 5).valid).toBe(true);
  });

  it("rejects missing columns", () => {
    const result = validateCsvData(["name", "price"], 5);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("category");
      expect(result.error).toContain("features");
    }
  });

  it("rejects empty csv", () => {
    const result = validateCsvData(["name", "category", "features"], 0);
    expect(result.valid).toBe(false);
  });

  it("rejects too many rows", () => {
    const result = validateCsvData(["name", "category", "features"], 101);
    expect(result.valid).toBe(false);
  });
});
