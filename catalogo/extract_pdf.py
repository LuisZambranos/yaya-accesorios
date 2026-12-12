"""Convierte cada página del PDF del catálogo a PNG y extrae los recortes individuales
de cada producto junto con los textos/precios y sus coordenadas espaciales.

Uso:
    ..\.venv\Scripts\python.exe catalogo/extract_pdf.py
"""

from __future__ import annotations

import json
from pathlib import Path

import fitz  # PyMuPDF

ROOT_DIR = Path(__file__).resolve().parents[1]
CATALOG_DIR = ROOT_DIR / "catalogo"
PAGES_DIR = CATALOG_DIR / "paginas"
CROPS_DIR = CATALOG_DIR / "recortes"

PDF_CANDIDATES = [
    ROOT_DIR / "CATALOGO-ACCESORIOS-BANO-DE-ORO.pdf",
    CATALOG_DIR / "CATALOGO-ACCESORIOS-BANO-DE-ORO.pdf",
    CATALOG_DIR / "catalogo_bano_oro.pdf",
]


def find_pdf() -> Path:
    for candidate in PDF_CANDIDATES:
        if candidate.exists():
            return candidate
    raise FileNotFoundError("No se encontró el archivo PDF del catálogo.")


def boxes_overlap_ratio(a: fitz.Rect, b: fitz.Rect) -> float:
    inter = a & b
    if inter.is_empty:
        return 0.0
    min_area = min(a.get_area(), b.get_area())
    return inter.get_area() / min_area if min_area > 0 else 0.0


def deduplicate_rects(rects: list[fitz.Rect]) -> list[fitz.Rect]:
    kept: list[fitz.Rect] = []
    for r in rects:
        if any(boxes_overlap_ratio(r, existing) > 0.80 for existing in kept):
            continue
        kept.append(r)
    return kept


def main() -> None:
    pdf_path = find_pdf()
    PAGES_DIR.mkdir(parents=True, exist_ok=True)
    CROPS_DIR.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(pdf_path)
    print(f"PDF abierto: {pdf_path.name} ({len(doc)} páginas)")

    pages_summary: list[dict] = []

    for page_idx in range(len(doc)):
        page_num = page_idx + 1
        page = doc[page_idx]
        page_rect = page.rect
        page_area = page_rect.get_area()

        # 1. Renderizar página completa a PNG
        pix = page.get_pixmap(dpi=160, alpha=False)
        page_png_rel = f"catalogo/paginas/pagina_{page_num:02d}.png"
        pix.save(ROOT_DIR / page_png_rel)

        # 2. Extraer líneas de texto con coordenadas
        text_items: list[dict] = []
        text_dict = page.get_text("dict")
        for block in text_dict.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                spans_text = "".join(span.get("text", "") for span in line.get("spans", [])).strip()
                if not spans_text:
                    continue
                bbox = line.get("bbox", [0, 0, 0, 0])
                text_items.append(
                    {
                        "text": spans_text,
                        "bbox": [round(v, 1) for v in bbox],
                    }
                )

        # 3. Detectar imágenes de productos incrustadas en la página
        raw_rects: list[fitz.Rect] = []
        for img_info in page.get_image_info(xrefs=True):
            bbox = fitz.Rect(img_info["bbox"]) & page_rect
            if bbox.is_empty:
                continue
            w, h = bbox.width, bbox.height
            area_ratio = bbox.get_area() / page_area if page_area > 0 else 0
            # Ignorar fondos de página completa (>75% del área) o iconos diminutos (<55pt)
            if area_ratio > 0.75 or w < 55 or h < 55:
                continue
            raw_rects.append(bbox)

        # Ordenar de arriba a abajo (agrupando filas cada ~45pt) y de izquierda a derecha
        raw_rects.sort(key=lambda r: (round(r.y0 / 45), r.x0))
        unique_rects = deduplicate_rects(raw_rects)

        crops_info: list[dict] = []
        for crop_idx, rect in enumerate(unique_rects, start=1):
            crop_pix = page.get_pixmap(clip=rect, dpi=220, alpha=False)
            crop_rel = f"catalogo/recortes/p{page_num:02d}_prod{crop_idx:02d}.png"
            crop_pix.save(ROOT_DIR / crop_rel)
            crops_info.append(
                {
                    "crop_index": crop_idx,
                    "image_path": crop_rel,
                    "bbox": [round(rect.x0, 1), round(rect.y0, 1), round(rect.x1, 1), round(rect.y1, 1)],
                }
            )

        pages_summary.append(
            {
                "page": page_num,
                "width": round(page_rect.width, 1),
                "height": round(page_rect.height, 1),
                "page_image": page_png_rel,
                "texts": text_items,
                "crops": crops_info,
            }
        )
        print(
            f"  Página {page_num:02d}/{len(doc)}: "
            f"{len(crops_info)} recortes, {len(text_items)} textos"
        )

    raw_json_path = CATALOG_DIR / "estructura_raw.json"
    raw_json_path.write_text(
        json.dumps(pages_summary, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Extracción completada -> {raw_json_path}")


if __name__ == "__main__":
    main()
