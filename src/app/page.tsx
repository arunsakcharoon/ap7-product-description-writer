"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToneSelector } from "@/components/ToneSelector";
import { SingleProductForm } from "@/components/SingleProductForm";
import { CsvUpload } from "@/components/CsvUpload";
import { ResultsDisplay } from "@/components/ResultsDisplay";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { Tone, GeneratedContent, ProductResult } from "@/types";

export default function Home() {
  const [tone, setTone] = useState<Tone>("professional");
  const [mode, setMode] = useState<"single" | "csv">("single");
  const [singleResult, setSingleResult] = useState<GeneratedContent | null>(null);
  const [batchResults, setBatchResults] = useState<ProductResult[]>([]);

  function handleModeChange(value: string) {
    setMode(value as "single" | "csv");
  }

  return (
    <main className="flex-1 w-full">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            AI Product Description Writer
          </h1>
          <p className="text-muted-foreground">
            Generate SEO-optimized titles, descriptions, feature bullets, and keywords for your products.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Tabs value={mode} onValueChange={handleModeChange}>
            <TabsList>
              <TabsTrigger value="single">Single Product</TabsTrigger>
              <TabsTrigger value="csv">CSV Upload</TabsTrigger>
            </TabsList>
          </Tabs>
          <ToneSelector value={tone} onChange={setTone} />
        </div>

        {/* Form */}
        <ErrorBoundary>
          {mode === "single" ? (
            <SingleProductForm tone={tone} onResult={setSingleResult} />
          ) : (
            <CsvUpload tone={tone} onResults={setBatchResults} />
          )}
        </ErrorBoundary>

        {/* Results */}
        <ErrorBoundary>
          <ResultsDisplay
            singleResult={singleResult}
            batchResults={batchResults}
            mode={mode}
          />
        </ErrorBoundary>
      </div>
    </main>
  );
}
