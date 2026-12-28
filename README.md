# starlight-landing-page

Dynamic full-stack repository for **Starlight Displays** — powered by **Supabase + Postgres** with a modular public website (`frontend/`), admin dashboard (`admin/`), and Node.js/Express API (`backend/`).

## Folder Structure

```text
.
├── frontend/                   # Public Starlight Displays website
│   ├── index.html              # Generated entry point (works via file:// or HTTP)
│   ├── build.ps1               # Rebuilds frontend/index.html from frontend/sections/*.html
│   ├── assets/                 # Logos, product/industry photos, and world map SVG
│   ├── sections/               # 10 standalone HTML partials
│   ├── css/                    # colors.css, typography.css, base.css, section CSS
│   └── js/                     # UI modules (enquiry form submits to /api/enquiries)
│
├── admin/                      # Admin panel (Supabase Auth + CRUD UI)
│   ├── index.html              # Login, Dashboard, Products, Reviews, Gallery, Enquiries
│   ├── css/admin.css           # Reuses frontend color & typography tokens
│   └── js/admin.js             # Connected to backend /api/* endpoints
│
├── backend/                    # Node.js/Express + Supabase API
│   ├── package.json
│   ├── .env.example
│   ├── supabase/
│   │   ├── schema.sql          # Tables, RLS policies, admin_users & starlight-media bucket
│   │   └── seed.sql            # Optional initial products, clients & hero/industry rows
│   └── src/
│       ├── server.js
│       ├── config/
│       │   ├── env.js
│       │   └── supabase.js
│       ├── middleware/
│       │   ├── auth.middleware.js   # Verifies Supabase JWT + admin_users allowlist
│       │   └── upload.middleware.js # PNG/JPEG/WebP, max 5 MB -> Supabase Storage
│       ├── controllers/        # auth, products, reviews, gallery, enquiries
│       └── routes/             # index, auth, products, reviews, gallery, enquiries
│
└── shared/
    └── constants.js            # Shared API paths, categories & statuses
```

## Supabase + Postgres Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run:
   - [`backend/supabase/schema.sql`](backend/supabase/schema.sql) — creates `admin_users`, `products`, `reviews`, `gallery_items`, `enquiries`, RLS policies, and the `starlight-media` Storage bucket.
   - [`backend/supabase/seed.sql`](backend/supabase/seed.sql) *(optional)* — inserts the initial 8 products, 13 client slots, and hero/industry media rows.
3. Create your first admin account in **Authentication → Users → Add user**, then grant admin rights in SQL Editor:

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'admin@starlightdisplays.in'
   on conflict (user_id) do nothing;
   ```

4. Copy `backend/.env.example` to `backend/.env` and fill in your **Project Settings → API** credentials:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(backend only — never expose in `frontend/` or `admin/`)*
5. Install & run the backend locally:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

6. Verify health endpoint: `http://localhost:5000/health` (check `"supabaseConfigured": true`).

## Editing the Public Website

- **Styles & Theme:** Edit `frontend/css/colors.css`, `frontend/css/typography.css`, or any section stylesheet.
- **Scripts:** Edit files inside `frontend/js/`.
- **HTML Sections:** Edit `frontend/sections/*.html`, then rebuild:

  ```powershell
  powershell -ExecutionPolicy Bypass -File frontend\build.ps1
  ```

## Deployment Note

- **Vercel (Public Site):** Set **Project Settings → General → Root Directory** to `frontend`.
- **Backend API:** Deploy `backend/` to Render, Railway, or a VPS with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CORS_ORIGINS` set as environment variables.
