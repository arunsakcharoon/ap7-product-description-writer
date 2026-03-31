"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { TONES } from "@/config/constants";
import type { Tone } from "@/types";

interface ToneSelectorProps {
  value: Tone;
  onChange: (tone: Tone) => void;
  disabled?: boolean;
}

export function ToneSelector({ value, onChange, disabled }: ToneSelectorProps) {
  return (
    <div className="flex items-center gap-3">
      <Label htmlFor="tone-select" className="text-sm font-medium whitespace-nowrap">
        Tone
      </Label>
      <Select value={value} onValueChange={(v) => onChange(v as Tone)} disabled={disabled}>
        <SelectTrigger id="tone-select" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TONES.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
