require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

const port = process.env.PORT || 3000;

// MIDDLEWARES OBLIGATORIOS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/public', express.static(`${process.cwd()}/public`));

// "BASE DE DATOS" EN MEMORIA
const users = [];
const exercises = [];

// Generador de IDs simples únicos para simular una base de datos
const generateId = () => Math.random().toString(36).substring(2, 11);

// RUTA PRINCIPAL
app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

// 1. POST /api/users - Crear nuevo usuario
app.post('/api/users', (req, res) => {
  const username = req.body.username;
  if (!username) return res.json({ error: 'Username is required' });

  const newUser = {
    username: username,
    _id: generateId()
  };

  users.push(newUser);
  res.json(newUser);
});

// 2. GET /api/users - Obtener lista de todos los usuarios
app.get('/api/users', (req, res) => {
  res.json(users);
});

// 3. POST /api/users/:_id/exercises - Agregar un ejercicio a un usuario
app.post('/api/users/:_id/exercises', (req, res) => {
  const userId = req.params._id;
  const { description, duration, date } = req.body;

  // Buscar si el usuario existe
  const user = users.find(u => u._id === userId);
  if (!user) return res.json({ error: 'User not found' });

  // Manejo de la fecha obligatoria/opcional y formato
  let exerciseDate;
  if (!date) {
    exerciseDate = new Date(); // Si no hay fecha, usar la de hoy
  } else {
    // Reemplazar guiones por diagonales evita desfases de zona horaria al parsear yyyy-mm-dd
    exerciseDate = new Date(date.replace(/-/g, '\/')); 
  }

  // Si la fecha no es válida por algún formato extraño
  if (isNaN(exerciseDate.getTime())) {
    exerciseDate = new Date();
  }

  const newExercise = {
    userId: userId,
    description: description,
    duration: parseInt(duration),
    date: exerciseDate
  };

  exercises.push(newExercise);

  // Respuesta exacta solicitada por freeCodeCamp
  res.json({
    _id: user._id,
    username: user.username,
    date: exerciseDate.toDateString(),
    duration: parseInt(duration),
    description: description
  });
});

// 4. GET /api/users/:_id/logs - Obtener el historial (log) con filtros opcionales
app.get('/api/users/:_id/logs', (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  // Buscar usuario
  const user = users.find(u => u._id === userId);
  if (!user) return res.json({ error: 'User not found' });

  // Filtrar los ejercicios que le pertenecen a este usuario
  let userExercises = exercises.filter(e => e.userId === userId);

  // Aplicar filtro de fecha 'from' (desde)
  if (from) {
    const fromDate = new Date(from.replace(/-/g, '\/'));
    userExercises = userExercises.filter(e => e.date >= fromDate);
  }

  // Aplicar filtro de fecha 'to' (hasta)
  if (to) {
    const toDate = new Date(to.replace(/-/g, '\/'));
    userExercises = userExercises.filter(e => e.date <= toDate);
  }

  // Aplicar filtro de cantidad máxima 'limit'
  if (limit) {
    userExercises = userExercises.slice(0, parseInt(limit));
  }

  // Mapear los ejercicios al formato JSON exacto que pide el test
  const logMapped = userExercises.map(e => ({
    description: e.description,
    duration: e.duration,
    date: e.date.toDateString()
  }));

  // Respuesta final del Log
  res.json({
    _id: user._id,
    username: user.username,
    count: logMapped.length,
    log: logMapped
  });
});

// ARRANQUE DEL SERVIDOR
app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});