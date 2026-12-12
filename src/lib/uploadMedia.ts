import { CloudinarySignature } from "@/lib/apiTypes";
import { optimizeImageForUpload } from "@/lib/optimizeImage";

export interface UploadedImageAsset {
  url: string;
  public_id: string;
}

/**
 * Optimiza la foto a WebP en el cliente, solicita firma segura al backend
 * y sube directamente a Cloudinary reportando el progreso (0-100).
 */
export async function uploadProductImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedImageAsset> {
  onProgress?.(5);
  const optimized = await optimizeImageForUpload(file);
  onProgress?.(20);

  const sigRes = await fetch("/api/v1/media/signature", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder_suffix: "products" }),
  });

  if (!sigRes.ok) {
    const err = await sigRes.json().catch(() => ({}));
    throw new Error(
      err.detail ?? "No se pudo obtener autorización para subir la foto."
    );
  }

  const sig = (await sigRes.json()) as CloudinarySignature;
  onProgress?.(30);

  const formData = new FormData();
  formData.append("file", optimized.blob, optimized.filename);
  formData.append("api_key", sig.api_key);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);
  formData.append("allowed_formats", sig.allowed_formats);

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloud_name}/image/upload`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const ratio = event.loaded / event.total;
      const percent = Math.min(98, Math.round(30 + ratio * 68));
      onProgress?.(percent);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as {
            secure_url: string;
            public_id: string;
          };
          onProgress?.(100);
          resolve({
            url: data.secure_url,
            public_id: data.public_id,
          });
        } catch {
          reject(new Error("Respuesta inválida de Cloudinary."));
        }
      } else {
        reject(new Error(`Error subiendo imagen (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Error de red al subir la imagen a Cloudinary."));
    };

    xhr.send(formData);
  });
}
