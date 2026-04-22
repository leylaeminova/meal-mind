'use strict';
require('dotenv').config();
const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true });

redis.on('error', (err) => console.error('Redis error:', err.message));

const PLAN_TTL = 60 * 60 * 24 * 7;    // 7 days
const GUIDE_TTL = 60 * 60 * 24 * 30;  // 30 days — prep guide never changes for same meal

function planKey(userId, weekStart) {
  return `meal_plan:${userId}:${weekStart}`;
}

async function getMealPlan(userId, weekStart) {
  const raw = await redis.get(planKey(userId, weekStart));
  return raw ? JSON.parse(raw) : null;
}

async function setMealPlan(userId, weekStart, data) {
  await redis.set(planKey(userId, weekStart), JSON.stringify(data), 'EX', PLAN_TTL);
}

async function invalidateMealPlan(userId) {
  const keys = await redis.keys(`meal_plan:${userId}:*`);
  if (keys.length) await redis.del(...keys);
}

async function invalidateMealPlanForWeek(userId, weekStart) {
  await redis.del(planKey(userId, weekStart));
}

async function getPrepGuide(mealId, skillLevel) {
  const key = `prep_guide:${mealId}:${skillLevel || 'intermediate'}`;
  const raw = await redis.get(key);
  return raw ? JSON.parse(raw) : null;
}

async function setPrepGuide(mealId, skillLevel, steps) {
  const key = `prep_guide:${mealId}:${skillLevel || 'intermediate'}`;
  await redis.set(key, JSON.stringify(steps), 'EX', GUIDE_TTL);
}

async function checkRateLimit(userId, endpoint, limit, windowSec) {
  const key = `rl:${endpoint}:${userId}`;
  const current = await redis.incr(key);
  if (current === 1) await redis.expire(key, windowSec);
  return { allowed: current <= limit, remaining: Math.max(0, limit - current) };
}

module.exports = { getMealPlan, setMealPlan, invalidateMealPlan, invalidateMealPlanForWeek, getPrepGuide, setPrepGuide, checkRateLimit, redis };
