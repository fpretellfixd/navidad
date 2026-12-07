# Navidad Intexa 2026 · Cada persona, una luz

Experiencia con un árbol tridimensional de 100 focos, un directorio interactivo y un saludo navideño personalizado.

## Presentación estática para Vercel

Desde `/var/www/avisogratis/navidad-intexa-luces`, usa Node 20.19+ o 22.12+ y ejecuta:

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Abre [http://127.0.0.1:4173/](http://127.0.0.1:4173/) y sigue **Encontrar mi luz → A → A → Altoluz, Alma → Encender mi luz**. El contador pasa de 36 a 37. La presentación trae 100 personajes inventados, conserva el recorrido del colaborador y guarda las participaciones en memoria por pestaña. Al recargar se restaura el estado inicial. La compilación de presentación incluye únicamente el recorrido local y excluye los controles de desarrollo y las pantallas de autenticación.

`vercel.json` configura Vite, `npm ci`, `npm run build` y la salida estática `dist/`. La ruta raíz sirve la experiencia. Las rutas bajo `/presentacion` apuntan al mismo HTML, con los recursos estáticos en rutas absolutas. `.vercelignore` permite subir solo el código fuente y los archivos de compilación requeridos, los tres módulos compartidos de frontend y la imagen Open Graph. El backend, los archivos de entorno, el directorio de prueba local y las capturas quedan fuera de la subida por CLI.

La presentación puede compilarse sin variables. En Vercel, puedes definir **`VITE_PUBLIC_URL`** con la URL HTTPS pública de la campaña. Si la omites, Vite usa el dominio que expone Vercel durante la compilación. **`VITE_OG_IMAGE_URL`** permite indicar otra imagen pública y, si se omite, apunta a `navidad-intexa-og.png` en el mismo sitio. `VITE_GRAPHICS_PROFILE=low` y `VITE_TREE_ROTATION_SECONDS=30` son los valores predeterminados. Mantén las variables de NestJS y PostgreSQL en el entorno local del backend.

Cuando se autorice el despliegue, ejecuta desde la carpeta del proyecto navideño:

```bash
npx vercel deploy --prod
```

Selecciona un proyecto de Vercel dedicado a la experiencia navideña. El comando publica la presentación en el dominio de producción de ese proyecto. Para revisar una primera compilación antes de asignarle los dominios, puedes usar `npx vercel deploy --prod --skip-domain`.

## Modo de demostración local

Usa Node 20.19+ o 22.12+. Si tienes nvm, ejecuta `nvm use` en esta carpeta para seleccionar la versión del proyecto.

```bash
npm ci
npm run dev
```

Abre la dirección que muestra Vite. Con `VITE_EXPERIENCE_MODE=demo` (valor predeterminado bajo Vite dev), las participaciones viven en memoria y el panel de simulación está disponible. El recorrido de prueba local es **Encontrar mi luz → P → F → Pretell, Félix**.

## Modo conectado a PostgreSQL

Desde `navidad-intexa-luces`, copia las plantillas de entorno y coloca una contraseña local en `backend/.env`.

```bash
cp backend/.env.example backend/.env
cp .env.example .env.local
```

En `.env.local`, define `VITE_EXPERIENCE_MODE=api` y conserva `VITE_API_URL=http://127.0.0.1:3001/api` si usas el puerto predeterminado.

```bash
docker compose --env-file backend/.env up -d --wait postgres
npm --prefix backend ci
npm --prefix backend run build
npm --prefix backend run migration:run
npm --prefix backend run seed
npm --prefix backend run dev
```

En una segunda terminal, desde la raíz del proyecto:

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Abre `http://127.0.0.1:5173` y elige **Pretell, Félix** en la pantalla de identificación ficticia. Conserva el mismo host en el navegador y en la URL de la API para que el navegador envíe la cookie. Para detener PostgreSQL conservando los datos, ejecuta `docker compose --env-file backend/.env stop postgres`. El seed es manual e idempotente. La primera ejecución crea 100 colaboradores y enciende 36 luces distribuidas por el árbol. Félix conserva el foco 66 apagado hasta que participa. Volver a ejecutar el seed conserva las participaciones registradas.

La compilación del frontend conectado se genera con `npm run build:api`. Usa `/api` por defecto y requiere una sesión válida.

## Arquitectura y modelo de datos

- `shared/` contiene los contratos REST, el directorio ficticio y la lógica compartida de iniciales y luces iniciales.
- El frontend usa dos implementaciones de `DirectoryRepository`. En modo API obtiene coincidencias por paso y consulta el estado colectivo cada cinco segundos. El panel de simulación solo está disponible en el modo de demostración de Vite dev.
- El frontend inicia el encendido individual después de recibir confirmación del servidor. Las actualizaciones colectivas esperan a que termine la animación individual y aplican una transición a los focos nuevos. La celebración se ejecuta una vez por carga de página en el modo conectado.
- NestJS valida solicitudes mediante DTO. TypeORM usa migraciones explícitas y PostgreSQL aplica las restricciones. Cada activación se escribe en una transacción con `ON CONFLICT (employee_id) DO NOTHING` y se vuelve a leer el registro ganador.

```mermaid
erDiagram
    EMPLOYEE ||--o| PARTICIPATION : registra
    EMPLOYEE {
        uuid id PK
        varchar first_name
        varchar last_name
        varchar bulb_id UK
        boolean active
        timestamptz created_at
    }
    PARTICIPATION {
        uuid id PK
        uuid employee_id FK,UK
        timestamptz activated_at
    }
```

## Seguridad e identificación

La API de la etapa 4 permitía consultar nombres y focos sin iniciar sesión, leer la participación por UUID y activar un foco con un UUID elegido por el cliente. El selector ficticio y la demostración local también podían aparecer fuera del entorno previsto.

El adaptador simulado valida exclusivamente registros activos que coinciden con los datos del seed. Solo se registra en NestJS con `NODE_ENV=development` o `test` y `ENABLE_MOCK_AUTH=true`. La API escucha únicamente en loopback y valida el encabezado `Host` al habilitar el simulador. Habilitarlo en producción impide el arranque. Es un selector para pruebas locales y cualquiera con acceso a ese entorno puede elegir una de las identidades ficticias.

`Sessions` emite un token opaco de 256 bits y guarda su hash, UUID interno y vencimiento en memoria. El navegador recibe una cookie `HttpOnly`, `SameSite=Strict`, limitada a `/api`, con `Secure` en producción. El guard de NestJS resuelve la cuenta activa en PostgreSQL en cada llamada protegida. El cierre de sesión revoca el token y un nuevo inicio rota el token anterior. Un reinicio invalida todas las sesiones.

La pantalla de identificación reutiliza una sesión válida. Luego el directorio conectado muestra únicamente la entrada propia, en el recorrido de tres pasos. Ante un 401 durante el recorrido, vuelve a solicitar identificación. El UUID y el foco de la activación se derivan en el servidor. La transacción y las restricciones existentes conservan la idempotencia incluso con solicitudes concurrentes.

Helmet configura las cabeceras de la API. Las respuestas usan `Cache-Control: no-store`. CORS admite únicamente orígenes loopback configurados y las solicitudes con un origen externo se rechazan antes de ejecutar sus rutas. La validación global rechaza campos no previstos en DTOs. Los errores internos se devuelven de forma genérica sin registrar parámetros de consultas, credenciales ni tokens.

La API comparte límites por IP y categoría en ventanas de un minuto. El directorio admite 30 solicitudes, la simulación y las activaciones 20 cada una y las demás rutas 180. El límite del directorio es compartido por las tres búsquedas y el servidor nunca entrega las entradas de terceros. El estado público contiene IDs de focos y métricas agregadas. Una asignación de focos publicada por otro medio permitiría correlacionar esos IDs.

## Endpoints REST

| Método y ruta | Acceso | Respuesta |
| --- | --- | --- |
| `GET /api/health` | Público | Estado de PostgreSQL. Devuelve 503 si falla. |
| `GET /api/tree/status` | Público | `total`, `litCount`, `litBulbIds`, `percentage` y `celebration`. |
| `GET /api/auth/dev/identities` | Simulación local | Nombres e identificadores de las identidades ficticias habilitadas. |
| `POST /api/auth/dev/session` | Simulación local | Acepta `{ "employeeId": "<uuid>" }` del seed, emite la cookie y devuelve la identidad. |
| `GET /api/auth/session`, `DELETE /api/auth/session` | Sesión válida | Lee el perfil propio o revoca la sesión y devuelve 204. |
| `GET /api/directory/surname-initials` | Sesión válida | Inicial del apellido propio. |
| `GET /api/directory/name-initials?surnameInitial=P` | Sesión válida | Inicial del nombre propio si coincide el apellido. |
| `GET /api/directory/employees?surnameInitial=P&nameInitial=F` | Sesión válida | Entrada propia si coinciden ambas iniciales. |
| `GET /api/participation` | Sesión válida | Foco, estado y fecha de la participación propia. |
| `POST /api/participations` | Sesión válida | Acepta `{}` o cuerpo ausente, sin parámetros. Devuelve `created`, `participation` y `tree`. Si ya participó devuelve `created: false` y conserva la fecha original. |

## Variables de entorno y alcance

| Variable | Uso |
| --- | --- |
| `NODE_ENV=development`, `ENABLE_DEMO_API=true` | Habilitan los comandos de mantenimiento de desarrollo. |
| `ENABLE_MOCK_AUTH` | Por defecto está desactivado. Solo puede ser `true` con `NODE_ENV=development` o `test`. |
| `SESSION_TTL_SECONDS`, `SESSION_COOKIE_NAME` | Duración absoluta de 1 a 86400 segundos y nombre de cookie. Predeterminados `1800` e `intexa_session`. |
| `API_HOST` | Interfaz loopback. Predeterminada `127.0.0.1`, admite `::1`. |
| `API_PORT` | Puerto local del backend. Predeterminado `3001`. |
| `CORS_ORIGINS` | Lista de orígenes loopback permitidos, separados por comas. |
| `POSTGRES_HOST`, `POSTGRES_PORT` | Dirección y puerto PostgreSQL. Predeterminados `127.0.0.1:55432`. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Conexión de desarrollo. Configúralos en `backend/.env`. |
| `VITE_EXPERIENCE_MODE`, `VITE_API_URL` | Selección de modo en desarrollo y URL del frontend conectado. `npm run build:api` usa `/api` por defecto. La presentación se selecciona en el comando de compilación. |
| `VITE_PUBLIC_URL`, `VITE_OG_IMAGE_URL` | URL pública aprobada de la campaña y URL absoluta del PNG Open Graph. Vite las aplica a canonical, Open Graph y Twitter Card durante la compilación. |
| `VITE_GRAPHICS_PROFILE` | `low` (recomendado), `auto` o `full`. El perfil bajo evita posprocesado, limita DPR y solicita GPU de bajo consumo. Validar `full` sólo en el equipo de exhibición. |
| `VITE_TREE_ROTATION_SECONDS` | Duración de una vuelta del árbol 3D, en segundos positivos. El valor predeterminado es `30`. |
| `CHROMIUM_PATH` | Ruta opcional de Chromium o Chrome para la prueba integral. |

Guarda la contraseña en `backend/.env`, excluido del control de versiones. Las variables `VITE_*` se incorporan al código del navegador y solo deben contener configuración pública. La escena conserva 100 posiciones físicas incluso si en PostgreSQL se desactiva un registro.

El perfil móvil reduce los efectos de posprocesado. Si WebGL 2 no está disponible, la vista SVG comparte el mismo directorio y estado.

## Experiencia premium y materiales de campaña

El saludo final incluye el texto institucional completo, los seis deseos opcionales para 2027 y una tarjeta personalizada generada íntegramente en el navegador. El PNG mide 1080 × 1080 y sólo contiene el nombre, el mensaje y el deseo elegido. `Compartir mi tarjeta` usa Web Share con archivos cuando está disponible y descarga el archivo como alternativa.

El sonido empieza desactivado. Tras una acción explícita, Web Audio reproduce un motivo instrumental y efectos de encendido y celebración sintetizados en tiempo real. El motivo es original y no se incorporaron archivos de audio ni material de procedencia desconocida.

La campaña incluye `public/navidad-intexa-og.png` (1200 × 630), su fuente SVG, metadatos sociales, una plantilla HTML de correo y un texto de WhatsApp. Antes de publicar, reemplaza las URLs locales mediante las variables `VITE_PUBLIC_URL` y `VITE_OG_IMAGE_URL`, sustituye `{{PUBLIC_URL}}` en las plantillas y somete el contenido a aprobación institucional. No se realizó ningún envío ni despliegue.

### Resultado de la etapa 6

- Pasaron las compilaciones de frontend y backend con Node 20.19.4.
- La prueba integral pasó con PostgreSQL 17, Playwright y Chromium en 193 segundos. Verificó el recorrido protegido, rechazos de seguridad, encendido confirmado por backend, saludo, deseo Salud, descarga PNG 1080 × 1080, audio inicialmente apagado, perfil WebGL bajo, fallback SVG móvil, sincronización entre navegadores, celebración colectiva, movimiento reducido y concurrencia.
- Los artefactos de revisión están en `artifacts/`: `experiencia-escritorio.png` (1280 × 1618), `experiencia-movil.png` (390 × 1579) y `tarjeta-felix-pretell.png` (1080 × 1080).
- No se agregaron dependencias. El generador Canvas y la síntesis Web Audio usan APIs del navegador; Open Graph y las plantillas son recursos estáticos.

### Investigación del timeout WebGL

El timeout histórico aparece al combinar renderizado por software (SwiftShader), DPR elevado y posprocesado Bloom en el perfil completo. La escena mantiene carga diferida y renderizado bajo demanda, y ahora ofrece un perfil explícito `low` que desactiva el compositor, fija DPR 1, reduce geometría y partículas y solicita `powerPreference: low-power`. La prueba de CI usa este perfil y reserva `full` para hardware real validado. La suite necesitó elevar su presupuesto global de 190 a 280 segundos por el aislamiento y rendimiento de Chromium Snap; no se ampliaron los timeouts de red de la aplicación.

### Inventario de la etapa 6

- Experiencia y estilos: `src/App.tsx`, `src/styles.css`, `src/components/{Messages,HolidayCard}.tsx`, `src/{greeting,card,holidayAudio}.ts`.
- Escena: `src/tree/{TreeScene,WebGLTree,Bulbs}.tsx`.
- Campaña: `index.html`, `vite.config.ts`, `.env.example`, `public/navidad-intexa-og.{svg,png}`, `communications/{email-invitacion.html,whatsapp-invitacion.txt}`.
- Validación y entregables: `backend/tests/api.test.cjs`, `artifacts/{experiencia-escritorio.png,experiencia-movil.png,tarjeta-felix-pretell.png}` y este `README.md`.

## Identificación real pendiente

- **Microsoft Entra ID.** Permite usar SSO y aplicar políticas corporativas como MFA y baja de cuentas. Requiere registro de la aplicación autorizado por Intexa, tenant y cliente aprobados, HTTPS y URI de retorno exacta. El adaptador haría OIDC Authorization Code con PKCE, `state` y `nonce`, validaría firma, emisor, audiencia, tenant y vencimiento, y vincularía `tid` y `oid` a un colaborador activo. La sesión de Intexa se emitiría después de esa vinculación. La cobertura depende de que las personas tengan cuentas habilitadas y acceso desde sus dispositivos. [Microsoft Learn: OIDC](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc) · [Claims del ID token](https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference)
- **Enlace individual por WhatsApp o correo.** Reduce la fricción y no requiere cuenta corporativa. Da acceso a quien posea el enlace, por lo que un reenvío, la vista previa o los registros pueden exponerlo. Requiere inventario de destinatarios autorizado, generación criptográfica, almacenamiento del hash, vigencia corta, revocación y canje atómico de un solo uso por POST tras una acción explícita. El GET inicial sirve la página sin consumir la invitación. El canje emite una sesión y devuelve al navegador a una URL limpia. El proxy debe excluir los tokens de registros, redirecciones externas y analítica.

Producción opera sin emisión de sesiones hasta integrar alguna de esas opciones. Antes de operar con personas reales quedan pendientes la vinculación al padrón, la revisión de privacidad y retención, TLS en el proxy, políticas de cabeceras para servir el frontend y límites y revocación compartidos si se incorpora más de una instancia. El límite actual usa la IP del socket y deliberadamente ignora cabeceras de proxy. La configuración de CORS y cookies presume un frontend y API en el mismo sitio o loopback en desarrollo.

## Auditoría de dependencias

`npm audit --omit=dev` del backend devolvió tres paquetes con severidad moderada en la cadena instalada `typeorm@0.3.31 → glob@10.5.0 → minimatch@9.0.9`. TypeORM figura por heredar el riesgo de `glob`. El informe incluyó cuatro avisos directos.

| Dependencia | Aviso y efecto | Primera versión publicada con la corrección indicada |
| --- | --- | --- |
| `glob` | La cancelación por señal puede dejar un recorrido de archivos activo y consumir recursos. [CVE-2026-118773](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | `13.0.7` |
| `glob` | Una exclusión absoluta puede omitirse al resolver una ruta base con llaves. [CVE-2026-144291](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | `14.0.6` |
| `minimatch` | La expansión de un patrón puede agotar CPU o memoria. [CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249) | `11.0.1` |
| `minimatch` | El escape de literales puede producir coincidencias incorrectas. [CVE-2026-140006](https://github.com/advisories/GHSA-c859-jr93-m5j4) | `11.0.8` |

TypeORM recibe clases explícitas para entidades y migraciones. Las rutas no expusieron patrones ni operaciones de recorrido de archivos durante la revisión. El riesgo sigue presente en la dependencia, especialmente si se agregan rutas de archivos, patrones o herramientas CLI que los reciban de terceros. TypeORM 0.3.31 declara `glob ^10.5.0`, rango que excluye las correcciones de `glob`. La combinación técnica `glob 14.0.6` y `minimatch 11.0.8` admite Node 20, pero requiere validar una actualización de TypeORM que la declare o un override fuera del rango original. npm propone TypeORM 1.1.4, una actualización mayor que requiere revisar la integración NestJS y repetir las pruebas de migración y concurrencia. No se aplicaron overrides ni actualizaciones forzadas.

## Compilación y pruebas

```bash
npm run build
npm --prefix backend run build
CHROMIUM_PATH=/ruta/a/chromium npm --prefix backend test
```

La prueba inicia su propio proyecto Docker Compose con puertos efímeros y credenciales aleatorias, ejecuta migraciones y seed y elimina solo su volumen de prueba al finalizar. Requiere las dependencias del frontend y del backend y un navegador Chromium accesible. También se puede instalar Chromium con `npx playwright-core install chromium` desde `backend/` y omitir `CHROMIUM_PATH`.

### Resultado de la etapa 5

Pasaron las compilaciones del frontend y del backend con Node 20.19.4 y la prueba de integración con PostgreSQL 17 y Playwright. La prueba verificó el acceso autorizado, el rechazo anónimo, la manipulación de identificadores en cuerpo y URL, la rotación, cierre y expiración de sesiones, las cabeceras, CORS, los límites del directorio y la ausencia de simulación en producción. Doce activaciones concurrentes produjeron una sola inserción y devolvieron la misma fecha.

Playwright verificó el saludo y la animación de encendido WebGL, el paso de 36 a 37 luces por polling en dos navegadores, la recarga, el reinicio del servidor, el error y timeout de red, la celebración colectiva, la vista SVG móvil y el panel local. Se usó el perfil WebGL de bajo consumo con SwiftShader tras un timeout en el perfil completo. La compilación mantiene el aviso de tamaño del paquete 3D. Se comprobó además que el JavaScript de producción excluye el directorio ficticio, el panel y las rutas de simulación.

### Inventario de la etapa 5

- Nuevo `backend/src/mock-auth.ts`.
- Backend modificado en `backend/src/{auth,dto,env,experience.controller,experience.service,main,security}.ts`, `backend/.env.example` y `backend/tests/api.test.cjs`.
- Frontend modificado en `src/App.tsx`, `src/api/client.ts`, `src/components/IdentityGate.tsx`, `src/directory/repository.ts` y `src/useLightExperience.ts`.
- Documentación actualizada en `README.md`.

### Resultado histórico de la etapa 4

Las dos compilaciones y la prueba integral pasaron con PostgreSQL 17 y dos navegadores Chromium. El seed repetido mantuvo 100 colaboradores y 36 participaciones. El foco 66 avanzó de 36 a 37 en ambos navegadores y siguió encendido tras recargar la página y reiniciar NestJS. Doce solicitudes concurrentes al mismo colaborador nuevo produjeron una sola inserción y conservaron la misma fecha de activación. También pasaron los casos de error de conexión, timeout, celebración en 100, modo local y vista SVG móvil con movimiento reducido.

Vite mantiene el aviso de tamaño del paquete 3D. En el backend, `npm audit --omit=dev` detectó tres alertas moderadas en la cadena TypeORM → glob → minimatch y propone una actualización mayor de TypeORM.

### Inventario de la etapa 4

- **Creados en la raíz:** `.env.example`, `compose.yaml`.
- **Backend nuevo:** `backend/.env.example`, `package.json`, `package-lock.json`, `tsconfig.json`, `src/{main,env,dto,experience.controller,experience.service}.ts`, `src/database/{entities,options,maintenance,1765000000000-initial}.ts` y `tests/api.test.cjs`.
- **Compartidos nuevos:** `shared/{contracts,initials,initial-lights}.ts`. El directorio se trasladó de `src/directory/data.ts` a `shared/demo-directory.ts`.
- **Frontend nuevo:** `src/vite-env.d.ts`, `src/api/{client,useTreeFeed}.ts` y `src/directory/{apiRepository,localRepository}.ts`.
- **Modificados:** `.gitignore`, `README.md`, `src/App.tsx`, `src/{useLightExperience,participation}.ts`, `src/styles.css`, `src/components/DirectoryJourney.tsx`, `src/directory/{repository,filters,useDirectoryNavigation}.ts`, `src/tree/{Bulbs.tsx,motion.ts}`.
- **Dependencias nuevas del backend:** NestJS con Express e integración TypeORM, TypeORM, `pg`, `class-transformer`, `class-validator`, `reflect-metadata` y RxJS. Para compilación y pruebas se incorporaron TypeScript, los tipos de Node y `playwright-core`.
