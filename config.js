// Configuración centralizada. Falla al arrancar si falta un secreto,
// en vez de usar valores por defecto que quedarían públicos en el repositorio.
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`[config] Falta la variable de entorno ${name}. Revisa .env.example.`);
    process.exit(1);
  }
  return value;
}

const JWT_SECRET = required('JWT_SECRET');
if (JWT_SECRET.length < 32) {
  console.error('[config] JWT_SECRET debe tener al menos 32 caracteres.');
  process.exit(1);
}

module.exports = {
  isProduction,
  PORT: process.env.PORT || 3000,
  DATABASE_URL: required('DATABASE_URL'),
  // Supabase exige SSL. Pon DATABASE_SSL=false solo para un Postgres local de pruebas.
  DATABASE_SSL: process.env.DATABASE_SSL !== 'false',
  JWT_SECRET,
  // En producción la contraseña inicial del admin es obligatoria; en local se permite una de prueba.
  ADMIN_EMAIL: (process.env.ADMIN_EMAIL || 'admin@zonavip.test').toLowerCase(),
  ADMIN_PASSWORD: isProduction ? required('ADMIN_PASSWORD') : (process.env.ADMIN_PASSWORD || 'admin-local-123'),
  // Orígenes permitidos para CORS, separados por coma. Vacío = mismo origen únicamente.
  CORS_ORIGINS: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
};
