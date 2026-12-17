const config = require('./config');
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db');

const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/classes');
const membershipRoutes = require('./routes/memberships');
const extraRoutes = require('./routes/extras');

const app = express();
// Railway pone un proxy delante: necesario para que el limitador vea la IP real del cliente.
app.set('trust proxy', 1);

// CORS solo para los orígenes configurados (el frontend se sirve desde el mismo servidor).
app.use(cors({ origin: config.CORS_ORIGINS.length ? config.CORS_ORIGINS : false }));
app.use(express.json({ limit: '100kb' }));

initDB().catch(err => {
  console.error('Error inicializando DB:', err.message);
  process.exit(1);
});

app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/extras', extraRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date().toISOString() }));

// Solo la carpeta public/ es accesible desde el navegador (antes se servía la carpeta del backend completa).
const PUBLIC_PATH = path.join(__dirname, 'public');
app.use(express.static(PUBLIC_PATH));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint no encontrado' });
  }
  res.sendFile(path.join(PUBLIC_PATH, 'login.html'));
});

app.listen(config.PORT, '0.0.0.0', () => {
  console.log(`[Zona VIP Gym] Servidor en puerto ${config.PORT} (${config.isProduction ? 'producción' : 'desarrollo'})`);
});
