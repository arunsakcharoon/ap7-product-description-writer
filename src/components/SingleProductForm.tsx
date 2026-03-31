"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import type { Tone, GeneratedContent } from "@/types";

interface SingleProductFormProps {
  tone: Tone;
  onResult: (result: GeneratedContent) => void;
}

export function SingleProductForm({ tone, onResult }: SingleProductFormProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [features, setFeatures] = useState("");
  const [targetCustomer, setTargetCustomer] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim() || !category.trim() || !features.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/generate-single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: {
            name: name.trim(),
            category: category.trim(),
            features: features.trim(),
            targetCustomer: targetCustomer.trim() || undefined,
          },
          tone,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.error || "Generation failed");
        return;
      }

      onResult(data.data);
      toast.success("Product description generated!");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                placeholder="e.g., Wireless Noise-Cancelling Headphones"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                maxLength={500}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-category">Category *</Label>
              <Input
                id="product-category"
                placeholder="e.g., Electronics, Audio"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={loading}
                maxLength={500}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-features">Key Features *</Label>
            <Textarea
              id="product-features"
              placeholder="e.g., Active noise cancellation, 30-hour battery, Bluetooth 5.3, Foldable design, Built-in microphone"
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              disabled={loading}
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="target-customer">Target Customer (optional)</Label>
            <Input
              id="target-customer"
              placeholder="e.g., Commuters, remote workers, music enthusiasts"
              value={targetCustomer}
              onChange={(e) => setTargetCustomer(e.target.value)}
              disabled={loading}
              maxLength={500}
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Generating...
              </span>
            ) : (
              "Generate Description"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
