'use strict';
const { google } = require('googleapis');

function getCalendarClient(accessToken) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.calendar({ version: 'v3', auth });
}

async function ensureMealMindCalendar(calendar) {
  const list = await calendar.calendarList.list();
  const existing = list.data.items.find((c) => c.summary === 'MealMind');
  if (existing) return existing.id;
  const created = await calendar.calendars.insert({ requestBody: { summary: 'MealMind' } });
  return created.data.id;
}

async function syncMeals(accessToken, selections) {
  const calendar = getCalendarClient(accessToken);
  const calendarId = await ensureMealMindCalendar(calendar);
  const results = [];

  for (const meal of selections) {
    if (!meal.assigned_day) continue;
    const ingredientsText = (meal.ingredients_needed || [])
      .map((i) => `${i.name} (${i.quantity}${i.unit})`)
      .join(', ');

    const event = {
      summary: `🍽️ ${meal.meal_name}`,
      description: `Type: ${meal.meal_type === 'home' ? 'Home cook' : 'Order'} | Prep: ${meal.prep_time_mins} min | Cuisine: ${meal.cuisine_type}\nIngredients to buy: ${ingredientsText || 'none'}`,
      start: { date: meal.assigned_day },
      end: { date: meal.assigned_day },
      colorId: '5',
      extendedProperties: {
        private: { mealmind_meal_id: meal.id, plan_id: meal.plan_id },
      },
    };

    const created = await calendar.events.insert({ calendarId, requestBody: event });
    results.push({ meal_id: meal.id, calendar_event_id: created.data.id });
  }

  return results;
}

module.exports = { syncMeals };
