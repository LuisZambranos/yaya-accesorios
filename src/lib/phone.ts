/**
 * Utilidad compartida para normalizar teléfonos chilenos (prefijo +56)
 * sin importar si el usuario escribe +56, 56, 09 o solo los 9 dígitos.
 */

export function normalizePhoneCL(rawPhone: string): {
  normalized: string | null;
  error: string | null;
} {
  let cleaned = rawPhone.trim().replace(/[\s\-().]+/g, "");
  if (!cleaned) {
    return { normalized: null, error: "El número de teléfono es obligatorio" };
  }

  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  let digits: string;
  if (cleaned.startsWith("+")) {
    digits = cleaned.slice(1).replace(/\D+/g, "");
    if (digits.startsWith("560") && digits.length === 12) {
      digits = `56${digits.slice(3)}`;
    }
  } else {
    digits = cleaned.replace(/\D+/g, "");
    if (digits.startsWith("56") && digits.length >= 11) {
      if (digits.startsWith("560") && digits.length === 12) {
        digits = `56${digits.slice(3)}`;
      }
    } else if (digits.startsWith("0")) {
      digits = `56${digits.replace(/^0+/, "")}`;
    } else {
      digits = `56${digits}`;
    }
  }

  if (digits.startsWith("56")) {
    if (digits.length !== 11) {
      return {
        normalized: null,
        error: "Ingresa un número válido de 9 dígitos (ej. 9 1234 5678 o +56 9 1234 5678)",
      };
    }
  } else if (digits.length < 8 || digits.length > 15) {
    return {
      normalized: null,
      error: "Ingresa un número de teléfono válido",
    };
  }

  return { normalized: `+${digits}`, error: null };
}
