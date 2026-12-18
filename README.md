# Stockia POS — Frontend

Frontend multi-tenant para un sistema de Punto de Venta, stock, caja, cuenta
corriente, facturación electrónica y administración de plataforma.

Está construido con **Next.js 16 (App Router)**, **React 19**, **TypeScript
estricto** y **Tailwind CSS v4**. La persistencia, la lógica de negocio, la
facturación fiscal y el aislamiento por tenant viven en una API separada:

> **Este proyecto necesita POS-API para funcionar.**
> No tiene cliente de base de datos, ORM ni migraciones locales.
> Repositorio: <https://github.com/scorpion712/POS-API>

Sin una instancia de POS-API accesible y un `POS_API_INTERNAL_KEY` válido, el
login y las Server Actions no pueden autenticarse contra la API.

---

## Arquitectura

```mermaid
flowchart LR
    B[Browser / React] -->|HTTP| N[Next.js App Router]
    N -->|Server Components| N
    N -->|Server Actions| A[src/actions]
    A -->|apiFetch| C[src/lib/api/client.ts]
    C -->|X-Internal-Key + JWT| API[POS-API / FastAPI]
    API --> DB[(PostgreSQL)]
    API -->|emisión fiscal| ARCA[ARCA / AFIP]
    API -.->|eventos opcionales| P[Pusher]
    P -.-> B
```

### Responsabilidades

| Capa | Responsabilidad |
|---|---|
| `src/app/` | Páginas y layouts con App Router. Server Components por defecto. |
| `src/components/` | Componentes de UI y componentes por dominio. |
| `src/actions/` | Server Actions finas: validan, llaman a la API, mapean DTOs y revalidan. |
| `src/lib/api/client.ts` | Cliente HTTP central (`apiFetch`), manejo de errores y token bridge. |
| `src/lib/auth.ts` / `src/auth.ts` | NextAuth.js v5 (sesión JWT) integrado con `/auth/login` y `/auth/bridge` de POS-API. |
| `src/schemas/` | Schemas Zod y tipos de input que no deben vivir dentro de archivos `"use server"`. |
| `src/types/` | Tipos de dominio compartidos por el frontend. |
| `src/context/` / `src/stores/` | Estado de cliente: carrito, filtros, sesión de caja, preferencias. |
| `docs/` | Contratos de migración, tickets, PRDs y documentación de arquitectura. |

### Flujo de autenticación y datos

1. El usuario inicia sesión mediante NextAuth.
2. Las credenciales se validan contra `POST /auth/login` de POS-API.
3. La sesión del frontend queda firmada en un JWT de NextAuth.
4. Cada Server Action usa `apiFetch`, que solicita un token de servicio a
   `POST /auth/bridge` usando `POS_API_INTERNAL_KEY` y el email de la sesión.
5. `apiFetch` envía `Authorization: Bearer <token>` a POS-API y reintenta una
   vez si recibe `401`.
6. El tenant y los permisos se resuelven en la API a partir del token. El
   frontend no debe usar un `businessId` del cliente para ampliar alcance.

### Módulos principales

- **POS y caja:** ventas, presupuestos, remitos, facturación, medios de pago,
  sesiones de caja y movimientos.
- **Stock:** productos, categorías, marcas, proveedores, precios, carga masiva y
  códigos de barra.
- **Clientes y cuenta corriente:** pedidos, pagos, saldos y libros de cuenta.
- **Catálogo público:** `/[business]/catalogo` y pedidos públicos.
- **Reportes:** ventas, caja, stock, rankings y resúmenes.
- **Superadmin:** gestión de negocios, planes, features, uso de la plataforma y
  salud fiscal ARCA.

### Reglas importantes del repositorio

- Las Server Actions son adaptadores: no contienen SQL, ORM ni lógica fiscal.
- Los archivos con `"use server"` **solo deben exportar funciones `async`**.
  Los schemas Zod, constantes y tipos de valor van en `src/schemas/` o
  `src/types/`; de lo contrario Next falla en runtime con
  `A "use server" file can only export async functions`.
- Los cambios de planes/features se resuelven en POS-API; el frontend consume
  `entitlements`, uso diario y endpoints administrativos.
- La emisión fiscal, numeración, CAE, QR y reconciliación son propiedad de
  POS-API. El panel de Salud fiscal solo muestra estado operativo y permite
  reintentar reconcilaciones.

---

## Requisitos

- **Node.js 22+** y npm.
- **POS-API** corriendo y accesible desde el servidor de Next.js. Ver
  <https://github.com/scorpion712/POS-API>.
- La base PostgreSQL y las migraciones se ejecutan en POS-API, no en este repo.
  Para esta rama, la API debe tener aplicada al menos la migración
  `0021_fiscal_attempts` (necesaria para el panel `/superadmin/fiscal`).
