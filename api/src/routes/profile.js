'use strict';
const express = require('express');
const supabase = require('../db/client');
const auth = require('../middleware/auth');
const { invalidateMealPlan } = require('../services/cache');

const router = express.Router();
const REGENERATE_FIELDS = new Set(['dietary_style', 'allergies', 'custom_allergies', 'disliked_ingredients']);

const DIETARY_IMPLIED = {
  vegan:       ['meat', 'fish', 'seafood', 'shellfish', 'dairy', 'milk', 'cheese', 'butter', 'cream', 'eggs', 'honey', 'gelatin', 'lard', 'anchovies'],
  vegetarian:  ['meat', 'beef', 'pork', 'chicken', 'lamb', 'fish', 'seafood', 'shellfish', 'gelatin', 'lard', 'anchovies'],
  pescatarian: ['meat', 'beef', 'pork', 'chicken', 'lamb', 'lard'],
  flexitarian: [],
  omnivore:    [],
};

function mergeImpliedDislikes(body, existingDislikes = []) {
  const implied = DIETARY_IMPLIED[body.dietary_style] || [];
  if (!implied.length) return body;
  const explicit = body.disliked_ingredients ?? existingDislikes;
  const merged = [...new Set([...implied, ...explicit])];
  return { ...body, disliked_ingredients: merged };
}

function completenessScore(profile) {
  let score = 0;
  if (profile.dietary_style) score += 20;
  if (profile.allergies !== undefined) score += 15;
  if ((profile.disliked_ingredients || []).length) score += 10;
  if (profile.cooking_time_weekday) score += 10;
  if ((profile.preferred_order_days || []).length) score += 10;
  if (profile.skill_level) score += 10;
  if ((profile.kitchen_equipment || []).length) score += 10;
  if ((profile.nutritional_goals || []).length) score += 10;
  if ((profile.favourite_restaurants || []).length) score += 5;
  return score;
}

router.post('/', auth, async (req, res) => {
  const userId = req.user.id;
  const body = mergeImpliedDislikes(req.body);

  const { error } = await supabase.from('user_profiles').upsert({ user_id: userId, ...body });
  if (error) throw error;

  await supabase.from('users').update({ onboarding_done: true }).eq('id', userId);
  res.json({ success: true, profile_id: userId });
});

router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', req.user.id)
    .single();
  if (error) return res.status(404).json({ error: 'profile not found' });
  res.json({ ...data, completeness_score: completenessScore(data) });
});

router.patch('/', auth, async (req, res) => {
  const userId = req.user.id;
  const body = req.body;

  const regenerate_required = Object.keys(body).some((k) => REGENERATE_FIELDS.has(k));

  let merged = body;
  if (body.dietary_style) {
    const { data: existing } = await supabase.from('user_profiles').select('disliked_ingredients').eq('user_id', userId).single();
    merged = mergeImpliedDislikes(body, existing?.disliked_ingredients || []);
  }
  const update = { ...merged, ...(regenerate_required ? { regenerate_required: true } : {}) };

  const { error } = await supabase.from('user_profiles').update(update).eq('user_id', userId);
  if (error) throw error;

  if (regenerate_required) await invalidateMealPlan(userId);

  res.json({ success: true, regenerate_required });
});

module.exports = router;
