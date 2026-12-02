# FoodFlow — Setup & Deployment Guide

## Prerequisites

1. **Node.js 18+** — Install from https://nodejs.org (LTS version)
2. **Supabase account** — Free at https://supabase.com
3. **Vercel or Netlify account** — Free tier is sufficient

---

## Step 1 — Supabase setup

### 1.1 Create a new Supabase project
1. Go to https://app.supabase.com → New project
2. Choose a name (e.g. `foodflow`) and a strong database password
3. Select the region closest to your users
4. Wait for the project to initialize (~2 minutes)

### 1.2 Run the database migration
1. In your Supabase project, go to **SQL Editor**
2. Open the file `supabase/migrations/001_initial_schema.sql` from this project
3. Paste the entire contents into the SQL Editor and click **Run**
4. You should see success messages for all tables, functions, and triggers

### 1.3 Create storage buckets
In Supabase → **Storage** → New bucket:

**Bucket 1: `kitchen-photos`**
- Name: `kitchen-photos`
- Public: **OFF** (private)

**Bucket 2: `meal-images`**
- Name: `meal-images`
- Public: **ON**

Then set storage policies in SQL Editor:
```sql
-- kitchen-photos: users own their photos; admins can read all
CREATE POLICY "users_own_kitchen_photos_storage"
  ON storage.objects FOR ALL
  USING (bucket_id = 'kitchen-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "admins_read_kitchen_photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'kitchen-photos' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ));

-- meal-images: public read, admin write
CREATE POLICY "public_read_meal_images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'meal-images');

CREATE POLICY "admins_write_meal_images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'meal-images' AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  ));
```

### 1.4 Get your API keys
In Supabase → **Project Settings** → **API**:
- Copy **Project URL** (e.g. `https://abcdefgh.supabase.co`)
- Copy **anon public** key

### 1.5 Create the admin account
1. In Supabase → **Authentication** → **Users** → **Add user**
2. Create a user with your admin email and password
3. After creating it, go to **SQL Editor** and run:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin-email@example.com';
   UPDATE public.profiles SET onboarding_completed = true, consent_given = true WHERE email = 'your-admin-email@example.com';
   ```

---

## Step 2 — Local development

```powershell
# Navigate to the project
cd C:\Users\diego\Projects\foodflow

# Install dependencies
npm install

# Create your environment file
copy .env.example .env
# Edit .env and fill in your Supabase URL and anon key

# Start the dev server
npm run dev
```

The app opens at http://localhost:5173

---

## Step 3 — Deploy to Vercel (recommended)

### 3.1 Push to GitHub
```powershell
cd C:\Users\diego\Projects\foodflow
git init
git add .
git commit -m "Initial FoodFlow MVP"
# Create a repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/foodflow.git
git push -u origin main
```

### 3.2 Deploy on Vercel
1. Go to https://vercel.com → New Project → Import your GitHub repo
2. Framework: **Vite**
3. Add environment variables:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon key
4. Click **Deploy**

Your app will be live at `https://your-project.vercel.app`

### 3.3 Add Supabase allowed redirect URLs
In Supabase → **Authentication** → **URL Configuration**:
- Site URL: `https://your-project.vercel.app`
- Redirect URLs: `https://your-project.vercel.app/**`

---

## Step 4 — PWA icons

The current icon is an SVG placeholder. For best results on iOS and Android:
1. Create a 512×512 PNG icon and save it as `public/icons/icon-512.png`
2. Create a 192×192 PNG version as `public/icons/icon-192.png`
3. Run `npm run build` and redeploy

You can generate icons from the SVG using https://realfavicongenerator.net

---

## Step 5 — Install on mobile

### iPhone (iOS Safari)
1. Open the app URL in Safari
2. Tap the **Share** button (box with arrow)
3. Tap **Add to Home Screen**
4. Tap **Add**

### Android (Chrome)
1. Open the app URL in Chrome
2. Tap the **⋮** menu → **Add to Home Screen** (or a banner may appear automatically)

---

## Testing the complete workflow

Create two customer accounts and one admin account, then verify:

1. ✅ Customer registers → sees onboarding → reaches home screen
2. ✅ Customer uploads kitchen photo → admin sees it in Requests
3. ✅ Admin processes photo → adds ingredients → customer sees inventory updated
4. ✅ Customer submits Cook Tonight request → admin sees it
5. ✅ Admin creates 1–3 meal recommendations → customer receives notification
6. ✅ Customer views, selects, and marks a meal as cooked
7. ✅ Missing ingredients appear in shopping list
8. ✅ Customer completes shopping trip
9. ✅ All actions appear in Analytics dashboard
10. ✅ CSV export works
11. ✅ Customer A cannot see Customer B's data (test with two separate accounts)
12. ✅ App can be installed on iOS and Android

---

## Security notes

- Row-level security is enforced at the database level — customers can only access their own rows
- Administrators are identified by the `role = 'admin'` field in `public.profiles`
- Users cannot self-assign admin role (no INSERT/UPDATE on profiles.role for non-admins)
- Kitchen photos are stored privately and only accessible via signed URLs
- All file uploads are validated for type (images only) and size (10 MB limit)

---

## Troubleshooting

**"Missing Supabase environment variables"** — Create `.env` from `.env.example` and fill in your keys.

**Users can't sign in after registering** — Check Supabase Auth settings and ensure email confirmation is either disabled (for testing) or the user confirmed their email.

**Admin sees no requests** — Verify the admin user has `role = 'admin'` in the `profiles` table.

**Photos not uploading** — Verify the `kitchen-photos` storage bucket exists and storage RLS policies are set.
