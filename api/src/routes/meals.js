'use strict';
const { randomUUID } = require('crypto');
const express = require('express');
const supabase = require('../db/client');
const auth = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { getMealPlan, setMealPlan, invalidateMealPlanForWeek, getPrepGuide, setPrepGuide, redis } = require('../services/cache');
const { suggestMeals, generatePrepGuide } = require('../services/claude');

const router = express.Router();

const JOB_TTL = 60 * 10; // 10 min

async function runSuggestJob(jobId, userId, profile, fridge, history, week_start, previousMealNames) {
  try {
    const meals = [];

    await suggestMeals(profile, fridge, history, week_start, previousMealNames, async (meal) => {
      meals.push(meal);
      await redis.set(`job:${jobId}`, JSON.stringify({ status: 'generating', meals, plan_id: null }), 'EX', JOB_TTL);
    });

    const { data: plan } = await supabase
      .from('meal_plans')
      .insert({
        user_id: userId,
        week_start,
        diet_snapshot: { dietary_style: profile.dietary_style, allergies: profile.allergies },
        raw_suggestions: meals,
      })
      .select()
      .single();

    await setMealPlan(userId, week_start, { plan_id: plan.id, suggestions: meals });
    await supabase.from('user_profiles').update({ regenerate_required: false }).eq('user_id', userId);
    await redis.set(`job:${jobId}`, JSON.stringify({ status: 'done', meals, plan_id: plan.id }), 'EX', JOB_TTL);
  } catch (e) {
    console.error('suggest job error', e);
    await redis.set(`job:${jobId}`, JSON.stringify({ status: 'error', meals: [], plan_id: null }), 'EX', JOB_TTL);
  }
}

router.post('/suggest', auth, rateLimit(10, 60), async (req, res) => {
  const userId = req.user.id;
  const { week_start, force_refresh } = req.body;
  if (!week_start) return res.status(400).json({ error: 'week_start required' });

  if (!force_refresh) {
    const cached = await getMealPlan(userId, week_start);
    if (cached) return res.json({ ...cached, status: 'done' });
  }

  const [{ data: profile }, { data: fridge }, { data: history }, { data: prevPlan }] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('user_id', userId).single(),
    supabase.from('fridge_inventory').select('*').eq('user_id', userId).eq('consumed', false),
    supabase
      .from('meal_selections')
      .select('meal_name, rating, was_cooked, skip_reason, meal_plans!inner(user_id, week_start)')
      .eq('meal_plans.user_id', userId)
      .not('rating', 'is', null)
      .order('meal_plans(week_start)', { ascending: false })
      .limit(28),
    force_refresh
      ? supabase
          .from('meal_plans')
          .select('raw_suggestions')
          .eq('user_id', userId)
          .eq('week_start', week_start)
          .order('generated_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  if (force_refresh) {
    await invalidateMealPlanForWeek(userId, week_start);
    await supabase.from('meal_plans').delete().eq('user_id', userId).eq('week_start', week_start);
  }

  if (!profile) return res.status(404).json({ error: 'profile not found' });

  const previousMealNames = force_refresh && prevPlan?.raw_suggestions
    ? prevPlan.raw_suggestions.map((s) => s.name).filter(Boolean)
    : [];

  const jobId = randomUUID();
  await redis.set(`job:${jobId}`, JSON.stringify({ status: 'generating', meals: [], plan_id: null }), 'EX', JOB_TTL);

  // Fire and forget — don't await
  runSuggestJob(jobId, userId, profile, fridge, history, week_start, previousMealNames);

  res.json({ job_id: jobId, status: 'generating' });
});

router.get('/suggest/job/:jobId', auth, async (req, res) => {
  const raw = await redis.get(`job:${req.params.jobId}`);
  if (!raw) return res.status(404).json({ error: 'job not found or expired' });
  res.json(JSON.parse(raw));
});

router.post('/confirm', auth, async (req, res) => {
  const { plan_id, selections } = req.body;
  if (!plan_id || !selections?.length) return res.status(400).json({ error: 'plan_id and selections required' });

  const rows = selections.map(({ name, type, ...s }) => ({
    plan_id,
    meal_name: name,
    meal_type: type,
    ...s,
  }));
  const { data: inserted, error } = await supabase.from('meal_selections').insert(rows).select();
  if (error) throw error;

  await supabase.from('meal_plans').update({ status: 'confirmed' }).eq('id', plan_id);

  // Generate shopping list
  const allIngredients = inserted.flatMap((m) => (m.ingredients_needed || []).map((i) => ({ ...i, meal: m.meal_name })));
  const { data: fridge } = await supabase
    .from('fridge_inventory')
    .select('product_name')
    .eq('user_id', req.user.id)
    .eq('consumed', false);
  const fridgeNames = new Set((fridge || []).map((f) => f.product_name.toLowerCase()));

  const shoppingItems = allIngredients
    .filter((i) => !fridgeNames.has(i.name.toLowerCase()))
    .map((i) => ({ ...i, category: 'pantry', checked: false, allergen_warning: false }));

  await supabase.from('shopping_lists').insert({ plan_id, items: shoppingItems });

  res.json({ success: true, selections: inserted });
});

router.get('/history', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('*, meal_selections(*)')
    .eq('user_id', req.user.id)
    .order('week_start', { ascending: false })
    .limit(8);
  if (error) throw error;
  res.json(data);
});

router.get('/:id/guide', auth, async (req, res) => {
  const { data: meal, error } = await supabase
    .from('meal_selections')
    .select('meal_name, cuisine_type, prep_time_mins, ingredients_needed, meal_plans!inner(user_id)')
    .eq('id', req.params.id)
    .eq('meal_plans.user_id', req.user.id)
    .single();
  if (error || !meal) return res.status(404).json({ error: 'meal not found' });

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('skill_level')
    .eq('user_id', req.user.id)
    .single();

  const cached = await getPrepGuide(req.params.id, profile?.skill_level);
  if (cached) return res.json({ steps: cached });

  const steps = await generatePrepGuide(meal, profile?.skill_level);
  await setPrepGuide(req.params.id, profile?.skill_level, steps);
  res.json({ steps });
});

router.patch('/:id/rate', auth, async (req, res) => {
  const { rating, skip_reason, was_cooked } = req.body;
  const { error } = await supabase
    .from('meal_selections')
    .update({ rating, skip_reason, was_cooked })
    .eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
});

router.patch('/:id/favourite', auth, async (req, res) => {
  const { favourited } = req.body;
  const { error } = await supabase
    .from('meal_selections')
    .update({ favourited })
    .eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
});

router.get('/favourites', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_selections')
    .select('*, meal_plans!inner(user_id, week_start)')
    .eq('meal_plans.user_id', req.user.id)
    .eq('favourited', true)
    .order('meal_plans(week_start)', { ascending: false });
  if (error) throw error;
  res.json(data);
});

module.exports = router;
