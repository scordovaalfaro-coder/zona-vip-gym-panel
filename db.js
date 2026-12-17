const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { hoy, sumarDias } = require('./utils/fecha');
const { DATABASE_URL, DATABASE_SSL, ADMIN_EMAIL, ADMIN_PASSWORD } = require('./config');

// Conexión a Supabase (PostgreSQL en la nube)
const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: DATABASE_SSL ? { rejectUnauthorized: false } : false
});

// Helper para hacer queries más cómodo
async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

async function queryOne(text, params) {
  const res = await pool.query(text, params);
  return res.rows[0] || null;
}

async function queryAll(text, params) {
  const res = await pool.query(text, params);
  return res.rows;
}

async function initDB() {
  console.log('[DB] Inicializando tablas...');

  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      firstname TEXT NOT NULL,
      lastname TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin'
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS classes (
      id SERIAL PRIMARY KEY,
      titulo TEXT NOT NULL,
      instructor TEXT NOT NULL,
      fecha TEXT NOT NULL,
      hora TEXT NOT NULL,
      descripcion TEXT,
      imagen TEXT,
      capacidad INTEGER DEFAULT 20,
      precio REAL DEFAULT 15,
      estado TEXT DEFAULT 'activa'
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS memberships (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL,
      telefono TEXT,
      dni TEXT,
      concepto TEXT NOT NULL,
      monto REAL NOT NULL,
      metodo TEXT DEFAULT 'Efectivo',
      fecha_pago TEXT NOT NULL,
      fecha_vence TEXT NOT NULL,
      notas TEXT,
      estado TEXT DEFAULT 'activa',
      creado TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS extra_sales (
      id SERIAL PRIMARY KEY,
      categoria TEXT NOT NULL,
      descripcion TEXT,
      monto REAL NOT NULL,
      metodo TEXT DEFAULT 'Efectivo',
      fecha TEXT NOT NULL,
      notas TEXT,
      creado TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS reservations (
      id SERIAL PRIMARY KEY,
      "userId" INTEGER,
      "userName" TEXT,
      "classId" INTEGER,
      "claseTitulo" TEXT,
      instructor TEXT,
      lugares TEXT,
      fecha TEXT,
      hora TEXT,
      monto REAL DEFAULT 0,
      estado TEXT DEFAULT 'confirmada',
      creado TIMESTAMP DEFAULT NOW()
    );
  `);

  await insertarAdminSiNoExiste();
  console.log('[DB] Tablas listas');
}

async function insertarAdminSiNoExiste() {
  const res = await queryOne('SELECT COUNT(*)::int as count FROM users');
  if (res && res.count === 0) {
    const adminPassword = bcrypt.hashSync(ADMIN_PASSWORD, 10);
    await query(
      `INSERT INTO users (firstname, lastname, email, password, role) VALUES ($1, $2, $3, $4, $5)`,
      ['Administrador', 'ZONA VIP GYM', ADMIN_EMAIL, adminPassword, 'admin']
    );
    console.log(`[DB] Admin creado: ${ADMIN_EMAIL}`);
  }
}

// Actualizar membresías vencidas automáticamente
async function actualizarEstadoMemberships() {
  const fechaHoy = hoy();
  await query(
    `UPDATE memberships SET estado = 'vencida' WHERE fecha_vence < $1 AND estado = 'activa'`,
    [fechaHoy]
  );
  // Auto-borrar las de más de 15 días vencidas
  await query(
    `DELETE FROM memberships WHERE fecha_vence < $1 AND estado = 'vencida'`,
    [sumarDias(fechaHoy, -15)]
  );
}

module.exports = { pool, query, queryOne, queryAll, initDB, actualizarEstadoMemberships };
