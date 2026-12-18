import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Accesorios Yaya",
    short_name: "Yaya",
    description:
      "Catálogo de joyería en Baño de Oro y Plata 925. Gestiona solicitudes y pedidos desde cualquier dispositivo.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF7F5",
    theme_color: "#592534",
    lang: "es-CL",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Panel Admin",
        short_name: "Admin",
        description: "Gestionar solicitudes e inventario",
        url: "/admin?tab=orders",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Mis pedidos",
        short_name: "Pedidos",
        description: "Ver el estado de mis solicitudes",
        url: "/mi-cuenta",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
