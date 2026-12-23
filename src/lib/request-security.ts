import { AuthenticationError, ValidationError } from "./errors";

export function assertSameOrigin(request: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new AuthenticationError("La solicitud no es válida.");
  const origin = request.headers.get("origin");
  // The reverse proxy terminates HTTPS; the framework may see its loopback
  // HTTP origin. Trust only the configured public LAN origin, never arbitrary
  // forwarded headers supplied by a browser.
  const trustedOrigin = process.env.LAN_MODE === "1" && process.env.APP_URL
    ? new URL(process.env.APP_URL).origin : new URL(request.url).origin;
  if (origin && origin !== trustedOrigin) throw new AuthenticationError("La solicitud no es válida.");
  if (!origin && request.headers.get("x-requested-with") !== "XMLHttpRequest") throw new AuthenticationError("La solicitud no es válida.");
}

export function assertJsonContentType(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new ValidationError("El contenido debe enviarse como JSON.");
}
