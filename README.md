# Accesorios Yaya — Catálogo Web & Panel Admin

> *"Joyas que realzan tu estilo"* · *"Brilla en cada detalle"*

Plataforma web moderna para **Accesorios Yaya** (baño de oro y plata 925), diseñada con estética editorial inspirada en Lumiel, catálogo rápido en Vercel (Next.js App Router) y API en Python (FastAPI + SQLAlchemy 2.0 + Alembic + PostgreSQL en Neon).

## Stack Tecnológico

- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS (`pnpm`)
- **Backend:** Python 3.12 + FastAPI (Serverless Function en Vercel `/api/*`)
- **Base de Datos:** PostgreSQL 16 (Docker local / Neon `us-east-1` en producción) + SQLAlchemy 2.0 + Alembic
- **Imágenes:** Cloudinary (subida directa firmada + conversión a WebP en cliente)
- **CI/CD:** GitHub Actions (ESLint, TypeScript, Next.js build, Ruff y Docker build check)

## Desarrollo Local

1. Copia `.env.example` a `.env`.
2. Levanta PostgreSQL y FastAPI con Docker:
   ```bash
   docker compose up --build
   ```
3. Ejecuta las migraciones iniciales de Alembic:
   ```bash
   docker compose exec api alembic upgrade head
   ```
4. Instala dependencias del frontend y levanta Next.js:
   ```bash
   pnpm install
   pnpm run dev
   ```
5. Abre `http://localhost:3000` y verifica `/api/v1/health`.
