# Zona VIP Gym — Panel de gestión para gimnasio

Panel web para que la administración de un gimnasio registre socios, pagos y clases, y vea sus ingresos por día, semana, quincena, mes y año. Se instala en el celular como una app (PWA).

**Stack:** Node.js · Express · PostgreSQL (Supabase) · JWT · bcrypt · HTML/CSS/JS sin framework · Railway

[Despliegue](docs/DEPLOY.md) · [Revisión de seguridad](#revisión-de-seguridad-16122026)

## Qué hace (implementado)

- **Acceso seguro para la administración:** login con JWT (24 h), contraseñas con bcrypt, cambio de contraseña y límite de intentos contra fuerza bruta.
- **Socios y membresías:** registro de pagos (efectivo, Yape, etc.), renovación que extiende el vencimiento desde la fecha correcta, estado activa/vencida automático.
- **Ingresos extra:** ventas fuera de membresías (productos, clases sueltas) por categoría.
- **Finanzas:** totales de hoy, semana, quincena, mes y año, desglose por método de pago y socios activos/vencidos.
- **Clases:** cartelera con instructor, fecha, hora, capacidad y precio.
- **App instalable (PWA):** manifest y service worker para usarla desde el celular.

## Qué no hace (todavía)

- No hay cuenta para socios: el sistema es de uso interno, solo para administración.
- No hay reservas en línea ni pasarela de pagos.

## Capturas

Tomadas en local con datos de demostración inventados, no con información real del gimnasio.

| Panel | Socios |
|---|---|
| ![Panel principal](docs/capturas/panel.jpg) | ![Socios y membresías](docs/capturas/socios.jpg) |

| Finanzas | Acceso |
|---|---|
| ![Finanzas](docs/capturas/finanzas.jpg) | ![Inicio de sesión](docs/capturas/login.jpg) |

**En el celular:**

![Vista móvil: panel, socios y finanzas](docs/capturas/movil.jpg)

## Arquitectura

```mermaid
flowchart LR
    A[Navegador o app instalada<br/>public/] -->|HTTPS + JSON<br/>token JWT| S
    subgraph Railway
        S[Express<br/>server.js] --> M[middleware/auth.js<br/>verifica token y rol admin]
        S --> R[middleware/rateLimit.js<br/>límite de intentos en login]
        M --> RT[routes/<br/>auth · memberships · extras · classes]
    end
    RT -->|consultas parametrizadas| DB[(PostgreSQL<br/>Supabase)]
```

## Características técnicas

- Un solo servidor Express sirve la API REST y el frontend (HTML, CSS y JavaScript sin framework).
- PostgreSQL en Supabase con consultas parametrizadas.
- Autenticación con JWT y contraseñas cifradas con bcrypt.
- Fechas de reportes y vencimientos en la zona horaria del gimnasio (`utils/fecha.js`), aunque el servidor corra en UTC.
- La app no arranca si faltan secretos (`config.js`), para no desplegarse nunca con claves por defecto.

## Revisión de seguridad (16/12/2026)

Antes de publicar el repositorio se hizo una revisión de seguridad y se corrigió: el servidor exponía su propio código fuente, había secretos JWT y una contraseña de admin por defecto, el login revelaba qué correos existen y no limitaba los intentos, y los reportes usaban la fecha UTC (después de las 7 p. m. en Lima, los pagos del día no aparecían en "hoy"). Todo se verificó contra un PostgreSQL local.

## Ejecutar en local

```bash
git clone https://github.com/scordovaalfaro-coder/zona-vip-gym-panel.git
cd zona-vip-gym-panel
npm install
cp .env.example .env   # completa DATABASE_URL, JWT_SECRET y ADMIN_PASSWORD
npm start              # http://localhost:3000
```

Para un PostgreSQL local sin SSL añade `DATABASE_SSL=false` en `.env`.

## Estructura

```
zona-vip-gym-panel/
├── server.js          # arranque de Express, rutas y archivos estáticos
├── config.js          # variables de entorno validadas al iniciar
├── db.js              # conexión, creación de tablas y admin inicial
├── middleware/        # autenticación JWT y límite de intentos
├── routes/            # auth, memberships, extras, classes
├── utils/fecha.js     # fechas en la zona horaria del gimnasio
├── public/            # frontend (único directorio accesible desde el navegador)
└── docs/DEPLOY.md     # guía de despliegue en Supabase + Railway
```

## Autor

Desarrollado por Bryan Córdova, con asistentes de IA como herramienta de desarrollo.


Bryan Córdova — Estudiante de Ingeniería de Software (UPC) · [GitHub](https://github.com/scordovaalfaro-coder)
