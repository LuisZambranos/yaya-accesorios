/**
 * Optimiza una imagen tomada desde el celular o galería antes de subirla:
 * - Redimensiona a un máximo de 1200px en su lado mayor (mantiene proporción).
 * - Convierte a WebP (calidad 0.82) en el navegador.
 * - Incluye fallback automático a JPEG si Safari no soporta codificación WebP en canvas.
 */

const MAX_DIMENSION = 1200;
const OUTPUT_QUALITY = 0.82;

export interface OptimizedImageResult {
  blob: Blob;
  filename: string;
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo leer la imagen seleccionada."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function optimizeImageForUpload(
  file: File
): Promise<OptimizedImageResult> {
  const img = await loadImageFromFile(file);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("El navegador no soporta procesamiento de imágenes.");
  }

  ctx.drawImage(img, 0, 0, width, height);

  // Intentamos WebP primero; si el navegador devuelve null o fallback PNG, usamos JPEG
  let blob = await canvasToBlob(canvas, "image/webp", OUTPUT_QUALITY);
  let mimeType: "image/webp" | "image/jpeg" = "image/webp";

  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", OUTPUT_QUALITY);
    mimeType = "image/jpeg";
  }

  if (!blob) {
    throw new Error("No se pudo comprimir la imagen.");
  }

  const baseName = file.name.replace(/\.[^/.]+$/, "") || "joya";
  const ext = mimeType === "image/webp" ? "webp" : "jpg";

  return {
    blob,
    filename: `${baseName}.${ext}`,
    mimeType,
    width,
    height,
  };
}
