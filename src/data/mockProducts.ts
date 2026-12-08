/**
 * Datos de ejemplo (mockup) para visualizar y ajustar el diseño del catálogo
 * antes de conectar el backend FastAPI + PostgreSQL en los bloques 2-4.
 *
 * Estructura alineada con el esquema SQL (categories, products, product_images).
 */

export type MaterialType = "Plata 925" | "Baño de Oro 18k";

export interface MockCategory {
  id: number;
  name: string;
  slug: string;
  displayOrder: number;
}

export interface MockProduct {
  id: number;
  categorySlug: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  priceClp: number;
  material: MaterialType;
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isNew?: boolean;
  image: string;
  details: string[];
}

/** Número de WhatsApp de demostración (luego vendrá de configuración / env). */
export const MOCK_WHATSAPP_PHONE = "56912345678";

export const MOCK_CATEGORIES: MockCategory[] = [
  { id: 1, name: "Aros", slug: "aros", displayOrder: 1 },
  { id: 2, name: "Collares", slug: "collares", displayOrder: 2 },
  { id: 3, name: "Pulseras", slug: "pulseras", displayOrder: 3 },
  { id: 4, name: "Anillos", slug: "anillos", displayOrder: 4 },
];

export const MOCK_PRODUCTS: MockProduct[] = [
  {
    id: 1,
    categorySlug: "aros",
    categoryName: "Aros",
    name: "Aros Chunky Orgánicos",
    slug: "aros-chunky-organicos",
    description:
      "Argollas pequeñas de silueta orgánica en baño de oro 18k. Livianas, cómodas para uso diario y con brillo espejo que eleva cualquier look.",
    priceClp: 12990,
    material: "Baño de Oro 18k",
    stock: 4,
    isAvailable: true,
    isFeatured: true,
    isNew: true,
    image: "/mock/aros-chunky-oro.jpg",
    details: [
      "Baño de oro 18k hipoalergénico",
      "Cierre click seguro y liviano",
      "Diámetro aproximado: 1.6 cm",
    ],
  },
  {
    id: 2,
    categorySlug: "aros",
    categoryName: "Aros",
    name: "Argollas Clásicas Lisas",
    slug: "argollas-clasicas-lisas",
    description:
      "Un básico atemporal en Plata 925 auténtica. Finas, ultralivianas y perfectas para combinar con otros aros o usar solas todos los días.",
    priceClp: 14990,
    material: "Plata 925",
    stock: 6,
    isAvailable: true,
    isFeatured: false,
    image: "/mock/aros-argolla-plata.jpg",
    details: [
      "Plata fina ley 925 certificada",
      "Acabado pulido espejo",
      "Diámetro aproximado: 3.0 cm",
    ],
  },
  {
    id: 3,
    categorySlug: "collares",
    categoryName: "Collares",
    name: "Collar Ojo Turco & Coral",
    slug: "collar-ojo-turco-coral",
    description:
      "Cadena delicada en baño de oro con dije de ojo turco protector y detalle de cuenta coral. Un amuleto femenino lleno de luz.",
    priceClp: 16990,
    material: "Baño de Oro 18k",
    stock: 2,
    isAvailable: true,
    isFeatured: false,
    isNew: true,
    image: "/mock/collar-ojo-turco.jpg",
    details: [
      "Baño de oro 18k de alta durabilidad",
      "Largo cadena: 45 cm + 5 cm extensión",
      "Ideal para regalo",
    ],
  },
  {
    id: 4,
    categorySlug: "pulseras",
    categoryName: "Pulseras",
    name: "Pulsera Mariposas de Color",
    slug: "pulsera-mariposas-de-color",
    description:
      "Pulsera en Plata 925 con delicadas mariposas esmaltadas en tonos pastel y vibrantes. Un detalle alegre, femenino y muy cómodo.",
    priceClp: 19990,
    material: "Plata 925",
    stock: 3,
    isAvailable: true,
    isFeatured: false,
    isNew: true,
    image: "/mock/pulsera-mariposas.jpg",
    details: [
      "Plata 925 con esmalte brillante",
      "Largo ajustable: 17 cm a 20 cm",
      "Cierre mosquetón seguro",
    ],
  },
  {
    id: 5,
    categorySlug: "anillos",
    categoryName: "Anillos",
    name: "Anillo Cruzado Zirconias",
    slug: "anillo-cruzado-zirconias",
    description:
      "Diseño abierto y envolvente en baño de oro con micro zirconias que capturan la luz desde cada ángulo. Sofisticado y ajustable.",
    priceClp: 13990,
    material: "Baño de Oro 18k",
    stock: 1,
    isAvailable: true,
    isFeatured: false,
    image: "/mock/anillo-cruzado-oro.jpg",
    details: [
      "Baño de oro 18k con zirconias AAA",
      "Diseño sutilmente ajustable",
      "Liviano y cómodo en el dedo",
    ],
  },
  {
    id: 6,
    categorySlug: "collares",
    categoryName: "Collares",
    name: "Collar Perla Solitaria",
    slug: "collar-perla-solitaria",
    description:
      "Cadena fina en Plata 925 coronada por una perla luminosa minimalista. Elegancia sutil para ocasiones especiales o looks diarios.",
    priceClp: 18990,
    material: "Plata 925",
    stock: 0,
    isAvailable: false,
    isFeatured: false,
    image: "/mock/collar-perla-plata.jpg",
    details: [
      "Plata 925 con perla de agua dulce",
      "Largo cadena: 42 cm",
      "Se repone pronto — consulta por reserva",
    ],
  },
];

export function buildWhatsAppUrl(
  product: Pick<MockProduct, "name" | "priceClp" | "material">,
  quantity = 1
): string {
  const format = (n: number) => `$${Math.round(n).toLocaleString("es-CL")}`;
  const text =
    quantity > 1
      ? `Hola! Quiero ${quantity} unidades de "${product.name}" (${product.material}, ${format(product.priceClp)} c/u, total ${format(product.priceClp * quantity)}) que vi en Accesorios Yaya. ¿Están disponibles?`
      : `Hola! Me interesa "${product.name}" (${product.material}, ${format(product.priceClp)}) que vi en Accesorios Yaya. ¿Está disponible?`;
  return `https://wa.me/${MOCK_WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;
}
