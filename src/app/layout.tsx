import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { PwaInstallSheet } from "@/components/PwaInstallSheet";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#592534",
};

export const metadata: Metadata = {
  title: {
    default: "Accesorios Yaya — Joyas que realzan tu estilo",
    template: "%s | Accesorios Yaya",
  },
  description:
    "Catálogo de joyería en Baño de Oro y Plata 925: aros, collares, pulseras y anillos. Brilla en cada detalle y pide directo por WhatsApp.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Yaya",
  },
  icons: {
    icon: [
      { url: "/favicon-yaya.png?v=2" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon-yaya.png?v=2",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-yaya-bg font-sans text-yaya-wine antialiased">
        <ToastProvider>
          <PwaRegistrar />
          <PwaInstallSheet />
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
