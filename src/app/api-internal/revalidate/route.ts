import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/**
 * Route Handler interno para revalidación ISR on-demand.
 * Invocado por FastAPI cada vez que se crea, edita o elimina un producto/categoría.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET ?? "dev-revalidate-secret";
  const providedSecret = request.headers.get("x-revalidate-secret");

  if (!providedSecret || providedSecret !== secret) {
    return NextResponse.json({ detail: "No autorizado" }, { status: 401 });
  }

  let paths: string[] = ["/"];
  try {
    const body = (await request.json()) as { paths?: unknown };
    if (Array.isArray(body.paths)) {
      const validPaths = body.paths.filter(
        (p): p is string => typeof p === "string" && p.startsWith("/")
      );
      if (validPaths.length > 0) {
        paths = validPaths;
      }
    }
  } catch {
    // Si el body viene vacío, revalidamos el catálogo principal "/"
  }

  for (const path of paths) {
    revalidatePath(path);
  }

  return NextResponse.json({ revalidated: true, paths });
}
