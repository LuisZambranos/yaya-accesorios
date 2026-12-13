r"""Analiza las 49 páginas del catálogo con Gemini Vision (gemini-3.5-flash-lite)
con caché por página y control de cuota para el Free Tier de AI Studio,
cruzando cada tarjeta con los 488 recortes limpios y precios vectoriales exactos
extraídos del PDF para producir catalogo/productos.json sin saltarse ningún producto.

Uso:
    .\.venv\Scripts\python.exe catalogo/generate_productos_json.py
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[1]
CATALOG_DIR = ROOT_DIR / "catalogo"
CACHE_DIR = CATALOG_DIR / "cache_ia"
RAW_JSON = CATALOG_DIR / "estructura_raw.json"
OUT_JSON = CATALOG_DIR / "productos.json"

load_dotenv(ROOT_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = "gemini-3.5-flash-lite"


def build_page_prompt(page_num: int, slots: list[dict]) -> str:
    slots_desc = "\n".join(
        f"- slot {s['slot_in_page']} (fila {s['row']}, col {s['col']}, precio CLP {s['price_clp']})"
        for s in slots
    )
    return f"""Analiza esta imagen de la página {page_num} del catálogo de joyería "Accesorios Yaya".
La página tiene exactamente {len(slots)} productos en estos slots (de arriba a abajo, izquierda a derecha):
{slots_desc}

IMPORTANTE: En algunas páginas del PDF original, el título impreso debajo de la foto dice solo "Collar", "Pulsera", "Aros" o "Anillo", o está desfasado respecto a la foto real.
Para CADA UNO de los {len(slots)} slots, observa la FOTO REAL de ese slot y su código SKU impreso abajo a la izquierda (ej. CO195-3, PU135, AR116, AN003) y devuelve un JSON array con exactamente {len(slots)} objetos con estas claves exactas:
- "slot_in_page": número entero (1..{len(slots)})
- "sku": string con el código impreso en esa tarjeta (ej. "CO195-3")
- "printed_title": string con el título tal cual aparece impreso abajo en esa tarjeta
- "name": string con un nombre comercial claro, fiel a la FOTO REAL de ese slot (ej. "Collar Girasol con Circones", "Pulsera Hilo Rojo San Benito", "Aros Argolla Flor Tricolor", "Anillo Serpiente con Esmeralda")
- "visual_description": descripción breve y elegante (1 oración, máx 160 caracteres) de lo que muestra la joya en la foto
- "category": una de ["Collares", "Pulseras", "Aros", "Anillos"] según la joya y el SKU (CO=Collares, PU=Pulseras, AR=Aros, AN=Anillos)
- "material": clasifica con precisión según la foto y texto usando una de estas opciones:
  "Baño de Oro 18k",
  "Baño de Oro Tricolor (3 Oros)",
  "Baño de Oro Bicolor",
  "Baño de Oro con Circones",
  "Baño de Oro y Perlas",
  "Baño de Oro y Esmalte",
  "Hilo Tejido y Baño de Oro",
  "Piedras / Cristales y Baño de Oro",
  "Baño Plateado / Rodio"
- "measure_or_fit": medida si aparece en el texto (ej. "45 cm", "55 cm", "60 cm", "16 mm", "19 cm") o en anillos indica "Ajustable" si se ve abierto en la foto o "Talla estándar" si es cerrado; null si no aplica
- "consultar_disponibilidad": boolean (true SOLO si esa tarjeta tiene la etiqueta "Consultar disponibilidad" arriba a la izquierda)

Responde ÚNICAMENTE con el JSON array válido, sin bloques markdown."""


async def analyze_page(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    page_num: int,
    slots: list[dict],
) -> list[dict]:
    cache_file = CACHE_DIR / f"page_{page_num:02d}.json"
    if cache_file.exists():
        cached = json.loads(cache_file.read_text(encoding="utf-8"))
        if isinstance(cached, list) and len(cached) == len(slots):
            return cached

    page_img_path = ROOT_DIR / slots[0]["page_image"]
    b64_img = base64.b64encode(page_img_path.read_bytes()).decode("ascii")
    prompt = build_page_prompt(page_num, slots)

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent"
    )
    headers = {"x-goog-api-key": GEMINI_API_KEY}
    payload = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": "image/png", "data": b64_img}},
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
            "maxOutputTokens": 4096,
        },
    }

    async with sem:
        for attempt in range(6):
            try:
                res = await client.post(url, headers=headers, json=payload)
                if res.status_code in (429, 503):
                    wait_s = 15 * (attempt + 1)
                    print(f"  Página {page_num:02d} cuota ({res.status_code}), esperando {wait_s}s...")
                    await asyncio.sleep(wait_s)
                    continue
                res.raise_for_status()
                data = res.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                if text.startswith("```"):
                    text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
                parsed = json.loads(text)
                if isinstance(parsed, list) and len(parsed) == len(slots):
                    cache_file.write_text(
                        json.dumps(parsed, ensure_ascii=False, indent=2),
                        encoding="utf-8",
                    )
                    print(f"  Página {page_num:02d}/49 OK ({len(parsed)} productos)")
                    await asyncio.sleep(2.5)  # Ritmo amigable con Free Tier RPM
                    return parsed
                print(
                    f"  Página {page_num:02d} devolvió conteo distinto, reintentando..."
                )
            except Exception as exc:
                print(f"  Página {page_num:02d} intento {attempt + 1} error: {exc}")
                await asyncio.sleep(5 * (attempt + 1))

    raise RuntimeError(f"No se pudo procesar la página {page_num} tras 6 intentos.")


async def async_main() -> None:
    if not GEMINI_API_KEY:
        raise RuntimeError("Falta GEMINI_API_KEY en .env")

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    raw_slots: list[dict] = json.loads(RAW_JSON.read_text(encoding="utf-8"))
    by_page: dict[int, list[dict]] = {}
    for s in raw_slots:
        by_page.setdefault(s["page"], []).append(s)

    sem = asyncio.Semaphore(2)
    async with httpx.AsyncClient(timeout=60.0) as client:
        tasks = [
            analyze_page(client, sem, page_num, slots)
            for page_num, slots in sorted(by_page.items())
        ]
        results_per_page = await asyncio.gather(*tasks)

    final_products: list[dict] = []
    for (page_num, slots), ai_items in zip(sorted(by_page.items()), results_per_page, strict=True):
        ai_by_slot = {int(item["slot_in_page"]): item for item in ai_items}
        for s in slots:
            ai = ai_by_slot.get(s["slot_in_page"], {})
            final_products.append(
                {
                    "id": s["global_index"],
                    "page": page_num,
                    "position_in_page": s["slot_in_page"],
                    "sku": ai.get("sku", f"P{page_num:02d}-{s['slot_in_page']:02d}"),
                    "name": ai.get("name", "Accesorio Baño de Oro"),
                    "printed_title": ai.get("printed_title", ""),
                    "category": ai.get("category", "Collares"),
                    "material": ai.get("material", "Baño de Oro 18k"),
                    "measure_or_fit": ai.get("measure_or_fit"),
                    "visual_description": ai.get("visual_description", ""),
                    "price_clp": s["price_clp"],
                    "is_available": not bool(ai.get("consultar_disponibilidad", False)),
                    "image_path": s["image_path"],
                    "page_image": s["page_image"],
                }
            )

    OUT_JSON.write_text(
        json.dumps(final_products, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nListo! Guardados {len(final_products)} productos en {OUT_JSON}")


if __name__ == "__main__":
    asyncio.run(async_main())
