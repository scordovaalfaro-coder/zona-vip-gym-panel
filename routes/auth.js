const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { queryOne, query } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { JWT_SECRET } = require('../config');

const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
// Mismo mensaje para usuario inexistente y contraseña errónea: no revela qué correos existen.
const CREDENCIALES_INVALIDAS = 'Correo o contraseña incorrectos';

router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });

  try {
    const user = await queryOne('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: CREDENCIALES_INVALIDAS });
    }
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      token,
      user: { id: user.id, firstname: user.firstname, lastname: user.lastname, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

router.put('/change-password', authenticateToken, async (req, res) => {
  const { actual, nueva } = req.body;
  if (!actual || !nueva) return res.status(400).json({ error: 'Datos incompletos' });
  if (nueva.length < 8) return res.status(400).json({ error: 'Mínimo 8 caracteres' });

  try {
    const user = await queryOne('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (!bcrypt.compareSync(actual, user.password)) {
      return res.status(401).json({ error: 'Contraseña actual incorrecta' });
    }
    const hashed = bcrypt.hashSync(nueva, 10);
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashed, req.user.id]);
    res.json({ message: 'Contraseña actualizada' });
  } catch (err) {
    res.status(500).json({ error: 'Error' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await queryOne('SELECT id, firstname, lastname, email, role FROM users WHERE id = $1', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Error' });
  }
});

module.exports = router;
