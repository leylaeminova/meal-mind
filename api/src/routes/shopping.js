'use strict';
const express = require('express');
const supabase = require('../db/client');
const auth = require('../middleware/auth');

const router = express.Router();

const CATEGORIES = ['produce', 'meat', 'fish', 'dairy', 'dairy_alt', 'pantry', 'frozen', 'other'];

router.get('/:plan_id', auth, async (req, res) => {
  const { data: list, error } = await supabase
    .from('shopping_lists')
    .select('*')
    .eq('plan_id', req.params.plan_id)
    .single();
  if (error) return res.status(404).json({ error: 'shopping list not found' });

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('allergies, custom_allergies')
    .eq('user_id', req.user.id)
    .single();

  const userAllergens = [
    ...(profile?.allergies || []),
    ...(profile?.custom_allergies || []),
  ].map((a) => a.toLowerCase());

  const items = (list.items || []).map((item) => {
    const hasRisk = userAllergens.some((a) => item.name?.toLowerCase().includes(a));
    return { ...item, allergen_warning: hasRisk };
  });

  const grouped = {};
  for (const cat of CATEGORIES) {
    grouped[cat] = items.filter((i) => (i.category || 'pantry') === cat);
  }

  res.json({ plan_id: req.params.plan_id, grouped });
});

router.patch('/:plan_id/item', auth, async (req, res) => {
  const { item_name, checked } = req.body;
  const { data: list } = await supabase
    .from('shopping_lists')
    .select('items')
    .eq('plan_id', req.params.plan_id)
    .single();

  const items = (list?.items || []).map((i) =>
    i.name === item_name ? { ...i, checked } : i
  );

  await supabase.from('shopping_lists').update({ items }).eq('plan_id', req.params.plan_id);
  res.json({ success: true });
});

module.exports = router;
