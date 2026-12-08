/**
 * Formatea un precio en Pesos Chilenos (CLP) siempre como número entero sin decimales.
 * Ejemplo: 12990 -> "$12.990"
 */
export function formatCLP(price: number): string {
  const rounded = Math.round(price);
  return `$${rounded.toLocaleString("es-CL")}`;
}
