/**
 * Tipos compartidos entre el frontend Next.js y la API FastAPI (/api/v1/*).
 */

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  display_order: number;
}

export interface ApiProductImage {
  id: number;
  url: string;
  public_id: string;
  position: number;
}

export type AvailabilityMode = "in_stock" | "on_demand" | "out_of_stock";

export interface ApiProduct {
  id: number;
  category_id: number;
  category: ApiCategory | null;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  price_clp: number;
  material: string;
  measure_or_fit: string | null;
  stock: number;
  availability_mode: AvailabilityMode;
  lead_time_note: string | null;
  supplier_name?: string | null;
  supplier_sku?: string | null;
  supplier_url?: string | null;
  supplier_note?: string | null;
  is_available: boolean;
  is_featured: boolean;
  needs_review: boolean;
  created_at: string;
  updated_at: string;
  images: ApiProductImage[];
}

export interface ApiProductListResponse {
  items: ApiProduct[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ApiUser {
  id: number;
  email: string;
  role: "admin" | "customer" | string;
  full_name?: string | null;
  phone?: string | null;
  is_active?: boolean;
  created_at: string;
}

export interface CloudinarySignature {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowed_formats: string;
}

export interface ApiStoreSettings {
  store_name: string;
  whatsapp_phone: string;
  contact_email: string | null;
}
