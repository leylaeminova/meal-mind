'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../db/client');

const router = express.Router();

function signToken(user) {
  const is_guest = !user.email;
  return jwt.sign(
    { sub: user.id, email: user.email || null, is_guest },
    process.env.JWT_SECRET,
    { expiresIn: parseInt(process.env.JWT_EXPIRY || '86400') }
  );
}

router.post('/register', async (req, res) => {
  const { email, password, display_name } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  if (password.length < 8) return res.status(400).json({ error: 'password must be at least 8 characters' });

  const { data: existing } = await supabase.from('users').select('id').eq('email', email).single();
  if (existing) return res.status(409).json({ error: 'email already registered' });

  const password_hash = await bcrypt.hash(password, 12);
  const { data: user, error } = await supabase
    .from('users')
    .insert({ email, password_hash, display_name: display_name || email.split('@')[0] })
    .select()
    .single();
  if (error) throw error;

  res.status(201).json({ token: signToken(user), onboarding_done: user.onboarding_done, user_id: user.id });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });

  const { data: user } = await supabase.from('users').select('*').eq('email', email).single();
  if (!user || !user.password_hash) return res.status(401).json({ error: 'invalid email or password' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'invalid email or password' });

  res.json({ token: signToken(user), onboarding_done: user.onboarding_done, user_id: user.id });
});

router.post('/guest', async (req, res) => {
  const { guest_id } = req.body;

  if (guest_id) {
    const { data: existing } = await supabase
      .from('users')
      .select('*')
      .eq('id', guest_id)
      .is('email', null)
      .single();
    if (existing) return res.json({ token: signToken(existing), onboarding_done: existing.onboarding_done });
  }

  const { data: user, error } = await supabase
    .from('users')
    .insert({ display_name: 'Guest' })
    .select()
    .single();
  if (error) throw error;
  res.status(201).json({ token: signToken(user), onboarding_done: false, guest_id: user.id });
});

router.post('/claim', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'unauthorized' });
  const payload = jwt.verify(authHeader.replace('Bearer ', ''), process.env.JWT_SECRET);

  const { email, password, display_name } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  if (password.length < 8) return res.status(400).json({ error: 'password must be at least 8 characters' });

  const { data: existing } = await supabase.from('users').select('id').eq('email', email).single();
  if (existing) return res.status(409).json({ error: 'email already registered' });

  const password_hash = await bcrypt.hash(password, 12);
  const { data: user, error } = await supabase
    .from('users')
    .update({ email, password_hash, display_name: display_name || email.split('@')[0] })
    .eq('id', payload.sub)
    .select()
    .single();
  if (error) throw error;

  res.json({ token: signToken(user) });
});

router.post('/refresh', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'token required' });
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  const { data: user } = await supabase.from('users').select('*').eq('id', payload.sub).single();
  if (!user) return res.status(404).json({ error: 'user not found' });
  res.json({ token: signToken(user) });
});

module.exports = router;
