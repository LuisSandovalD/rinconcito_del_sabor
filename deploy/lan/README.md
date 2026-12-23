# Servidor LAN (preparación)

Esta configuración permite ejecutar Next.js contra PostgreSQL local, sin depender
de Neon para las consultas de la aplicación. No implementa replicación con Neon.

## Requisitos
- Equipo dedicado con Node.js 22.18+ y Docker Compose.
- Router con reserva DHCP para el servidor.
- Proxy HTTPS local con certificado confiable para cada dispositivo.
- Instalar dependencias y construir antes de perder Internet.

## PostgreSQL
Desde la raíz, crear un archivo privado `.env.lan` con POSTGRES_PASSWORD
(contraseña aleatoria larga, caracteres alfanuméricos) y ejecutar:

```sh
docker compose --env-file .env.lan -f deploy/lan/compose.yaml up -d
```

En una copia dedicada del proyecto, configurar `.env` (no versionar):
DATABASE_URL y DIRECT_URL deben apuntar a
postgresql://rinconcito:CONTRASEÑA@127.0.0.1:5433/rinconcito
y APP_URL/NEXT_PUBLIC_APP_URL al origen HTTPS local.
Generar SESSION_SECRET y AUTH_SECRET exclusivos del servidor.
No copiar credenciales Neon ni ejecutar migraciones contra producción.

```sh
npm ci
npm run prisma:migrate:deploy
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

Configurar el proxy HTTPS para reenviar al puerto 3000 local.
Permitir únicamente HTTPS desde la subred privada en el firewall.
No publicar puertos mediante el router. PostgreSQL permanece en loopback.
HTTP sobre una IP LAN no es un contexto seguro para Service Workers.

## Pendientes antes de producción
- Aprovisionamiento seguro de usuarios y datos iniciales.
- Replicación transaccional con Neon, permisos y resolución de conflictos.
- Verificar dependencias externas (correo, imágenes y autenticación).
- Configurar arranque automático, copias de seguridad y restauración.
- Probar pedidos, cocina y caja con WAN desconectada y varios dispositivos.
- Validar certificados en Android, iOS y escritorio.
