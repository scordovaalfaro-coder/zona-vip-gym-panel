# 🏋️ ZONA VIP GYM — Sistema en la NUBE

Sistema de gestión accesible desde **cualquier celular, tablet o PC** con internet. Se instala como **app móvil** en el celular.

---

## 🚀 GUÍA DE DESPLIEGUE (paso a paso)

Necesitas crear 2 cuentas gratis: **Supabase** (base de datos) y **Railway** (servidor). En total toma ~30 minutos.

### PASO 1: Crear base de datos en Supabase (GRATIS)

1. Ve a **https://supabase.com**
2. Click en **"Start your project"** → entra con Google o GitHub
3. Click en **"New Project"**
   - Name: `zona-vip-gym`
   - Database password: pon una contraseña fuerte y **guárdala bien** (la vas a necesitar)
   - Region: `South America (São Paulo)` (la más cercana a Perú)
   - Plan: **Free**
4. Espera 1-2 minutos a que se cree
5. Cuando esté listo, ve a **Settings (engranaje) → Database → Connection string → URI**
6. **Copia ese string** completo. Se ve así:
   ```
   postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
   ```
7. Reemplaza `[YOUR-PASSWORD]` con la contraseña que pusiste en el paso 3
8. **Guarda esto en un Bloc de notas**, lo vamos a usar en el paso 3

⚠️ **IMPORTANTE:** Usa el "Transaction pooler" (puerto 6543), no el "Session pooler"

---

### PASO 2: Subir el código a GitHub (gratis)

1. Crea cuenta en **https://github.com** si no tienes
2. Click en **"New repository"**
   - Name: `zona-vip-gym`
   - **Private** (importante: privado)
   - **Don't initialize** con README
3. En tu PC, descomprime el ZIP del sistema
4. Abre la carpeta en **Visual Studio Code**
5. Abre terminal (Ctrl + ñ) y ejecuta:
   ```bash
   git init
   git add .
   git commit -m "primera version"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/zona-vip-gym.git
   git push -u origin main
   ```
6. Refresca GitHub: ya están todos tus archivos ahí

---

### PASO 3: Desplegar en Railway (GRATIS, $5 mensuales de crédito)

1. Ve a **https://railway.app**
2. Click **"Start a New Project"** → entra con tu cuenta de GitHub
3. Click **"Deploy from GitHub repo"** → selecciona `zona-vip-gym`
4. Railway detectará automáticamente que es Node.js
5. **CONFIGURA LA RUTA DEL BACKEND:**
   - Click en el proyecto → Settings → Root Directory → escribe: `backend`
6. **AGREGA LAS VARIABLES DE ENTORNO:**
   - Ve a la pestaña **Variables**
   - Agrega estas 4 variables (click "New Variable" cada vez):

   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | La URL de Supabase del Paso 1 (con la contraseña ya puesta) |
   | `JWT_SECRET` | Un string aleatorio de 64 caracteres (genera uno con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `ADMIN_EMAIL` | El correo con el que entrará la administración |
   | `ADMIN_PASSWORD` | Contraseña inicial del admin (obligatoria; mínimo 8 caracteres, cámbiala tras el primer ingreso) |
   | `APP_TZ` | `America/Lima` (zona horaria para reportes y vencimientos) |
   | `NODE_ENV` | `production` |

7. Click en la pestaña **Settings → Networking → "Generate Domain"**
8. Te da una URL pública tipo: `zona-vip-gym-production.up.railway.app`
9. **Esa es la URL del sistema. Cópiala.**

---

### PASO 4: Verificar que funciona

1. Abre la URL en el navegador: `https://zona-vip-gym-production.up.railway.app`
2. Debe salir la pantalla de login
3. Ingresa con:
   - Usuario: el correo que pusiste en `ADMIN_EMAIL`
   - Contraseña: la que pusiste en `ADMIN_PASSWORD`
4. Si entras: **¡FELICIDADES, está desplegado!** 🎉

---

### PASO 5: Instalar como App en el celular

Esto es lo que pidió la dueña — que se vea como app:

#### Para Android (Chrome):
1. Abre la URL en Chrome del celular
2. Toca el menú (3 puntos arriba derecha)
3. Toca **"Agregar a la pantalla principal"** o **"Instalar app"**
4. Confirma
5. ✅ Aparece el ícono de ZONA VIP en el celular como app

#### Para iPhone (Safari):
1. Abre la URL en Safari
2. Toca el botón compartir (cuadrado con flecha)
3. Toca **"Añadir a pantalla de inicio"**
4. Confirma
5. ✅ Aparece el ícono como app

A partir de ahí, al tocar el ícono se abre como app en pantalla completa.

---

## 💰 COSTOS

### Plan Gratis (perfecto para empezar):
- **Supabase Free**: 500 MB de datos (alcanza para ~10,000 socios), 2 GB bandwidth/mes
- **Railway Free**: $5 USD de crédito gratis al mes (alcanza para uso normal)
- **Total: S/ 0/mes**

### Cuando crezca (probablemente nunca para este gym):
- **Supabase Pro**: $25 USD/mes (8 GB)
- **Railway Pro**: ~$5-10 USD/mes según uso
- **Total: ~S/ 110/mes**

Para un gym pequeño/mediano, el **plan gratis aguanta perfectamente 1-2 años**.

---

## 🔧 CONFIGURACIONES IMPORTANTES

### Cambiar contraseña de admin
Después de la primera vez, el admin puede cambiar su contraseña desde el sistema (Configuración → Cambiar contraseña).

### Dominio personalizado (opcional)
Si quieres `sistema.zonavipgym.com` en vez de la URL de Railway:
1. Compra el dominio en GoDaddy o Namecheap (~S/ 30/año)
2. En Railway → Settings → Networking → Custom Domain
3. Sigue las instrucciones de DNS

---

## 🆘 SI ALGO FALLA EN EL DESPLIEGUE

| Problema | Solución |
|---|---|
| "Application failed to respond" | Verifica que `DATABASE_URL` esté bien configurada en Railway |
| "Cannot connect to database" | Verifica que la contraseña esté correcta en la URL de Supabase |
| "Build failed" | Verifica que el `Root Directory` en Railway sea `backend` |
| Pantalla blanca al abrir | Espera 30 segundos, Railway está iniciando el servidor |

---

## 📞 SOPORTE

**[Tu nombre]**
WhatsApp: [tu número]

3 meses de soporte incluidos. Incluye ayudarte con el despliegue inicial.
