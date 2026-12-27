AURORA ROULETTE — STARTER PROJECT

This is a virtual-credit demo only. No real-money deposits, withdrawals, or cash-out.
New users receive 100,000 virtual credits.

FILES
- index.html, style.css, app.js: website
- schema.sql: Supabase database setup

IMPORTANT SETUP
1. In Supabase SQL Editor, run schema.sql.
2. In Supabase Authentication settings, disable email confirmation for this username/password demo.
3. Copy the Supabase Project URL and Publishable key separately into app.js:
   SUPABASE_URL = "https://YOUR-PROJECT.supabase.co"
   SUPABASE_PUBLISHABLE_KEY = "sb_publishable_..."
4. Never use a secret/service_role key in app.js or any browser code.
5. Deploy the folder contents to a static host such as Cloudflare Pages.

USERNAME LOGIN NOTE
The app maps usernames to an internal placeholder email ending in @aurora-user.invalid.
Users must choose unique usernames. This is a simple demo login pattern.

ADMIN
The first account is not automatically an admin. To make your own account admin,
sign up, find your user UUID in Supabase Authentication, then run:
update public.profiles set is_admin = true where id = 'YOUR-USER-UUID';
Do not expose database secret keys.
