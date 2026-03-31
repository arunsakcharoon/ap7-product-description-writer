"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { productResultsToCsv } from "@/lib/csv-parser";
import type { GeneratedContent, ProductResult } from "@/types";

function CopyButton({ text, label }: { text: string; label: string }) {
  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleCopy} className="h-6 px-2 text-xs">
      Copy
    </Button>
  );
}

function SingleResult({ content }: { content: GeneratedContent }) {
  return (
    <div className="space-y-6">
      {/* SEO Title */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">SEO Title</CardTitle>
            <CopyButton text={content.seoTitle} label="Title" />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold">{content.seoTitle}</p>
        </CardContent>
      </Card>

      {/* Description */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">Description</CardTitle>
            <CopyButton text={content.description} label="Description" />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{content.description}</p>
        </CardContent>
      </Card>

      {/* Feature Bullets */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">Feature Bullets</CardTitle>
            <CopyButton text={content.featureBullets.map((b) => `• ${b}`).join("\n")} label="Bullets" />
          </div>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5">
            {content.featureBullets.map((bullet, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="text-muted-foreground">•</span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* SEO Keywords */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">SEO Keywords</CardTitle>
            <CopyButton text={content.seoKeywords.join(", ")} label="Keywords" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {content.seoKeywords.map((keyword, i) => (
              <Badge key={i} variant="secondary">
                {keyword}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function BatchResults({ results }: { results: ProductResult[] }) {
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const successCount = results.filter((r) => r.generated).length;
  const failCount = results.length - successCount;

  function handleDownload() {
    const csv = productResultsToCsv(results);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "product-descriptions.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded!");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 text-sm">
          <Badge variant="secondary">{successCount} generated</Badge>
          {failCount > 0 && <Badge variant="destructive">{failCount} failed</Badge>}
        </div>
        <Button onClick={handleDownload} size="sm">
          Download CSV
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">#</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>SEO Title</TableHead>
              <TableHead className="w-24">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((r, i) => (
              <>
                <TableRow
                  key={i}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setExpandedRow(expandedRow === i ? null : i)}
                >
                  <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{r.input.name}</TableCell>
                  <TableCell className="max-w-48 truncate">
                    {r.generated?.seoTitle || "—"}
                  </TableCell>
                  <TableCell>
                    {r.generated ? (
                      <Badge variant="secondary" className="text-xs">Success</Badge>
                    ) : (
                      <Badge variant="destructive" className="text-xs">Failed</Badge>
                    )}
                  </TableCell>
                </TableRow>
                {expandedRow === i && r.generated && (
                  <TableRow key={`${i}-expanded`}>
                    <TableCell colSpan={4} className="p-4 bg-muted/30">
                      <SingleResult content={r.generated} />
                    </TableCell>
                  </TableRow>
                )}
                {expandedRow === i && !r.generated && (
                  <TableRow key={`${i}-error`}>
                    <TableCell colSpan={4} className="p-4 bg-muted/30">
                      <p className="text-sm text-destructive">{r.error || "Generation failed"}</p>
                    </TableCell>
                  </TableRow>
                )}
              </>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

interface ResultsDisplayProps {
  singleResult: GeneratedContent | null;
  batchResults: ProductResult[];
  mode: "single" | "csv";
}

export function ResultsDisplay({ singleResult, batchResults, mode }: ResultsDisplayProps) {
  if (mode === "single" && singleResult) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Generated Content</h2>
        <SingleResult content={singleResult} />
      </div>
    );
  }

  if (mode === "csv" && batchResults.length > 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Batch Results</h2>
        <BatchResults results={batchResults} />
      </div>
    );
  }

  return null;
}
