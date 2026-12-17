import { NextRequest, NextResponse } from "next/server";

const ACCESS_COOKIE_NAME = "yaya_access_token";

function decodeBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + "=".repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyJwtPayload(
  token: string,
  secret: string
): Promise<{ role?: string; exp?: number } | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const encoder = new TextEncoder();

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureBytes = decodeBase64Url(signatureB64);
    const dataBytes = encoder.encode(`${headerB64}.${payloadB64}`);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes.buffer as ArrayBuffer,
      dataBytes
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(decodeBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson) as { role?: string; exp?: number };

    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  // /admin/login redirige a /login?next=/admin en su propia página
  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (!accessToken) {
    // Si no hay access_token en absoluto, permitimos que el cliente intente
    // silent refresh con yaya_refresh_token (cuyo Path es /api/v1/auth)
    // sin mostrar UI de admin hasta validar.
    return NextResponse.next();
  }

  const secret =
    process.env.JWT_SECRET_KEY ||
    "dev-secret-cambia-esto-en-produccion-min-32-chars";
  const payload = await verifyJwtPayload(accessToken, secret);

  if (payload && payload.role !== "admin") {
    // Cliente autenticado intentando entrar a /admin: bloqueo inmediato en servidor (0ms)
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
