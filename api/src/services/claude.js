'use strict';
require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const DIET_PREAMBLES = {
  omnivore: 'The user has no dietary restrictions. Suggest any type of meal including meat, fish, dairy, and eggs. Balance variety across protein types.',
  flexitarian: 'The user is flexitarian: primarily plant-based but open to meat and fish occasionally (maximum 2 meat-based meals per week). Prioritise vegetables, legumes, and grains.',
  pescatarian: 'The user is pescatarian: no meat (beef, pork, chicken, lamb), but fish and seafood are allowed. Dairy and eggs are allowed.',
  vegetarian: 'The user is vegetarian: no meat or fish of any kind. Eggs and dairy are allowed. Prioritise plant-based proteins, eggs, and dairy-based dishes.',
  vegan: 'The user is fully vegan: no animal products of any kind including meat, fish, dairy, eggs, and honey. All meals must be 100% plant-based.',
};

function buildSystemPrompt(profile) {
  const preamble = profile.dietary_style === 'custom'
    ? `The user has defined a custom diet: ${profile.custom_diet_note}. Respect this description fully when generating suggestions.`
    : DIET_PREAMBLES[profile.dietary_style] || DIET_PREAMBLES.omnivore;

  const allAllergies = [
    ...(profile.allergies || []),
    ...(profile.custom_allergies || []),
  ];

  const allergyPart = allAllergies.length
    ? `The user is allergic to: ${allAllergies.join(', ')}. These ingredients must NEVER appear in any suggestion under any circumstances, including as minor components, sauces, or garnishes.`
    : '';

  const DIETARY_IMPLIED_EXCLUSIONS = {
    vegan:        ['meat', 'fish', 'seafood', 'shellfish', 'dairy', 'milk', 'cheese', 'butter', 'cream', 'eggs', 'honey', 'gelatin', 'lard', 'anchovies'],
    vegetarian:   ['meat', 'beef', 'pork', 'chicken', 'lamb', 'fish', 'seafood', 'shellfish', 'gelatin', 'lard', 'anchovies'],
    pescatarian:  ['meat', 'beef', 'pork', 'chicken', 'lamb', 'lard'],
    flexitarian:  [],
    omnivore:     [],
  };

  const impliedExclusions = DIETARY_IMPLIED_EXCLUSIONS[profile.dietary_style] || [];
  const explicitDislikes = profile.disliked_ingredients || [];
  const allDislikes = [...new Set([...impliedExclusions, ...explicitDislikes])];

  const dislikesPart = allDislikes.length
    ? `The user dislikes or cannot eat (due to diet or preference): ${allDislikes.join(', ')}. Avoid these. The dietary-implied ones (${impliedExclusions.join(', ') || 'none'}) must NEVER appear. User-preference ones may appear occasionally if they are expiring in the fridge.`
    : '';

  const equipment = (profile.kitchen_equipment || []).join(', ') || 'basic hob and oven';
  const cookingPart = `Weekday prep time limit: ${profile.cooking_time_weekday || 30} minutes. Weekend prep time limit: ${profile.cooking_time_weekend || 60} minutes. Skill level: ${profile.skill_level || 'intermediate'}. Available equipment: ${equipment}. Do not suggest recipes requiring equipment the user does not have.`;

  const goals = (profile.nutritional_goals || []).join(', ');
  const goalsPart = goals ? `User nutritional goals: ${goals}. Incorporate these where natural.` : '';

  const historyGuidance = `You will be given the user's meal rating history. Use it as follows:
- Meals rated 4–5: the user loved these. Suggest similar meals in the same cuisine or with the same protein/style.
- Meals rated 1–2: the user disliked these. Do NOT suggest these meals again or close variants of them.
- Meals rated 3: neutral — avoid repeating exact meals but similar styles are fine.
- Skipped meals (was_cooked=false): deprioritise these, especially if a skip_reason is given.
- Do not repeat any meal name from history regardless of rating.`;

  const outputRules = `Respond ONLY with a valid JSON array. No markdown. No explanation. 7 items. Each item must have exactly these fields: { "name": string, "cuisine_type": string, "prep_time_mins": number, "protein_source": string, "uses_expiring": boolean, "expiring_items_used": string[], "ingredients_needed": [{"name": string, "quantity": string, "unit": string}], "brief_description": string, "suggested_day": "monday"|"tuesday"|"wednesday"|"thursday"|"friday"|"saturday"|"sunday", "dietary_compatible": true }`;

  return [preamble, allergyPart, dislikesPart, cookingPart, goalsPart, historyGuidance, outputRules]
    .filter(Boolean)
    .join('\n\n');
}

