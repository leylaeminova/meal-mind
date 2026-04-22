# MealMind

**AI-powered weekly meal planning — built in ~4 hours as a real solution to a real problem.**

---

## The Problem

Every week I spend 30+ minutes answering the same question: *what should I cook?* Then I open the fridge, forget what I bought, buy duplicates, and throw away expired food. Meal planning apps either require too much manual input or give generic suggestions that ignore what I already have.

---

## What MealMind Does

MealMind takes your dietary profile and fridge inventory, then uses Claude AI to generate a personalised weekly meal plan — with a shopping list built automatically from what you're missing.

### Core features

- **Personalised meal generation** — Claude suggests 7 meals per week based on your dietary style, allergies, ingredient dislikes, skill level, cooking time, and kitchen equipment
- **Learns from your ratings** — Meals you rate 4–5 stars influence future suggestions (similar cuisine/style preferred); meals rated 1–2 are avoided
- **Fridge inventory** — Track what you have; Claude prioritises expiring items and avoids buying duplicates
- **Automatic shopping list** — Confirms your plan and generates a categorised shopping list of missing ingredients
- **Multi-week planning** — Browse and generate meal plans up to 4 weeks ahead
- **Preparation guides** — Step-by-step cooking instructions generated per meal, cached so they load instantly on repeat visits
- **Dietary dependency logic** — Selecting "vegan" automatically excludes fish, meat, dairy and eggs from suggestions and dislikes — no manual setup needed
- **Guest mode** — Use the app without an account; data persists across sessions via a stored guest ID

### Tech stack

- **Mobile**: React Native (Expo SDK 54), Expo Router
- **Backend**: Node.js / Express
- **Database**: Supabase (PostgreSQL)
- **Cache**: Redis (meal plans, prep guides)
- **AI**: Anthropic Claude — Sonnet for meal generation (streaming), Haiku for prep guides
- **Auth**: JWT, bcrypt, guest user support

---

## What I Deliberately Left Out

- No social features — this is a personal tool
- No restaurant ordering or delivery integration — adds complexity with little value for home cooking
- No barcode scanning in v1 — manual fridge entry is good enough to validate the concept
- No push notifications — out of scope for a 4-hour build

---

## How AI Was Used

**Claude (via Claude Code)** was used throughout the entire build:
- Generating the full backend (routes, middleware, DB schema, caching layer)
- Building every React Native screen from scratch
- Designing the Claude prompt that generates meal suggestions — including dietary exclusions, history-based learning, and streaming JSON parsing
- Fixing bugs as they appeared (timezone off-by-one in date parsing, nested Modal issues on iOS, guest auth persistence)
- Security review before committing (scanning for personal data, API keys, local IPs in source)

The prompts were iterative — each feature was described in plain language and refined based on what actually ran on device.

---

## What Doesn't Work Yet

- Streaming meal generation occasionally parses incomplete JSON objects if Claude's output is malformed — needs a more robust parser
- Guest users who claim an account don't get a prompt to re-onboard if their profile is incomplete
- Shopping list doesn't update when fridge items are manually removed after confirming a plan
- No error recovery UI if the meal generation job fails silently

## What I'd Improve Next

- Barcode scanning for fridge add (Open Food Facts API is already wired up in the backend)
- Smarter ingredient matching — "cherry tomatoes" and "tomatoes" treated as different items
- Weekly review flow — rate all meals at once on Sunday, feeds directly into next week's generation
