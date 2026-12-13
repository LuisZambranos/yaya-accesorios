r"""Importador automático e idempotente del catálogo inicial (488 productos).

Convierte cada recorte limpio de catalogo/recortes/ a WebP en memoria,
lo sube a Cloudinary nombrado por su SKU (yaya-accesorios/catalog/<SKU>)
e inserta los productos en PostgreSQL (Neon) con needs_review=True para que
la dueña pueda ir revisando stock o detalles desde /admin.

Uso desde la raíz:
    .\.venv\Scripts\python.exe api/scripts/import_catalog.py
"""

from __future__ import annotations

import asyncio
import hashlib
import io
import json
import sys
import time
from pathlib import Path

import httpx
from PIL import Image
from sqlalchemy import select

API_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = API_DIR.parent
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from app.core.config import get_settings  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.core.utils import slugify  # noqa: E402
from app.models.category import Category  # noqa: E402
from app.models.product import Product  # noqa: E402
from app.models.product_image import ProductImage  # noqa: E402

CATALOG_JSON = ROOT_DIR / "catalogo" / "productos.json"

CATEGORY_ORDER = {
    "Aros": 1,
    "Collares": 2,
    "Pulseras": 3,
    "Anillos": 4,
}


def sign_cloudinary(params: dict[str, str | int], api_secret: str) -> str:
    pairs = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1(f"{pairs}{api_secret}".encode()).hexdigest()


def png_to_webp_bytes(img_path: Path) -> bytes:
    with Image.open(img_path) as im:
        rgb = im.convert("RGB")
        buf = io.BytesIO()
        rgb.save(buf, format="WEBP", quality=86, method=4)
        return buf.getvalue()


async def upload_one_to_cloudinary(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    item: dict,
    cloud_name: str,
    api_key: str,
    api_secret: str,
    base_folder: str,
) -> tuple[str, str, str]:
    """Devuelve (sku, secure_url, public_id)."""
    sku = str(item["sku"]).strip().upper()
    img_path = ROOT_DIR / item["image_path"]
    webp_bytes = png_to_webp_bytes(img_path)

    folder = f"{base_folder}/catalog"
    safe_public_name = slugify(sku).upper()
    timestamp = int(time.time())

    params_to_sign: dict[str, str | int] = {
        "folder": folder,
        "overwrite": "true",
        "public_id": safe_public_name,
        "timestamp": timestamp,
    }
    signature = sign_cloudinary(params_to_sign, api_secret)
    upload_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"

    async with sem:
        for attempt in range(4):
            try:
                res = await client.post(
                    upload_url,
                    data={
                        "api_key": api_key,
                        "timestamp": str(timestamp),
                        "signature": signature,
                        "folder": folder,
                        "public_id": safe_public_name,
                        "overwrite": "true",
                    },
                    files={"file": (f"{safe_public_name}.webp", webp_bytes, "image/webp")},
                )
                if res.status_code in (429, 500, 502, 503, 504):
                    await asyncio.sleep(2 * (attempt + 1))
                    continue
                res.raise_for_status()
                payload = res.json()
                return sku, payload["secure_url"], payload["public_id"]
            except Exception as exc:
                if attempt == 3:
                    raise RuntimeError(f"Fallo subiendo {sku}: {exc}") from exc
                await asyncio.sleep(2 * (attempt + 1))

    raise RuntimeError(f"No se pudo subir {sku}")


