import { describe, expect, it, vi } from "vitest";
import { assertJsonContentType, assertSameOrigin } from "../src/lib/request-security";

describe("API request protections", () => {
  it("accepts a same-origin JSON mutation", async () => {
    const request = new Request("https://rinconcito.example/api/test", {
      method: "POST",
      headers: { origin: "https://rinconcito.example", "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: JSON.stringify({ value: 1 })
    });
    expect(() => assertSameOrigin(request)).not.toThrow();
    expect(() => assertJsonContentType(request)).not.toThrow();
  });

  it("rejects cross-site mutations", () => {
    const request = new Request("https://rinconcito.example/api/test", {
      method: "POST",
      headers: { origin: "https://attacker.example", "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: "{}"
    });
    expect(() => assertSameOrigin(request)).toThrow("La solicitud no es válida");
  });

  it("rejects requests with neither a trusted origin nor the AJAX header", () => {
    const request = new Request("https://rinconcito.example/api/test", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect(() => assertSameOrigin(request)).toThrow("La solicitud no es válida");
  });

  it("allows only the configured HTTPS origin behind the LAN proxy", () => {
    vi.stubEnv("LAN_MODE", "1"); vi.stubEnv("APP_URL", "https://192.168.1.50");
    try {
      const request = (origin: string, site = "same-origin") => new Request("http://127.0.0.1:3000/api/test", { method: "POST", headers: { origin, "sec-fetch-site": site }, body: "{}" });
      expect(() => assertSameOrigin(request("https://192.168.1.50"))).not.toThrow();
      expect(() => assertSameOrigin(request("https://malicious.example"))).toThrow();
      expect(() => assertSameOrigin(request("https://192.168.1.50", "cross-site"))).toThrow();
    } finally { vi.unstubAllEnvs(); }
  });

  it("rejects simple content types on JSON endpoints", () => {
    const request = new Request("https://rinconcito.example/api/test", {
      method: "POST",
      headers: { origin: "https://rinconcito.example", "content-type": "text/plain" },
      body: "{}"
    });
    expect(() => assertJsonContentType(request)).toThrow("El contenido debe enviarse como JSON");
  });
});
