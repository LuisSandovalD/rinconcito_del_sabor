import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Rinconcito del Sabor",
        short_name: "Rinconcito",
        description: "Operación integral del restaurante",
        id: "/",
        scope: "/",
        start_url: process.env.LAN_MODE === "1" ? "/dashboard" : "/",
        display: "standalone",
        background_color: "#f4f6f3",
        theme_color: "#173d2c",
        orientation: "any",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }],
    };
}
