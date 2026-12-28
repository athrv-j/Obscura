# OBSCURA Supabase Setup

## 1. Apply the Schema Migration

Open your Supabase project's **SQL Editor** and execute:

- `supabase/migrations/0001_initial_schema.sql`

This creates:
- `profiles` (auto-provisioned from `auth.users` via `handle_new_user()` trigger)
- `projects`
- `project_briefs`
- `brief_versions` (immutable snapshots)
- `decisions`
- `project_history` (append-only timeline)

And enables strict **Row Level Security (RLS)** on every table so users can only access their own records.

## 2. Configure Auth Redirect URLs

In **Authentication → URL Configuration**:
- Site URL: `http://localhost:5173` (or your Vercel production URL)
- Redirect URLs:
  - `http://localhost:5173/reset-password`
  - `http://localhost:5173/login`

## 3. Environment Variables

Copy `.env.example` to `.env` in both `frontend/` and `backend/`.
Never place `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env`.
