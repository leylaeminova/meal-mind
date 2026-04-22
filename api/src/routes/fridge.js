'use strict';
const express = require('express');
const supabase = require('../db/client');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/add', auth, async (req, res) => {
  const userId = req.user.id;
  const item = { user_id: userId, ...req.body };

  const { data: inserted, error } = await supabase.from('fridge_inventory').insert(item).select().single();
  if (error) throw error;

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('allergies, custom_allergies')
    .eq('user_id', userId)
    .single();

  const userAllergens = [
    ...(profile?.allergies || []),
    ...(profile?.custom_allergies || []),
  ].map((a) => a.toLowerCase());

  const itemAllergens = (item.allergen_flags || []).map((a) => a.replace('contains_', '').toLowerCase());
  const matched = userAllergens.filter((a) => itemAllergens.some((ia) => ia.includes(a)));

  res.json({
    success: true,
    item_id: inserted.id,
    allergy_warning: {
      triggered: matched.length > 0,
      allergens_detected: item.allergen_flags || [],
      user_allergies_matched: matched,
    },
  });
});

router.patch('/:id/consume', auth, async (req, res) => {
  const { error } = await supabase
    .from('fridge_inventory')
    .update({ consumed: true, consumed_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);
  if (error) throw error;
  res.json({ success: true });
});

router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('fridge_inventory')
    .select('*')
    .eq('user_id', req.user.id)
    .eq('consumed', false)
    .order('expiry_date', { ascending: true });
  if (error) throw error;
  res.json(data);
});

module.exports = router;
