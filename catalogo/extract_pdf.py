r"""Convierte cada página del PDF del catálogo a PNG y recorta las 488 fotos individuales
limpias de cada accesorio (eliminando la etiqueta fucsia del precio para dejar la foto lista
para e-commerce), además de asociar su precio exacto desde el texto vectorial del PDF.

Uso:
    .\.venv\Scripts\python.exe catalogo/extract_pdf.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw

ROOT_DIR = Path(__file__).resolve().parents[1]
CATALOG_DIR = ROOT_DIR / "catalogo"
PAGES_DIR = CATALOG_DIR / "paginas"
CROPS_DIR = CATALOG_DIR / "recortes"

PDF_CANDIDATES = [
    ROOT_DIR / "CATALOGO-ACCESORIOS-BANO-DE-ORO.pdf",
    CATALOG_DIR / "CATALOGO-ACCESORIOS-BANO-DE-ORO.pdf",
    CATALOG_DIR / "catalogo_bano_oro.pdf",
]

# Columnas estándar (5 por fila) en puntos PDF (ancho 960pt), con margen interior limpio
COLS_5 = [
    (6.0, 177.5),
    (200.0, 372.5),
    (395.0, 567.5),
    (590.0, 762.5),
    (785.0, 955.5),
]

# Fila 1 especial de la página 43 (4 columnas)
COLS_4_P43 = [
    (6.0, 217.5),
    (245.0, 457.5),
    (485.0, 703.5),
    (731.0, 955.5),
]

# Rangos verticales exactos del área blanca de fotografía de cada fila
ROW1_Y = (84.0, 217.5)
ROW2_Y = (284.0, 416.0)


def find_pdf() -> Path:
    for candidate in PDF_CANDIDATES:
        if candidate.exists():
            return candidate
    raise FileNotFoundError("No se encontró el archivo PDF del catálogo.")


def parse_price_clp(text: str) -> int | None:
    digits = re.sub(r"\D+", "", text)
    return int(digits) if digits else None


def clean_crop_overlays(img: Image.Image, remove_consult_badge: bool = True) -> Image.Image:
    """Limpia la etiqueta fucsia de precio (esquina inferior derecha) usando el color
    de fondo local de la foto para que quede lista para tienda."""
    out = img.copy()
    w, h = out.size
    draw = ImageDraw.Draw(out)

    # Color de fondo tomado cerca del borde derecho medio (blanco de estudio o gris claro)
    sample_x = max(0, w - 8)
    sample_y = max(0, int(h * 0.55))
    bg_color = out.getpixel((sample_x, sample_y))

    # Cubrimos la caja fucsia "P: XX.000" en la esquina inferior derecha
    tag_x0 = int(w * 0.62)
    tag_y0 = int(h * 0.83)
    draw.rectangle([tag_x0, tag_y0, w, h], fill=bg_color)

    # Si arriba a la izquierda aparece la píldora crema "Consultar disponibilidad", detectamos
    if remove_consult_badge:
        top_sample = out.getpixel((int(w * 0.25), int(h * 0.06)))
        # La píldora crema tiene tono cálido no blanco puro (R>240, G~235..246, B~220..238)
        if top_sample[0] - top_sample[2] >= 8 and top_sample[2] < 245:
            corner_bg = out.getpixel((w - 8, 8))
            draw.rectangle([0, 0, int(w * 0.78), int(h * 0.14)], fill=corner_bg)

    return out


def main() -> None:
    pdf_path = find_pdf()
    PAGES_DIR.mkdir(parents=True, exist_ok=True)
    CROPS_DIR.mkdir(parents=True, exist_ok=True)

    # Limpiamos recortes previos de filas completas
    for old_file in CROPS_DIR.glob("*.png"):
        old_file.unlink()

    doc = pymupdf.open(pdf_path)
    print(f"PDF abierto: {pdf_path.name} ({len(doc)} páginas)")

    DPI = 220
    scale = DPI / 72.0
    slots_output: list[dict] = []

    for page_idx in range(len(doc)):
        page_num = page_idx + 1
        page = doc[page_idx]

        # 1. Guardar PNG completo de la página (160 DPI para inspección)
        page_png_rel = f"catalogo/paginas/pagina_{page_num:02d}.png"
        if not (ROOT_DIR / page_png_rel).exists():
            page.get_pixmap(dpi=160, alpha=False).save(ROOT_DIR / page_png_rel)

        # 2. Extraer textos de precio con su centro X, Y
        price_tags: list[dict] = []
        text_dict = page.get_text("dict")
        for block in text_dict.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                txt = "".join(span.get("text", "") for span in line.get("spans", [])).strip()
                price = parse_price_clp(txt)
                if price is None:
                    continue
                b = line.get("bbox", [0, 0, 0, 0])
                price_tags.append(
                    {
                        "raw": txt,
                        "price_clp": price,
                        "cx": (b[0] + b[2]) / 2.0,
                        "cy": (b[1] + b[3]) / 2.0,
                        "bbox": b,
                    }
                )

        # Render de alta resolución para recortar celdas limpias
        hi_pix = page.get_pixmap(dpi=DPI, alpha=False)
        hi_img = Image.frombytes("RGB", (hi_pix.width, hi_pix.height), hi_pix.samples)

        row_defs = [
            (1, ROW1_Y, COLS_4_P43 if page_num == 43 else COLS_5),
            (2, ROW2_Y, COLS_5),
        ]

        slot_in_page = 0
        for row_num, (y0, y1), cols in row_defs:
            for col_idx, (x0, x1) in enumerate(cols, start=1):
                # Celda vacía conocida: página 32, fila 2, columna 5
                if page_num == 32 and row_num == 2 and col_idx == 5:
                    continue

                # Buscar el precio vectorial que cae dentro de esta tarjeta
                matching = [
                    pt
                    for pt in price_tags
                    if (x0 - 15) <= pt["cx"] <= (x1 + 15)
                    and (y0 - 10) <= pt["cy"] <= (y1 + 20)
                ]
                if not matching:
                    continue

                slot_in_page += 1
                price_info = matching[0]

                px0 = max(0, int(round(x0 * scale)))
                py0 = max(0, int(round(y0 * scale)))
                px1 = min(hi_img.width, int(round(x1 * scale)))
                py1 = min(hi_img.height, int(round(y1 * scale)))

                raw_crop = hi_img.crop((px0, py0, px1, py1))
                clean_crop = clean_crop_overlays(raw_crop, remove_consult_badge=False)

                crop_rel = f"catalogo/recortes/p{page_num:02d}_item{slot_in_page:02d}.png"
                clean_crop.save(ROOT_DIR / crop_rel, optimize=True)

                slots_output.append(
                    {
                        "global_index": len(slots_output) + 1,
                        "page": page_num,
                        "slot_in_page": slot_in_page,
                        "row": row_num,
                        "col": col_idx,
                        "price_clp": price_info["price_clp"],
                        "price_raw": price_info["raw"],
                        "image_path": crop_rel,
                        "page_image": page_png_rel,
                    }
                )

    raw_json_path = CATALOG_DIR / "estructura_raw.json"
    raw_json_path.write_text(
        json.dumps(slots_output, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Total productos recortados y con precio vectorial: {len(slots_output)}")


if __name__ == "__main__":
    main()
