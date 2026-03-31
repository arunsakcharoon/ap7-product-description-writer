import Papa from "papaparse";
import type { ProductInput, ProductResult } from "@/types";

export function parseCsvFile(
  csvText: string
): { data: ProductInput[]; errors: string[] } {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const errors: string[] = [];
  const data: ProductInput[] = [];

  if (result.errors.length > 0) {
    for (const err of result.errors) {
      errors.push(`Row ${(err.row ?? 0) + 1}: ${err.message}`);
    }
  }

  for (let i = 0; i < result.data.length; i++) {
    const row = result.data[i];
    const name = row.name?.trim();
    const category = row.category?.trim();
    const features = row.features?.trim();

    if (!name || !category || !features) {
      errors.push(
        `Row ${i + 2}: Missing required field(s) — name: "${name || ""}", category: "${category || ""}", features: "${features || ""}"`
      );
      continue;
    }

    data.push({
      name,
      category,
      features,
      targetCustomer: row.target_customer?.trim() || row.targetcustomer?.trim() || undefined,
    });
  }

  return { data, errors };
}

export function productResultsToCsv(results: ProductResult[]): string {
  const rows = results.map((r) => {
    const base: Record<string, string> = {
      name: r.input.name,
      category: r.input.category,
      features: r.input.features,
      target_customer: r.input.targetCustomer || "",
    };

    if (r.generated) {
      base.seo_title = r.generated.seoTitle;
      base.description = r.generated.description;
      for (let i = 0; i < 5; i++) {
        base[`feature_${i + 1}`] = r.generated.featureBullets[i] || "";
      }
      for (let i = 0; i < 10; i++) {
        base[`keyword_${i + 1}`] = r.generated.seoKeywords[i] || "";
      }
      base.status = "success";
    } else {
      base.seo_title = "";
      base.description = "";
      for (let i = 0; i < 5; i++) {
        base[`feature_${i + 1}`] = "";
      }
      for (let i = 0; i < 10; i++) {
        base[`keyword_${i + 1}`] = "";
      }
      base.status = r.error || "failed";
    }

    return base;
  });

  return Papa.unparse(rows);
}
