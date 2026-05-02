# PWA Test App

A very small Next.js App Router PWA that saves messages to Supabase and sends Web Push notifications from an admin page.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Add environment variables to `.env.local` using `.env.example` as the template.

3. Run the app:

```bash
npm run dev
```

4. Open `http://localhost:3000`.

## Supabase SQL

Run this in the Supabase SQL editor:

```sql
create extension if not exists "pgcrypto";

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_created_at_idx
  on public.messages (created_at desc);

create index if not exists push_subscriptions_created_at_idx
  on public.push_subscriptions (created_at desc);

alter table public.messages enable row level security;
alter table public.push_subscriptions enable row level security;
```

The app uses `SUPABASE_SERVICE_ROLE_KEY` only from server-side API routes, so no public table policies are required for this simple test app.

## Vercel Environment Variables

Add these exact variables in your Vercel project settings:

```text
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:you@example.com
ADMIN_PASSWORD=choose-a-strong-admin-password
```

Generate VAPID keys with:

```bash
npx web-push generate-vapid-keys
```

## iPhone Notes

Web Push on iPhone requires iOS 16.4 or newer. The user must open the site in Safari, add it to the Home Screen, launch the installed Home Screen app, then tap `Enable Notifications`. The notification permission prompt must come from that tap, which is how this app requests it.
