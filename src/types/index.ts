export type Tone = "professional" | "casual" | "luxury" | "budget-friendly";

export interface ProductInput {
  name: string;
  category: string;
  features: string;
  targetCustomer?: string;
}

export interface GeneratedContent {
  seoTitle: string;
  description: string;
  featureBullets: string[];
  seoKeywords: string[];
}

export interface ProductResult {
  input: ProductInput;
  generated: GeneratedContent | null;
  error?: string;
}

export interface BatchProgress {
  type: "progress" | "complete" | "error";
  completed: number;
  total: number;
  currentProduct?: string;
  results?: ProductResult[];
  error?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