async def async_main() -> None:
    if not CATALOG_JSON.exists():
        raise FileNotFoundError(f"No existe {CATALOG_JSON}")

    settings = get_settings()
    cloud_name = settings.cloudinary_cloud_name.strip()
    api_key = settings.cloudinary_api_key.strip()
    api_secret = settings.cloudinary_api_secret.strip()
    base_folder = settings.cloudinary_folder.strip() or "yaya-accesorios"

    if not cloud_name or not api_key or not api_secret:
        raise RuntimeError("Faltan credenciales de Cloudinary en .env")

    items: list[dict] = json.loads(CATALOG_JSON.read_text(encoding="utf-8"))
    print(f"Catálogo leído: {len(items)} productos en productos.json")

    with SessionLocal() as db:
        # 1. Asegurar las 4 categorías base
        cat_map: dict[str, int] = {}
        for cat_name, order in CATEGORY_ORDER.items():
            slug = slugify(cat_name)
            cat = db.scalar(select(Category).where(Category.slug == slug))
            if not cat:
                cat = Category(name=cat_name, slug=slug, display_order=order)
                db.add(cat)
                db.flush()
            cat_map[cat_name] = cat.id
        db.commit()

        existing_skus = {
            s.upper() for s in db.scalars(select(Product.sku)).all() if s
        }
        existing_slugs = set(db.scalars(select(Product.slug)).all())
        has_featured = (
            db.scalar(select(Product.id).where(Product.is_featured.is_(True)))
            is not None
        )

    pending_items = [
        it for it in items if str(it["sku"]).strip().upper() not in existing_skus
    ]
    print(
        f"Ya existentes en BD: {len(existing_skus)} | "
        f"Por importar ahora: {len(pending_items)}"
    )
    if not pending_items:
        print("Todo el catálogo ya está importado.")
        return

    # 2. Subir imágenes en lotes de 50 para ir guardando progreso incremental en BD
    sem = asyncio.Semaphore(10)
    batch_size = 50
    total_inserted = 0

    async with httpx.AsyncClient(timeout=45.0) as client:
        for start in range(0, len(pending_items), batch_size):
            chunk = pending_items[start : start + batch_size]
            tasks = [
                upload_one_to_cloudinary(
                    client,
                    sem,
                    it,
                    cloud_name,
                    api_key,
                    api_secret,
                    base_folder,
                )
                for it in chunk
            ]
            uploaded_results = await asyncio.gather(*tasks)
            asset_by_sku = {
                sku: (url, pub_id) for sku, url, pub_id in uploaded_results
            }

            with SessionLocal() as db:
                for idx_in_chunk, it in enumerate(chunk):
                    sku = str(it["sku"]).strip().upper()
                    url, pub_id = asset_by_sku[sku]
                    cat_name = it.get("category", "Collares")
                    cat_id = cat_map.get(cat_name, cat_map["Collares"])

                    base_slug = slugify(f"{it['name']}-{sku}")
                    slug = base_slug
                    counter = 2
                    while slug in existing_slugs:
                        slug = f"{base_slug}-{counter}"
                        counter += 1
                    existing_slugs.add(slug)

                    make_featured = not has_featured and start == 0 and idx_in_chunk == 0
                    if make_featured:
                        has_featured = True

                    measure = it.get("measure_or_fit")
                    measure_clean = str(measure).strip() if measure else None

                    product = Product(
                        category_id=cat_id,
                        sku=sku,
                        name=str(it["name"]).strip()[:160],
                        slug=slug[:180],
                        description=str(it.get("visual_description") or "").strip() or None,
                        price_clp=int(it["price_clp"]),
                        material=str(it.get("material") or "Baño de Oro 18k").strip()[:100],
                        measure_or_fit=measure_clean[:80] if measure_clean else None,
                        stock=1,
                        is_available=bool(it.get("is_available", True)),
                        is_featured=make_featured,
                        needs_review=True,
                    )
                    product.images.append(
                        ProductImage(url=url, public_id=pub_id, position=0)
                    )
                    db.add(product)

                db.commit()
                total_inserted += len(chunk)
                print(
                    f"  Progreso: {total_inserted}/{len(pending_items)} "
                    f"joyas subidas a Cloudinary y guardadas en Neon"
                )

    print(f"\nImportación completada con éxito: {total_inserted} joyas nuevas.")


if __name__ == "__main__":
    asyncio.run(async_main())
