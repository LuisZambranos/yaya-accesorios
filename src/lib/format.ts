/**
 * Formatea un precio en Pesos Chilenos (CLP) siempre como número entero sin decimales.
 * Ejemplo: 12990 -> "$12.990"
 */
export function formatCLP(price: number): string {
  const rounded = Math.round(price);
  return `$${rounded.toLocaleString("es-CL")}`;
}

/**
 * Formatea en vivo el texto de un input numérico CLP separando miles con punto.
 * Ejemplo: "110000" -> "110.000"
 */
export function formatClpInput(raw: string): string {
  const digits = raw.replace(/\D+/g, "").replace(/^0+/, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("es-CL");
}

/**
 * Convierte un texto formateado con puntos ("110.000") a entero CLP (110000).
 */
export function parseClpInput(formatted: string): number {
  const digits = formatted.replace(/\D+/g, "");
  return digits ? Number(digits) : 0;
}