- Un `POS_API_INTERNAL_KEY` compartido entre POS-API y este frontend.
- Pusher si se quiere tiempo real; OAuth si se habilitan proveedores sociales.

---

## Cómo correrlo localmente

### 1. Levantar POS-API primero

Seguí las instrucciones del repositorio de la API. El resultado esperado es:

```text
API:        http://localhost:8000
Swagger:    http://localhost:8000/docs
API base:   http://localhost:8000/api/v1
```

Asegurate de aplicar migraciones y cargar los datos de seed necesarios para
tener al menos un negocio y un usuario Superadmin.

### 2. Instalar el frontend

```bash
npm install
cp .env.example .env
```

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Completá como mínimo:

| Variable | Obligatoria | Descripción |
|---|---|---|
| `POS_API_URL` | Sí | URL base de POS-API, incluyendo `/api/v1`. Ej.: `http://localhost:8000/api/v1`. |
| `POS_API_INTERNAL_KEY` | Sí | Clave server-to-server del puente de autenticación. Debe coincidir con la configurada en POS-API. |
| `AUTH_SECRET` | Sí | Secreto de NextAuth. Generarlo con `npx auth secret`. |
| `AUTH_URL` | Recomendada | URL pública del frontend, normalmente `http://localhost:3000`. |
| `PUSHER_APP_ID`, `PUSHER_SECRET` | Si usás tiempo real | Credenciales del servidor de Pusher. |
| `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER` | Si usás tiempo real | Credenciales públicas de Pusher. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Opcional | Login con GitHub. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opcional | Login con Google. |

### 3. Iniciar Next.js

```bash
npm run dev
```

Abrí <http://localhost:3000>.

### Alternativa con Docker

El repo incluye un `Dockerfile` y `docker-compose.yml` que empaquetan solo el
frontend. La API se ejecuta aparte. Si usás Docker Desktop, `POS_API_URL` debe
apuntar al host desde el contenedor:

```env
POS_API_URL=http://host.docker.internal:8000/api/v1
```

```bash
docker compose up --build
```

Más detalle en [`DOCKER-README.md`](./DOCKER-README.md).

---

## Scripts útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con Turbopack. |
| `npm run build` | Build de producción. |
| `npm run start` | Sirve el build de producción. |
| `npm run lint` | ESLint sobre `src/`. |
| `npm test` | Suite de Vitest y Testing Library. |
| `npm run test:e2e` | Suite de Playwright. |
| `npx tsc --noEmit` | Chequeo de tipos TypeScript. |

Verificación recomendada antes de commitear:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

---

## Endpoints de POS-API que consume el frontend

- Autenticación: `/auth/login`, `/auth/bridge`, `/auth/me`
- Negocio y plan: `/businesses/me`, `/businesses/me/settings`,
  `/businesses/me/entitlements`, `/businesses/me/daily-usage`
- Catálogo y stock: `/products`, `/categories`, `/brands`, `/subcategories`,
  `/suppliers`
- Clientes y cuenta corriente: `/clients`, `/unpaid-orders`, `/quotations`
- Ventas, caja y fiscal: `/sales`, `/fiscal`, `/payment-vouchers`
- Administración: `/users`, `/admin/*`
- Catálogo público: `/public/*`

Los contratos HTTP y las convenciones de error, idempotencia y autenticación
están documentados en POS-API (`docs/api-contract.md`).

---

## Problemas comunes

- **`Falta POS_API_INTERNAL_KEY en el servidor`**: configurar la variable en
  `.env` o `.env.local` y reiniciar Next. Debe ser la misma clave que usa
  POS-API.
- **La app no conecta con la API**: verificar que `POS_API_URL` incluya
  `/api/v1` y que la API esté escuchando en el puerto correcto.
- **Error 500 en `/superadmin/fiscal`**: normalmente indica que faltan
  migraciones en la API, en especial `0021_fiscal_attempts`.
- **`A "use server" file can only export async functions`**: mover schemas,
  constantes o valores fuera del archivo `"use server"` (por ejemplo a
  `src/schemas/`).
- **Un usuario no ve funciones de su plan**: revisar `entitlements` y el plan
  asignado en POS-API; el frontend no decide features por su cuenta.

---

## Estado de la rama

- **Desarrollo:** `development` en el fork `scorpion712/POS-Template`.
- **Integración con upstream:** `upstream/development` (`jerojimenez17/POS-Template`).
- **PR abierto de referencia:** <https://github.com/jerojimenez17/POS-Template/pull/136>
- **Backend compatible:** rama `development` de
  <https://github.com/scorpion712/POS-API>.

---

## Contacto

Email: jerojimenez98@gmail.com
Portfolio: <https://portfolio-jeronimo-jimenez.vercel.app/>
