import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { parseCsvFile, productResultsToCsv } from "@/lib/csv-parser";
import type { ProductResult, GeneratedContent } from "@/types";

describe("parseCsvFile", () => {
  it("parses valid CSV file", () => {
    const csv = readFileSync(join(__dirname, "fixtures/valid-products.csv"), "utf-8");
    const result = parseCsvFile(csv);
    expect(result.data.length).toBe(5);
    expect(result.errors.length).toBe(0);
    expect(result.data[0].name).toBe("Wireless Headphones");
    expect(result.data[0].category).toBe("Electronics");
    expect(result.data[0].targetCustomer).toBe("Commuters and remote workers");
  });

  it("rejects CSV with wrong columns", () => {
    const csv = readFileSync(join(__dirname, "fixtures/invalid-products.csv"), "utf-8");
    const result = parseCsvFile(csv);
    // All rows should fail since required columns are missing
    expect(result.data.length).toBe(0);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("handles empty CSV", () => {
    const result = parseCsvFile("name,category,features\n");
    expect(result.data.length).toBe(0);
  });

  it("skips rows with missing fields", () => {
    const csv = "name,category,features\nGood Product,Electronics,Feature A\n,Missing,Feature B\n";
    const result = parseCsvFile(csv);
    expect(result.data.length).toBe(1);
    expect(result.errors.length).toBe(1);
  });
});

describe("productResultsToCsv", () => {
  it("generates CSV with generated content", () => {
    const generated: GeneratedContent = {
      seoTitle: "Best Headphones 2026",
      description: "A great product description.",
      featureBullets: ["Bullet 1", "Bullet 2", "Bullet 3", "Bullet 4", "Bullet 5"],
      seoKeywords: ["kw1", "kw2", "kw3", "kw4", "kw5", "kw6", "kw7", "kw8", "kw9", "kw10"],
    };

    const results: ProductResult[] = [
      {
        input: { name: "Headphones", category: "Electronics", features: "ANC" },
        generated,
      },
    ];

    const csv = productResultsToCsv(results);
    expect(csv).toContain("Best Headphones 2026");
    expect(csv).toContain("Bullet 1");
    expect(csv).toContain("kw1");
    expect(csv).toContain("success");
  });

  it("handles failed results", () => {
    const results: ProductResult[] = [
      {
        input: { name: "Widget", category: "Gadgets", features: "None" },
        generated: null,
        error: "API error",
      },
    ];

    const csv = productResultsToCsv(results);
    expect(csv).toContain("API error");
  });
});
