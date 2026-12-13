import { CatalogProduct } from "@/lib/catalog";

/** Normaliza texto a minúsculas y sin tildes. */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Equivalencias frecuentes en joyería para que la búsqueda sea más natural. */
const TOKEN_SYNONYMS: Record<string, string[]> = {
  plata: ["plata", "platead", "rodio"],
  plateado: ["platead", "plata", "rodio"],
  plateada: ["platead", "plata", "rodio"],
  oro: ["oro", "dorad"],
  dorado: ["dorad", "oro"],
  dorada: ["dorad", "oro"],
  aros: ["aro", "argolla", "arete"],
  aro: ["aro", "argolla", "arete"],
  argolla: ["argolla", "aro"],
  collar: ["collar", "cadena", "gargantilla"],
  collares: ["collar", "cadena", "gargantilla"],
  pulsera: ["pulsera", "esclava", "brazalete"],
  pulseras: ["pulsera", "esclava", "brazalete"],
  anillo: ["anillo", "sortija"],
  anillos: ["anillo", "sortija"],
  circon: ["circon", "brillante", "cristal"],
  circones: ["circon", "brillante", "cristal"],
};

/** Variantes válidas para una palabra buscada (incluye singular simple y sinónimos). */
export function expandSearchToken(token: string): string[] {
  const variants = new Set<string>([token]);

  const synonyms = TOKEN_SYNONYMS[token];
  if (synonyms) {
    for (const syn of synonyms) variants.add(syn);
  }

  // Permite que plurales ("aros", "anillos") encuentren singulares ("aro", "anillo")
  if (token.length > 3 && token.endsWith("es")) {
    variants.add(token.slice(0, -2));
  }
  if (token.length > 3 && token.endsWith("s")) {
    variants.add(token.slice(0, -1));
  }

  return Array.from(variants);
}

export function tokenizeQuery(rawQuery: string): string[] {
  return normalizeSearchText(rawQuery.trim())
    .split(/\s+/)
    .filter(Boolean);
}

/** Calcula qué tan bien coincide un producto con la búsqueda (0 = no coincide). */
export function scoreProductMatch(
  product: CatalogProduct,
  rawQuery: string,
): number {
  const normalizedQuery = normalizeSearchText(rawQuery.trim());
  if (!normalizedQuery) return 1;

  const tokens = tokenizeQuery(rawQuery);
  if (tokens.length === 0) return 1;

  const sku = normalizeSearchText(product.sku);
  const name = normalizeSearchText(product.name);
  const material = normalizeSearchText(product.material);
  const category = normalizeSearchText(product.categoryName);
  const measure = normalizeSearchText(product.measureOrFit ?? "");
  const description = normalizeSearchText(product.description ?? "");

  const fullHaystack = `${sku} ${name} ${material} ${category} ${measure} ${description}`;

  // Todas las palabras escritas deben coincidir en algún campo (en cualquier orden)
  let tokenScore = 0;
  for (const token of tokens) {
    const variants = expandSearchToken(token);
    if (!variants.some((v) => fullHaystack.includes(v))) {
      return 0;
    }

    if (variants.some((v) => sku.includes(v))) {
      tokenScore += 25;
    } else if (variants.some((v) => name.includes(v))) {
      tokenScore += 20;
    } else if (variants.some((v) => category.includes(v) || material.includes(v))) {
      tokenScore += 12;
    } else {
      tokenScore += 6;
    }
  }

  // Bonos por coincidencia exacta o frase directa
  if (sku === normalizedQuery) return 200;
  if (sku.startsWith(normalizedQuery)) return 170;
  if (name.startsWith(normalizedQuery)) return 150;
  if (name.includes(normalizedQuery)) return 120;

  return 40 + tokenScore;
}

export function matchesProductQuery(
  product: CatalogProduct,
  rawQuery: string,
): boolean {
  return scoreProductMatch(product, rawQuery) > 0;
}
