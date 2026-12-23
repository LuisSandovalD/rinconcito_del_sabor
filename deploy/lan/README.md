# Rinconcito: PWA y servidor de red local

La instalación LAN usa el mismo Next.js y los mismos servicios de negocio de la
web, pero trabaja con PostgreSQL local. Los celulares, tabletas y computadoras
se conectan por HTTPS a ese servidor; no necesitan Internet para registrar
pedidos, cocina, ventas en efectivo, caja, inventario y consultar los datos
locales. La nube sigue siendo la copia central y recibe los cambios cuando
regresa Internet. No necesitas Electron ni una aplicación nativa por plataforma.

## Preparación (una vez, con Internet)

- Equipo dedicado Windows/Linux/macOS, Node.js 22.18+, Docker Compose y Caddy.
- Router con reserva DHCP para ese equipo, o DNS local que resuelva incluso
  cuando se corta Internet. Permitir TCP 443 solo desde la red privada; no
  abrir puertos en el router. El puerto PostgreSQL queda en loopback.
- Hacer copia de seguridad de Neon y preparar una **rama de prueba separada**.
  Probar primero con esa rama; no empezar con datos productivos.
- Misma versión de código y esquema Prisma en ambos servidores. No ejecutar
  el seed en la base local si se va a importar la nube.

Desde la raíz crea un archivo privado `.env.lan` para Compose:

```dotenv
POSTGRES_PASSWORD=CONTRASENA_LOCAL_ALEATORIA_LARGA
```

```sh
docker compose --env-file .env.lan -f deploy/lan/compose.yaml up -d
```

En una copia dedicada del proyecto crea `.env` privado (ejemplo, cambia los valores):

```dotenv
LAN_MODE=1
DATABASE_URL=postgresql://rinconcito:CONTRASENA_LOCAL_ALEATORIA_LARGA@127.0.0.1:5433/rinconcito
DIRECT_URL=postgresql://rinconcito:CONTRASENA_LOCAL_ALEATORIA_LARGA@127.0.0.1:5433/rinconcito
SYNC_CLOUD_DATABASE_URL=postgresql://USUARIO:CLAVE@HOST-NEON/BASE?sslmode=verify-full
APP_URL=https://192.168.1.50
NEXT_PUBLIC_APP_URL=https://192.168.1.50
LAN_HOST=192.168.1.50
SESSION_SECRET=REEMPLAZAR_POR_UN_SECRETO_DE_32_CARACTERES_O_MAS
AUTH_SECRET=REEMPLAZAR_POR_OTRO_SECRETO_LARGO
```

La URL de sincronización debe ser directa (no pooler) con permiso sobre las
tablas replicadas; usar un usuario dedicado con permisos mínimos. Los hashes
de contraseñas y datos personales se replican para dar acceso local; restringir
el equipo y sus backups, habilitar cifrado de disco y proteger credenciales.
No compartir estas variables con los clientes ni definirlas en Vercel.

```sh
npm ci
npm run prisma:migrate:deploy
npm run sync:lan -- --once
npm run build
npm run lan:serve
```

El primer comando de sincronización importa todos los datos de la nube
**solo si la base LAN de negocio está vacía**. Si no está vacía se detiene,
no borra ni sobrescribe datos. No es necesario resetear Neon.
Las próximas sincronizaciones usan la línea base persistida en el servidor.
El proceso sigue trabajando cada 30 segundos y responde a las solicitudes
manuales desde Configuración. Para iniciar el servidor sin WAN después de haber
terminado la importación, usa solamente `npm run lan:serve` y Caddy; no reconstruyas
ni instales dependencias durante un corte.

## HTTPS e instalación en todos los dispositivos

En una segunda terminal del servidor, establecer LAN_HOST (PowerShell:
`$env:LAN_HOST="192.168.1.50"`; Bash: `export LAN_HOST=192.168.1.50`)
y ejecutar:

```sh
caddy run --config deploy/lan/Caddyfile --adapter caddyfile
```

Caddy crea una CA local. Instalar **solo el certificado público raíz** de esa CA
en el almacén de confianza de cada dispositivo administrado; nunca distribuir su
clave privada. En iOS/iPadOS activar confianza plena para el certificado raíz
en Ajustes. Alternativamente utilizar un certificado válido para un dominio
propio con DNS local. No continuar si el navegador muestra error de certificado.

