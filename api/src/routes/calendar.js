'use strict';
const express = require('express');
const supabase = require('../db/client');
const auth = require('../middleware/auth');
const { syncMeals } = require('../services/googleCalendar');

const router = express.Router();

router.post('/sync', auth, async (req, res) => {
  const { plan_id, google_access_token } = req.body;
  if (!plan_id || !google_access_token) {
    return res.status(400).json({ error: 'plan_id and google_access_token required' });
  }

  const { data: selections, error } = await supabase
    .from('meal_selections')
    .select('*')
    .eq('plan_id', plan_id);
  if (error) throw error;

  const results = await syncMeals(google_access_token, selections);

  for (const r of results) {
    await supabase
      .from('meal_selections')
      .update({ calendar_event_id: r.calendar_event_id })
      .eq('id', r.meal_id);
  }

  res.json({ success: true, synced: results.length });
});

module.exports = router;
