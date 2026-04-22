'use strict';
require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRouter = require('./routes/auth');
const profileRouter = require('./routes/profile');
const mealsRouter = require('./routes/meals');
const fridgeRouter = require('./routes/fridge');
const shoppingRouter = require('./routes/shopping');
const calendarRouter = require('./routes/calendar');
const configRouter = require('./routes/config');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api/meals', mealsRouter);
app.use('/api/fridge', fridgeRouter);
app.use('/api/shopping', shoppingRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/config', configRouter);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Error handler
app.use((err, req, res, _next) => {
  console.error(err.message);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`MealMind API running on :${PORT}`));

module.exports = app;
