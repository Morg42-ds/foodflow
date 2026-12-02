-- Safe migration for when profiles table and some policies already exist.
-- Drops existing policies first, then recreates everything cleanly.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Add missing columns to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS household_size INT DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cooking_experience TEXT DEFAULT 'beginner';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS typical_cook_time TEXT DEFAULT 'flexible';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS consent_given BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Remaining tables
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  dietary_restrictions TEXT[] DEFAULT '{}',
  allergies TEXT[] DEFAULT '{}',
  food_preferences TEXT[] DEFAULT '{}',
  disliked_foods TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS public.ingredients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  expiry_date DATE,
  status TEXT DEFAULT 'available' CHECK (status IN ('available','consumed','discarded')),
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual','photo_recognized','admin_added')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('photo_recognition','meal_recommendation','meal_plan')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','cancelled')),
  assigned_to UUID REFERENCES public.profiles(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.kitchen_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.requests(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','completed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.meal_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal_name TEXT NOT NULL,
  description TEXT,
  prep_time_min INT,
  cook_time_min INT,
  difficulty TEXT CHECK (difficulty IN ('easy','medium','hard')),
  instructions TEXT,
  image_url TEXT,
  is_highlighted BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','selected','rejected','cooked')),
  position INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recommendation_id UUID NOT NULL REFERENCES public.meal_recommendations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  is_available BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.meal_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','published','accepted','rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.planned_meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meal_plan_id UUID NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal_date DATE NOT NULL,
  meal_type TEXT CHECK (meal_type IN ('breakfast','lunch','dinner')),
  meal_name TEXT NOT NULL,
  description TEXT,
  prep_time_min INT,
  cook_time_min INT,
  instructions TEXT,
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned','accepted','rejected','cooked','swapped')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT DEFAULT 'My Shopping List',
  status TEXT DEFAULT 'active' CHECK (status IN ('active','completed')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shopping_list_id UUID NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  category TEXT DEFAULT 'other' CHECK (category IN ('produce','dairy','meat','pantry','frozen','bakery','beverages','other')),
  checked BOOLEAN DEFAULT FALSE,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual','recipe','meal_plan')),
  source_ref_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  type TEXT DEFAULT 'info' CHECK (type IN ('info','success','warning')),
  read BOOLEAN DEFAULT FALSE,
  related_id UUID,
  related_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  related_id UUID,
  related_type TEXT,
  helped_decide BOOLEAN,
  without_foodflow TEXT,
  highlights TEXT,
  time_saved_min INT,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pilot_commitments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  committed_at TIMESTAMPTZ DEFAULT NOW(),
  pilot_start DATE,
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  anon_user_id TEXT,
  event_name TEXT NOT NULL,
  session_id TEXT,
  related_id UUID,
  related_type TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id    ON public.analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_name ON public.analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON public.analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_requests_user_id            ON public.requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_status             ON public.requests(status);
CREATE INDEX IF NOT EXISTS idx_ingredients_user_id         ON public.ingredients(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id       ON public.notifications(user_id, read);

-- Enable RLS on all tables
ALTER TABLE public.profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_photos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_recommendations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planned_meals         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_lists        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_list_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pilot_commitments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events      ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies so we can recreate cleanly
DROP POLICY IF EXISTS "users_own_profile"            ON public.profiles;
DROP POLICY IF EXISTS "admins_read_all_profiles"     ON public.profiles;
DROP POLICY IF EXISTS "users_own_prefs"              ON public.user_preferences;
DROP POLICY IF EXISTS "admins_read_prefs"            ON public.user_preferences;
DROP POLICY IF EXISTS "users_own_ingredients"        ON public.ingredients;
DROP POLICY IF EXISTS "admins_manage_ingredients"    ON public.ingredients;
DROP POLICY IF EXISTS "users_own_requests"           ON public.requests;
DROP POLICY IF EXISTS "admins_all_requests"          ON public.requests;
DROP POLICY IF EXISTS "users_own_photos"             ON public.kitchen_photos;
DROP POLICY IF EXISTS "admins_all_photos"            ON public.kitchen_photos;
DROP POLICY IF EXISTS "users_own_recommendations"    ON public.meal_recommendations;
DROP POLICY IF EXISTS "admins_all_recommendations"   ON public.meal_recommendations;
DROP POLICY IF EXISTS "users_read_recipe_ingredients" ON public.recipe_ingredients;
DROP POLICY IF EXISTS "admins_all_recipe_ingredients" ON public.recipe_ingredients;
DROP POLICY IF EXISTS "users_own_meal_plans"         ON public.meal_plans;
DROP POLICY IF EXISTS "admins_all_meal_plans"        ON public.meal_plans;
DROP POLICY IF EXISTS "users_own_planned_meals"      ON public.planned_meals;
DROP POLICY IF EXISTS "admins_all_planned_meals"     ON public.planned_meals;
DROP POLICY IF EXISTS "users_own_shopping_lists"     ON public.shopping_lists;
DROP POLICY IF EXISTS "admins_read_shopping_lists"   ON public.shopping_lists;
DROP POLICY IF EXISTS "users_own_shopping_items"     ON public.shopping_list_items;
DROP POLICY IF EXISTS "admins_read_shopping_items"   ON public.shopping_list_items;
DROP POLICY IF EXISTS "users_own_notifications"      ON public.notifications;
DROP POLICY IF EXISTS "admins_send_notifications"    ON public.notifications;
DROP POLICY IF EXISTS "users_own_feedback"           ON public.feedback;
DROP POLICY IF EXISTS "admins_read_feedback"         ON public.feedback;
DROP POLICY IF EXISTS "users_own_commitment"         ON public.pilot_commitments;
DROP POLICY IF EXISTS "admins_read_commitments"      ON public.pilot_commitments;
DROP POLICY IF EXISTS "users_insert_own_events"      ON public.analytics_events;
DROP POLICY IF EXISTS "users_read_own_events"        ON public.analytics_events;
DROP POLICY IF EXISTS "admins_all_events"            ON public.analytics_events;

-- Helper function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Recreate all policies
CREATE POLICY "users_own_profile" ON public.profiles
  FOR ALL USING (id = auth.uid());
CREATE POLICY "admins_read_all_profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_own_prefs" ON public.user_preferences
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_read_prefs" ON public.user_preferences
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_own_ingredients" ON public.ingredients
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_manage_ingredients" ON public.ingredients
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_requests" ON public.requests
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_all_requests" ON public.requests
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_photos" ON public.kitchen_photos
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_all_photos" ON public.kitchen_photos
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_recommendations" ON public.meal_recommendations
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "admins_all_recommendations" ON public.meal_recommendations
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_read_recipe_ingredients" ON public.recipe_ingredients
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.meal_recommendations r WHERE r.id = recommendation_id AND r.user_id = auth.uid())
  );
CREATE POLICY "admins_all_recipe_ingredients" ON public.recipe_ingredients
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_meal_plans" ON public.meal_plans
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "admins_all_meal_plans" ON public.meal_plans
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_planned_meals" ON public.planned_meals
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_all_planned_meals" ON public.planned_meals
  FOR ALL USING (public.is_admin());

CREATE POLICY "users_own_shopping_lists" ON public.shopping_lists
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_read_shopping_lists" ON public.shopping_lists
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_own_shopping_items" ON public.shopping_list_items
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_read_shopping_items" ON public.shopping_list_items
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_own_notifications" ON public.notifications
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_send_notifications" ON public.notifications
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "users_own_feedback" ON public.feedback
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_read_feedback" ON public.feedback
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_own_commitment" ON public.pilot_commitments
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "admins_read_commitments" ON public.pilot_commitments
  FOR SELECT USING (public.is_admin());

CREATE POLICY "users_insert_own_events" ON public.analytics_events
  FOR INSERT WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "users_read_own_events" ON public.analytics_events
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "admins_all_events" ON public.analytics_events
  FOR ALL USING (public.is_admin());

-- Signup trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'first_name')
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    first_name = COALESCE(public.profiles.first_name, EXCLUDED.first_name);

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at function and triggers
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at       ON public.profiles;
DROP TRIGGER IF EXISTS trg_user_prefs_updated_at     ON public.user_preferences;
DROP TRIGGER IF EXISTS trg_ingredients_updated_at    ON public.ingredients;
DROP TRIGGER IF EXISTS trg_requests_updated_at       ON public.requests;
DROP TRIGGER IF EXISTS trg_recommendations_updated_at ON public.meal_recommendations;
DROP TRIGGER IF EXISTS trg_meal_plans_updated_at     ON public.meal_plans;
DROP TRIGGER IF EXISTS trg_planned_meals_updated_at  ON public.planned_meals;
DROP TRIGGER IF EXISTS trg_shopping_lists_updated_at ON public.shopping_lists;
DROP TRIGGER IF EXISTS trg_shopping_items_updated_at ON public.shopping_list_items;

CREATE TRIGGER trg_profiles_updated_at         BEFORE UPDATE ON public.profiles            FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_user_prefs_updated_at        BEFORE UPDATE ON public.user_preferences    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_ingredients_updated_at       BEFORE UPDATE ON public.ingredients         FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_requests_updated_at          BEFORE UPDATE ON public.requests            FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_recommendations_updated_at   BEFORE UPDATE ON public.meal_recommendations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_meal_plans_updated_at        BEFORE UPDATE ON public.meal_plans          FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_planned_meals_updated_at     BEFORE UPDATE ON public.planned_meals       FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_shopping_lists_updated_at    BEFORE UPDATE ON public.shopping_lists      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_shopping_items_updated_at    BEFORE UPDATE ON public.shopping_list_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
