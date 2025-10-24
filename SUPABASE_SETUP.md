# Supabase Setup Guide for AdReward Hub / ID Cards Shop

This guide will help you set up Supabase for your AdReward Hub website.

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - **Name**: AdReward Hub
   - **Database Password**: Choose a strong password
   - **Region**: Choose the closest region to your users
6. Click "Create new project"

## 2. Get Your Project Credentials

1. In your Supabase dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (looks like: `https://your-project-id.supabase.co`)
   - **Anon public key** (starts with `eyJ...`)

## 3. Update Your Website Configuration

1. Open `script.js`
2. Replace the placeholder values:

```javascript
// Replace these with your actual Supabase credentials
const SUPABASE_URL = 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key-here';
```

## 4. Create Database Tables (AdReward)

In your Supabase dashboard, go to **SQL Editor** and run the following SQL commands:

### Create user_profiles table:
```sql
CREATE TABLE user_profiles (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    points INTEGER DEFAULT 0,
    ads_watched INTEGER DEFAULT 0,
    next_bonus_ad INTEGER DEFAULT 10,
    math_problems_solved INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create unique index on user_id
CREATE UNIQUE INDEX user_profiles_user_id_idx ON user_profiles(user_id);

-- Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Create policy for users to only see their own data
CREATE POLICY "Users can view own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);
```

### Create ads table:
```sql
CREATE TABLE ads (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    url TEXT NOT NULL,
    points INTEGER DEFAULT 1,
    duration INTEGER DEFAULT 30,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    views INTEGER DEFAULT 0,
    code TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access to active ads
CREATE POLICY "Anyone can view active ads" ON ads
    FOR SELECT USING (status = 'active');

-- Create policy for authenticated users to update view counts
CREATE POLICY "Authenticated users can update ad views" ON ads
    FOR UPDATE USING (auth.role() = 'authenticated');
```

### Create ad_views table (for tracking individual ad views):
```sql
CREATE TABLE ad_views (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    ad_id INTEGER REFERENCES ads(id) ON DELETE CASCADE,
    viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    points_earned INTEGER DEFAULT 1
);

-- Enable Row Level Security
ALTER TABLE ad_views ENABLE ROW LEVEL SECURITY;

-- Create policy for users to insert their own ad views
CREATE POLICY "Users can insert own ad views" ON ad_views
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create policy for users to view their own ad views
CREATE POLICY "Users can view own ad views" ON ad_views
    FOR SELECT USING (auth.uid() = user_id);
```

## 4b. Create Ecommerce Tables (Products + Orders)

Run this in the SQL Editor to add ecommerce support:

```sql
-- Products
create table if not exists products (
  id bigserial primary key,
  title text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  status text not null default 'active' check (status in ('active','inactive')),
  image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table products enable row level security;

create policy if not exists "Public can read active products" on products
  for select using (status = 'active');

-- Demo-only: allow managing products from client (remove in production)
create policy if not exists "Public can insert products (demo)" on products
  for insert to anon with check (true);
create policy if not exists "Public can update products (demo)" on products
  for update to anon using (true);
create policy if not exists "Public can delete products (demo)" on products
  for delete to anon using (true);

-- Orders
create table if not exists orders (
  id bigserial primary key,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping_address text not null,
  status text not null default 'pending' check (status in ('pending','processing','shipped','delivered','cancelled')),
  items jsonb not null,
  total numeric(10,2) not null check (total >= 0),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table orders enable row level security;
create policy if not exists "Public can create orders" on orders for insert with check (true);
create policy if not exists "Public can read orders (demo)" on orders for select using (true);
create policy if not exists "Public can update orders (demo)" on orders for update using (true);
```

## 5. Storage Bucket for Product Images

Create a public bucket called `product-images` (Storage → Create bucket). For demo, set Public = Enabled. In production, keep private and serve signed URLs.

Add storage policies (SQL) so the site can upload/read images with the public anon key (demo-only):

```sql
-- Storage policies for product images (demo)
create policy if not exists "Public can read product images" on storage.objects
  for select to anon using (bucket_id = 'product-images');

create policy if not exists "Public can upload product images (demo)" on storage.objects
  for insert to anon with check (bucket_id = 'product-images');

create policy if not exists "Public can update product images (demo)" on storage.objects
  for update to anon using (bucket_id = 'product-images');

create policy if not exists "Public can delete product images (demo)" on storage.objects
  for delete to anon using (bucket_id = 'product-images');
```

## 5. Add Your First Ad

After setting up the database, you can add your first ad through the admin panel:

1. Go to `admin.html` in your browser
2. Login with your admin credentials
3. Click "Add New Ad" button
4. Fill in the ad details:
   - **Title**: Your ad title
   - **Category**: Choose from the dropdown
   - **Description**: Brief description of the ad
   - **URL**: The destination URL
   - **Points**: Points to award (1-10)
   - **Duration**: How long users must watch (5-300 seconds)
   - **Ad Code**: HTML/JavaScript code for the ad (optional)
   - **Status**: Set to "Active"

The system is now ready to use with real-time data synchronization!

## 6. Admin Panel Access

The admin panel uses a simple local authentication system (not Supabase auth):

**Default Admin Credentials:**
- **Email**: `admin@idcards.shop`
- **Password**: `admin123`

**To access the admin panel:**
1. Go to `admin.html` in your browser
2. Enter the credentials above
3. You'll have full access to manage ads and view analytics

**Security Note:**
- In production, change these credentials in `admin.js`
- Consider implementing more secure authentication
- The admin panel is separate from user authentication

## 7. Configure User Authentication

1. In your Supabase dashboard, go to **Authentication** → **Settings**
2. Configure the following:
   - **Site URL**: Your website URL (e.g., `http://localhost:3000` for development)
   - **Redirect URLs**: Add your website URL
   - **Email Templates**: Customize if needed

## 8. Test Your Setup

1. Open your website
2. Add a product in `admin.html` (optional: upload an image)
3. Open storefront and add to cart
4. Place order from the cart drawer
5. Update order status in admin Orders tab

## 9. Admin Panel Features

The admin panel provides:

1. **Dashboard Overview** - View total ads, views, points, and users
2. **Ad Management** - Create, edit, delete, and manage ads
3. **Analytics** - View performance metrics and user statistics
4. **Real-time Updates** - All changes sync with the database immediately
5. **Search & Filter** - Find and organize ads easily

## Troubleshooting

### Common Issues:

1. **CORS Errors**: Make sure your site URL is added to the allowed origins in Supabase
2. **Authentication Issues**: Check that email confirmation is properly configured
3. **Database Errors**: Verify that all tables and policies are created correctly
4. **API Key Issues**: Double-check that you're using the correct anon key

### Getting Help:

- Check the [Supabase Documentation](https://supabase.com/docs)
- Visit the [Supabase Community](https://github.com/supabase/supabase/discussions)
- Review the browser console for error messages

## Security Notes

- The anon key is safe to use in client-side code
- Row Level Security (RLS) policies protect your data
- Users can only access their own data
- Ads are publicly readable but only authenticated users can update view counts

Your AdReward Hub is now ready to use with Supabase! 🎉
