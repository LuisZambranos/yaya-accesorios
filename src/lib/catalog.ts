import {
  ApiCategory,
  ApiProduct,
  ApiProductListResponse,
  ApiStoreSettings,
  AvailabilityMode,
} from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";

export interface CatalogCategory {
  id: number;
  name: string;
  slug: string;
}

export interface CatalogProduct {
  id: number;
  sku: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string | null;
  priceClp: number;
  material: string;
  measureOrFit: string | null;
  stock: number;
  availabilityMode: AvailabilityMode;
  leadTimeNote: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  isNew: boolean;
  image: string;
  images: string[];
}

export interface StoreConfig {
  storeName: string;
  whatsappPhone: string;
  contactEmail: string | null;
}

const DEFAULT_STORE_CONFIG: StoreConfig = {
  storeName: "Accesorios Yaya",
  whatsappPhone: "56912345678",
  contactEmail: null,
};

function normalizeBaseUrl(raw: string): string {
  const cleaned = raw.trim().replace(/\/$/, "");
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `https://${cleaned}`;
}

function getApiBaseUrl(): string {
  if (process.env.API_BASE_URL) {
    return normalizeBaseUrl(process.env.API_BASE_URL);
  }
  if (process.env.NODE_ENV === "development") {
    return "http://127.0.0.1:8000";
  }
  if (process.env.FRONTEND_URL) {
    return normalizeBaseUrl(process.env.FRONTEND_URL);
  }
  // En Vercel Preview (ej. rama development), apuntar a la URL de la rama Preview,
  // nunca a VERCEL_PROJECT_PRODUCTION_URL (que es la BD de producción).
  if (process.env.VERCEL_ENV === "preview") {
    const previewHost = process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL;
    if (previewHost) {
      return normalizeBaseUrl(previewHost);
    }
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return normalizeBaseUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  }
  if (process.env.VERCEL_URL) {
    return normalizeBaseUrl(process.env.VERCEL_URL);
  }
  return "http://127.0.0.1:8000";
}

function mapApiProduct(item: ApiProduct): CatalogProduct {
  const imageUrls = item.images.map((img) => img.url);
  const createdMs = Date.parse(item.created_at);
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const isNew = Number.isFinite(createdMs) && Date.now() - createdMs < fourteenDaysMs;

  const availableStock =
    typeof item.available_stock === "number"
      ? item.available_stock
      : Math.max(0, item.stock - (item.reserved_stock ?? 0));

  return {
    id: item.id,
    sku: item.sku,
    categorySlug: item.category?.slug ?? "otros",
    categoryName: item.category?.name ?? "Joyas",
    name: item.name,
    slug: item.slug,
    description: item.description,
    priceClp: item.price_clp,
    material: item.material,
    measureOrFit: item.measure_or_fit,
    stock: availableStock,
    availabilityMode: item.availability_mode ?? (item.is_available ? "in_stock" : "out_of_stock"),
    leadTimeNote: item.lead_time_note ?? null,
    isAvailable: item.is_available,
    isFeatured: item.is_featured,
    isNew,
    image: imageUrls[0] ?? "/mock/aros-chunky-oro.jpg",
    images: imageUrls.length > 0 ? imageUrls : ["/mock/aros-chunky-oro.jpg"],
  };
}

async function safeFetchJson<T>(url: string): Promise<T | null> {
  try {
    const bypassCache =
      process.env.NODE_ENV === "development" ||
      process.env.VERCEL_ENV === "preview";
    const res = await fetch(
      url,
      bypassCache ? { cache: "no-store" } : { next: { revalidate: 60 } },
    );
    if (!res.ok) {
      console.error(`[catalog] HTTP ${res.status} al consultar ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[catalog] Error de red al consultar ${url}:`, err);
    return null;
  }
}

export async function fetchStoreConfig(): Promise<StoreConfig> {
  const base = getApiBaseUrl();
  const data = await safeFetchJson<ApiStoreSettings>(`${base}/api/v1/settings`);
  if (!data) return DEFAULT_STORE_CONFIG;
  return {
    storeName: data.store_name,
    whatsappPhone: data.whatsapp_phone,
    contactEmail: data.contact_email,
  };
}

export async function fetchStoreData(): Promise<{
  settings: StoreConfig;
  categories: CatalogCategory[];
  products: CatalogProduct[];
}> {
  const base = getApiBaseUrl();
  const [settings, apiCategories, apiProducts] = await Promise.all([
    fetchStoreConfig(),
    safeFetchJson<ApiCategory[]>(`${base}/api/v1/categories`),
    safeFetchJson<ApiProductListResponse>(`${base}/api/v1/products?page_size=600`),
  ]);

  return {
    settings,
    categories: (apiCategories ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    })),
    products: (apiProducts?.items ?? []).map(mapApiProduct),
  };
}

export async function fetchProductDetail(slug: string): Promise<{
  settings: StoreConfig;
  product: CatalogProduct | null;
  related: CatalogProduct[];
}> {
  const base = getApiBaseUrl();
  const [settings, apiProduct] = await Promise.all([
    fetchStoreConfig(),
    safeFetchJson<ApiProduct>(`${base}/api/v1/products/${encodeURIComponent(slug)}`),
  ]);

  const product = apiProduct ? mapApiProduct(apiProduct) : null;
  const catParam = product ? `&category=${encodeURIComponent(product.categorySlug)}` : "";
  const apiList = await safeFetchJson<ApiProductListResponse>(
    `${base}/api/v1/products?page_size=8${catParam}`
  );

  const related = (apiList?.items ?? [])
    .filter((item) => item.slug !== slug)
    .slice(0, 4)
    .map(mapApiProduct);

  return { settings, product, related };
}

export function buildGeneralWhatsAppUrl(phone: string, storeName = "Accesorios Yaya"): string {
  const cleanPhone = phone.replace(/\D+/g, "") || DEFAULT_STORE_CONFIG.whatsappPhone;
  const text = `Hola! Quiero consultar por las joyas de ${storeName}.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export function buildProductWhatsAppUrl(
  phone: string,
  product: Pick<CatalogProduct, "sku" | "name" | "priceClp" | "material" | "measureOrFit">,
  quantity = 1
): string {
  const cleanPhone = phone.replace(/\D+/g, "") || DEFAULT_STORE_CONFIG.whatsappPhone;
  const unit = formatCLP(product.priceClp);
  const spec = product.measureOrFit
    ? `${product.material}, ${product.measureOrFit}`
    : product.material;
  const text =
    quantity > 1
      ? `Hola! Quiero ${quantity} unidades de "${product.name}" [${product.sku}] (${spec}, ${unit} c/u, total ${formatCLP(product.priceClp * quantity)}) de Accesorios Yaya. ¿Están disponibles?`
      : `Hola! Me interesa "${product.name}" [${product.sku}] (${spec}, ${unit}) que vi en Accesorios Yaya. ¿Está disponible?`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
