"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import Papa from "papaparse";
import { validateCsvData } from "@/lib/validators";
import { MAX_CSV_SIZE_BYTES } from "@/config/constants";
import type { Tone, ProductInput, ProductResult, BatchProgress } from "@/types";

interface CsvUploadProps {
  tone: Tone;
  onResults: (results: ProductResult[]) => void;
}

export function CsvUpload({ tone, onResults }: CsvUploadProps) {
  const [parsedProducts, setParsedProducts] = useState<ProductInput[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0, current: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (file.size > MAX_CSV_SIZE_BYTES) {
      toast.error(`File too large. Maximum size is ${MAX_CSV_SIZE_BYTES / (1024 * 1024)} MB`);
      return;
    }

    if (!file.name.endsWith(".csv") && !file.type.includes("csv") && file.type !== "text/plain") {
      toast.error("Please upload a CSV file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const result = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.trim().toLowerCase(),
      });

      const headers = result.meta.fields || [];
      const validation = validateCsvData(headers, result.data.length);

      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }

      const products: ProductInput[] = [];
      const errors: string[] = [];

      for (let i = 0; i < result.data.length; i++) {
        const row = result.data[i];
        const name = row.name?.trim();
        const category = row.category?.trim();
        const features = row.features?.trim();

        if (!name || !category || !features) {
          errors.push(`Row ${i + 2}: missing required fields`);
          continue;
        }

        products.push({
          name,
          category,
          features,
          targetCustomer: row.target_customer?.trim() || row.targetcustomer?.trim() || undefined,
        });
      }

      if (errors.length > 0 && products.length === 0) {
        toast.error(`All rows have errors: ${errors[0]}`);
        return;
      }

      if (errors.length > 0) {
        toast.warning(`${errors.length} row(s) skipped due to missing data`);
      }

      setParsedProducts(products);
      setFileName(file.name);
      toast.success(`Loaded ${products.length} product(s) from ${file.name}`);
    };

    reader.readAsText(file);
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  async function handleGenerate() {
    if (parsedProducts.length === 0) return;

    setLoading(true);
    setProgress({ completed: 0, total: parsedProducts.length, current: "" });

    try {
      const res = await fetch("/api/generate-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: parsedProducts, tone }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        toast.error(errorData?.error || `Request failed (${res.status})`);
        setLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        toast.error("Streaming not supported");
        setLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const dataLine = line.replace(/^data: /, "").trim();
          if (!dataLine) continue;

          try {
            const event: BatchProgress = JSON.parse(dataLine);
            if (event.type === "progress") {
              setProgress({
                completed: event.completed,
                total: event.total,
                current: event.currentProduct || "",
              });
            } else if (event.type === "complete" && event.results) {
              onResults(event.results);
              toast.success(`Generated descriptions for ${event.results.length} product(s)`);
            }
          } catch {
            // Skip malformed events
          }
        }
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setParsedProducts([]);
    setFileName("");
    setProgress({ completed: 0, total: 0, current: "" });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        {parsedProducts.length === 0 ? (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-pointer hover:border-muted-foreground/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="space-y-2">
              <div className="text-4xl">📄</div>
              <p className="text-sm font-medium">
                Drop your CSV file here, or click to browse
              </p>
              <p className="text-xs text-muted-foreground">
                Required columns: name, category, features (optional: target_customer)
              </p>
              <p className="text-xs text-muted-foreground">Max 100 rows, 2 MB</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm">
                <span className="font-medium">{fileName}</span> — {parsedProducts.length} product(s)
              </p>
              <Button variant="outline" size="sm" onClick={handleReset} disabled={loading}>
                Clear
              </Button>
            </div>

            {/* Preview table */}
            <div className="rounded-md border max-h-48 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Features</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedProducts.slice(0, 5).map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell className="max-w-48 truncate">{p.features}</TableCell>
                    </TableRow>
                  ))}
                  {parsedProducts.length > 5 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground text-sm">
                        ...and {parsedProducts.length - 5} more
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Progress bar */}
            {loading && (
              <div className="space-y-2">
                <Progress value={(progress.completed / progress.total) * 100} />
                <p className="text-xs text-muted-foreground text-center">
                  Processing {progress.completed} of {progress.total}
                  {progress.current ? ` — ${progress.current}` : ""}
                </p>
              </div>
            )}

            <Button onClick={handleGenerate} disabled={loading} className="w-full">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Generating ({progress.completed}/{progress.total})...
                </span>
              ) : (
                `Generate All (${parsedProducts.length} products)`
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