Abre la dirección HTTPS LAN desde cada dispositivo, inicia sesión con tu rol:
- Android: Chrome > Instalar aplicación / Añadir a pantalla de inicio.
- iPhone/iPad: Safari > Compartir > Añadir a pantalla de inicio.
- Windows/macOS: Chrome o Edge > Instalar aplicación; Safari compatible puede
  agregar al Dock.
- También funciona desde el navegador sin instalar.

En el restaurante usa la **URL LAN** incluso cuando haya Internet. La URL de
Vercel es distinta y no cambia automáticamente de origen al detectar un corte.
Los QR que deben operar en LAN deben generarse con esa URL; los QR públicos
de la nube mantienen su propia dirección. Para el público remoto sigue
existiendo la web de Vercel.

## Sincronización y conflictos

El worker utiliza conexiones PostgreSQL directas, no credenciales en el
navegador. Compara cada fila por clave primaria y huella contra la última
línea base común. Lee las tablas de ambos servidores, pero escribe solo las
filas cambiadas (altas, modificaciones y bajas), con transacciones y FK.
No replica sesiones, tokens de recuperación ni límites de login; cada
instalación conserva su seguridad de sesión. Los contadores de bloqueo/login
son locales; contraseñas, roles y estado de cuenta se replican.

Los cambios distintos en la misma fila no se resuelven con «último gana».
La sincronización se detiene, guarda las tablas afectadas y conserva los
dos estados. Cambios idénticos o independientes se combinan automáticamente.
Se verifican las filas resultantes y las sesiones activas para detectar
conflictos empresariales. Si existe conflicto, detener escrituras operativas
en ambos nodos, revisar datos con el administrador y reconciliar por los
flujos de negocio (o un procedimiento de soporte respaldado); luego reintentar.
No borrar la línea base, no forzar un reemplazo completo y no alterar números
de ventas para «arreglar» un conflicto. Las operaciones financieras deben
hacerse en una sola caja LAN, no en paralelo desde la nube. Los números de
pedido nuevos de LAN utilizan desde 1000000000 para no colisionar con la
secuencia de la nube; solo un servidor LAN por restaurante.

El sistema no promete una transacción distribuida global entre dos bases; la
nube confirma primero, la línea base LAN se confirma después. Una interrupción
entre commits conserva la línea base anterior y el reintento reconoce filas
idénticas sin duplicarlas. Se necesitan copias de seguridad de ambos nodos.
El algoritmo lee instantáneas completas; está diseñado para una instalación
pequeña, no para bases muy grandes.

Si un dispositivo pierde también Wi-Fi/LAN, el Service Worker muestra una
pantalla offline segura (no cachea páginas privadas ni APIs). Desde una
pantalla de mesas ya abierta, los pedidos se guardan en IndexedDB con su UUID
y versión de mesa y se reintentan con el usuario original. No se muestran como
enviados hasta recibir confirmación. No se procesan pagos ni cambios de caja
sin alcanzar un servidor seguro. Si cambió la versión de mesa, revisar el
pedido pendiente; no se reenviará ciegamente a otra ocupación. Las imágenes
remotas, envío de correo, delivery con mapas, procesamiento electrónico y
otros servicios de terceros requieren WAN.

## Prueba de aceptación en el restaurante

1. Usar dos bases de prueba. Confirmar importación inicial, usuarios y roles.
2. Instalar PWA desde HTTPS LAN en los dispositivos reales.
3. Cortar WAN del router (mantener Wi-Fi y energía). Registrar pedidos, verlos
   en cocina, entregar, cobrar en efectivo y consultar caja e inventario.
4. Restaurar WAN y pulsar Sincronizar ahora; confirmar ambos sentidos,
   importes, cantidades y ausencia de duplicados en la web.
5. Cortar WAN durante sincronización, reiniciar worker, comprobar reintento.
6. Crear cambios distintos en la misma fila para comprobar bloqueo y aviso.
7. Cortar también Wi-Fi de un dispositivo con mesas abiertas: guardar un
   pedido local, reconectar y confirmar una sola vez. Probar la versión
   de mesa conflictiva y que no se muestre como enviado; revisa los productos y confirma manualmente la mesa actual desde la cola.
8. Verificar cierre de sesión, navegación, actualización PWA, backups,
   restauración y comportamiento de los servicios externos.

Configura el arranque automático de PostgreSQL, Next/worker y Caddy en el
sistema operativo del equipo dedicado. No exponer servicios a Internet.
