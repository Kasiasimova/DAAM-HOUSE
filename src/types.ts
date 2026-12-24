export interface CartItem {
  key: string;
  id: string;
  name: string;
  category: string;
  formatLabel: string;
  unitPrice: number | null; // null means price confirmed individually on order
  priceHint?: string;
  quantity: number;
  image?: string;
  cropMode?: PhotoCropMode;
}

export type PhotoCropMode = 'full' | 'single_wa' | 'top_pair' | 'bottom_pair';

export interface LeadSubmission {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
  total?: number;
  hasUnpriced?: boolean;
  courier?: boolean;
  savedAt?: number;
}
