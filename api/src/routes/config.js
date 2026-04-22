'use strict';
const express = require('express');
const supabase = require('../db/client');

const router = express.Router();

router.get('/:key', async (req, res) => {
  const { data, error } = await supabase
    .from('config_lists')
    .select('items')
    .eq('key', req.params.key)
    .single();
  if (error || !data) return res.status(404).json({ error: 'not found' });
  res.json(data.items);
});

module.exports = router;
