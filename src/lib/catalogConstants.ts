/**
 * Constantes reales del catálogo de Accesorios Yaya.
 * Basadas exclusivamente en las especificaciones presentes en su inventario real
 * (catálogo PDF de Baño de Oro + línea Plata 925 del flyer original).
 */

export const MATERIAL_PRESETS = [
  "Baño de Oro 18k",
  "Baño de Oro con Circones",
  "Baño de Oro y Esmalte",
  "Baño de Oro y Perlas",
  "Piedras / Cristales y Baño de Oro",
  "Hilo Tejido y Baño de Oro",
  "Baño de Oro Tricolor (3 Oros)",
  "Baño de Oro Bicolor",
  "Baño Plateado / Rodio",
  "Plata 925",
] as const;

export const MEASURE_PRESETS = [
  "45 cm",
  "50 cm",
  "55 cm",
  "60 cm",
  "17+3 cm",
  "19 cm",
  "16 mm",
  "8 mm",
  "Ajustable",
  "Talla estándar",
] as const;

/** Prefijos estándar de SKU usados en el catálogo real de Accesorios Yaya. */
export const CATEGORY_SKU_PREFIX: Record<string, string> = {
  collares: "CO",
  pulseras: "PU",
  aros: "AR",
  anillos: "AN",
};
