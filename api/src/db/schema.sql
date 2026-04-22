CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id       TEXT UNIQUE,
  email           TEXT UNIQUE,
  password_hash   TEXT,
  display_name    TEXT,
  avatar_url      TEXT,
  is_guest        BOOLEAN DEFAULT FALSE,
  onboarding_done BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_profiles (
  user_id               UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  dietary_style         TEXT NOT NULL,
  custom_diet_note      TEXT,
  allergies             TEXT[],
  custom_allergies      TEXT[],
  disliked_ingredients  TEXT[],
  cooking_time_weekday  INT DEFAULT 30,
  cooking_time_weekend  INT DEFAULT 60,
  home_days_per_week    INT DEFAULT 5,
  order_days_per_week   INT DEFAULT 2,
  preferred_order_days  TEXT[],
  skill_level           TEXT DEFAULT 'intermediate',
  kitchen_equipment     TEXT[],
  nutritional_goals     TEXT[],
  favourite_restaurants JSONB,
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE fridge_inventory (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  product_name    TEXT NOT NULL,
  barcode         TEXT,
  category        TEXT,
  quantity        NUMERIC,
  unit            TEXT,
  dietary_flags   TEXT[],
  allergen_flags  TEXT[],
  expiry_date     DATE,
  added_at        TIMESTAMPTZ DEFAULT NOW(),
  consumed        BOOLEAN DEFAULT FALSE,
  consumed_at     TIMESTAMPTZ
);

CREATE TABLE meal_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  week_start      DATE NOT NULL,
  generated_at    TIMESTAMPTZ DEFAULT NOW(),
  diet_snapshot   JSONB,
  raw_suggestions JSONB,
  status          TEXT DEFAULT 'draft'
);

CREATE TABLE meal_selections (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id              UUID REFERENCES meal_plans(id) ON DELETE CASCADE,
  meal_name            TEXT NOT NULL,
  meal_type            TEXT,
  cuisine_type         TEXT,
  prep_time_mins       INT,
  assigned_day         DATE,
  suggested_day        TEXT,
  protein_source       TEXT,
  uses_expiring        BOOLEAN DEFAULT FALSE,
  expiring_items_used  TEXT[],
  ingredients_needed   JSONB,
  brief_description    TEXT,
  dietary_compatible   BOOLEAN DEFAULT TRUE,
  favourited           BOOLEAN DEFAULT FALSE,
  calendar_event_id    TEXT,
  was_cooked           BOOLEAN,
  rating               INT CHECK (rating BETWEEN 1 AND 5),
  skip_reason          TEXT
);

CREATE TABLE shopping_lists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id     UUID REFERENCES meal_plans(id) ON DELETE CASCADE,
  items       JSONB NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