function buildUserMessage(fridgeItems, mealHistory, weekStart, previousMealNames = []) {
  const today = new Date();
  const fridgeLines = (fridgeItems || []).map((item) => {
    const expiry = item.expiry_date ? new Date(item.expiry_date) : null;
    const daysLeft = expiry ? Math.ceil((expiry - today) / 86400000) : null;
    const warn = daysLeft !== null && daysLeft <= 3 ? '  WARNING: EXPIRING SOON' : '';
    return `  - ${item.product_name}, ${item.quantity || '?'}${item.unit || ''}, ${expiry ? `expires ${item.expiry_date}` : 'no expiry'}${warn}`;
  }).join('\n') || '  (fridge is empty)';

  const historyLines = (mealHistory || []).map((m) =>
    `  - ${m.meal_name}: rated ${m.rating} (${m.was_cooked ? 'cooked' : 'skipped'}${m.skip_reason ? ' — ' + m.skip_reason : ''})`
  ).join('\n') || '  (no history yet)';

  const avoidLine = previousMealNames.length
    ? `\n\nDo NOT suggest any of these meals again (previously shown this week): ${previousMealNames.join(', ')}. Suggest entirely different meals.`
    : '';

  return `Current fridge inventory:\n${fridgeLines}\n\nMeal history (last 4 weeks, rated meals only):\n${historyLines}${avoidLine}\n\nGenerate 7 home-cooked meal suggestions for the week starting ${weekStart}.`;
}

function filterAllergySafe(suggestions, profile) {
  const allAllergens = [
    ...(profile.allergies || []),
    ...(profile.custom_allergies || []),
  ].map((a) => a.toLowerCase());

  return suggestions.map((meal) => {
    if (!allAllergens.length) return meal;
    const text = JSON.stringify(meal.ingredients_needed || []).toLowerCase();
    const hit = allAllergens.find((a) => text.includes(a));
    if (hit) return { ...meal, flagged: true, flag_reason: 'allergen_detected' };
    return meal;
  });
}

function parseJSON(text) {
  // Strip markdown fences if present
  const clean = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  return JSON.parse(clean);
}

// Parse complete JSON objects from a partial streaming text
function extractCompleteObjects(text) {
  const objects = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        try { objects.push(JSON.parse(text.slice(start, i + 1))); } catch {}
        start = -1;
      }
    }
  }
  return objects;
}

async function suggestMeals(profile, fridgeItems, mealHistory, weekStart, previousMealNames = [], onMeal = null) {
  const systemPrompt = buildSystemPrompt(profile);
  const userMessage = buildUserMessage(fridgeItems, mealHistory, weekStart, previousMealNames);

  let fullText = '';
  let emittedCount = 0;

  const stream = client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 4000,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
      fullText += event.delta.text;
      if (onMeal) {
        const found = extractCompleteObjects(fullText);
        while (emittedCount < found.length) {
          const meal = filterAllergySafe([found[emittedCount]], profile)[0];
          if (meal && !meal.flagged) onMeal(meal);
          emittedCount++;
        }
      }
    }
  }

  let suggestions = extractCompleteObjects(fullText);
  suggestions = filterAllergySafe(suggestions, profile);

  const flagged = suggestions.filter((s) => s.flagged);
  if (flagged.length > 2) {
    const stricterSystem = systemPrompt + '\n\nCRITICAL: The previous suggestions contained allergens. Be extremely strict about allergy exclusions.';
    const retry = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4000,
      system: stricterSystem,
      messages: [{ role: 'user', content: userMessage }],
    });
    suggestions = filterAllergySafe(parseJSON(retry.content[0].text), profile);
  }

  return suggestions.filter((s) => !s.flagged);
}

async function generatePrepGuide(meal, skillLevel) {
  const ingredientList = (meal.ingredients_needed || [])
    .map((i) => `${i.quantity}${i.unit} ${i.name}`)
    .join(', ') || 'see meal description';

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1200,
    messages: [{
      role: 'user',
      content: `Write a clear step-by-step preparation guide for: ${meal.meal_name}.
Cuisine: ${meal.cuisine_type || 'general'}. Prep time: ${meal.prep_time_mins || 30} mins. Skill level: ${skillLevel || 'intermediate'}.
Ingredients available: ${ingredientList}.
Respond ONLY with a JSON array of steps, each step an object with "step" (number) and "instruction" (string). No markdown. No explanation. Max 10 steps.`,
    }],
  });

  return parseJSON(response.content[0].text);
}

module.exports = { suggestMeals, generatePrepGuide };
