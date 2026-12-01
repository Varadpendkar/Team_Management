# BrandPulse Tracker

**BrandPulse Tracker** is a multi-user team productivity tool (Notion + task tracker + knowledge base + OKR planner) purpose-built for a 5–15 person team.

---

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router), TypeScript
- **Styling**: Tailwind CSS (Dark theme default: background `#0C0D0E`, text `#F4F4F5`, flat design, muted teal/amber/violet accents)
- **Database & Auth**: Supabase (Postgres + Auth + Realtime + Row Level Security)
- **Client State**: Zustand (domain-separated stores: `taskStore`, `goalStore`, `resourceStore`, `authStore`, `analyticsStore`, `meetingStore`, `uiStore`, `activityStore`)
- **Analytics**: Recharts
- **Knowledge Graph**: Canvas-based 2D force-directed interactive graph

---

## 📁 Database Schema & Numbered Migrations

All database schemas, RLS policies, automated triggers, and RPC functions are organized as numbered SQL migration files under `/migrations`:

1. [`migrations/001_initial_schema.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/001_initial_schema.sql): Creates all 11 tables (`teams`, `team_members`, `projects`, `goals`, `tasks`, `resources`, `resource_links`, `meetings`, `action_items`, `focus_sessions`, `activity_log`) with foreign keys, constraints, and indexes.
2. [`migrations/002_rls_policies.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/002_rls_policies.sql): Enables Row Level Security on **every single table** with security-definer helper functions `is_team_member(team_id)` and `get_team_role(team_id)`. Role hierarchy:
   - `admin`: Full control, invite/remove teammates, role reassignment, and project deletion.
   - `member`: Create and update team and assigned items.
   - `client_viewer`: Read-only access.
3. [`migrations/003_activity_triggers.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/003_activity_triggers.sql): Database triggers that automatically record audit logs into `activity_log` upon INSERT and UPDATE of tasks, goals, and resources.
4. [`migrations/004_auth_and_realtime.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/004_auth_and_realtime.sql): Public `profiles` table, automated `on_auth_user_created` trigger for bootstrap admin onboarding & invite linking, and `supabase_realtime` publications for live sync.
5. [`migrations/005_rpc_helpers.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/005_rpc_helpers.sql): `invite_teammate` RPC and `sync_goal_progress` RPC.

---

## 🚀 Setup Guide

### 1. Environment Variable Setup

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> **Security Note**: Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` to browser client files. The app only accesses the service role key in server-side handlers.

### 2. How to Run Migrations on Supabase

1. Open your [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to your project, then open **SQL Editor** from the left navigation bar.
3. Run the migration files in order (001 through 005):
   - Paste and run [`001_initial_schema.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/001_initial_schema.sql)
   - Paste and run [`002_rls_policies.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/002_rls_policies.sql)
   - Paste and run [`003_activity_triggers.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/003_activity_triggers.sql)
   - Paste and run [`004_auth_and_realtime.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/004_auth_and_realtime.sql)
   - Paste and run [`005_rpc_helpers.sql`](file:///Users/varadpendkar/Documents/thebrandpulse_team_webapp/migrations/005_rpc_helpers.sql)
4. Confirm tables and policies under **Authentication** -> **Policies** and **Database** -> **Tables**.

### 3. How to Create a New Team as the First Admin User

1. Start the application:
   ```bash
   npm run dev
   ```
2. Navigate to `http://localhost:3000/auth`.
3. Sign up with your email and password or click **Continue with Google**.
4. The migration trigger `on_auth_user_created` detects that the `teams` table has 0 rows:
   - It automatically generates the initial team (`BrandPulse Core`).
   - It inserts you into `team_members` with `role = 'admin'` and `status = 'active'`.
   - It initializes an active kickoff project (`Brand Strategy & Identity`).
5. You are immediately redirected to the Dashboard with full administrative privileges.

### 4. How Teammates are Invited and Joined

- An admin goes to **Team & Roles** (`/settings`) and clicks **Invite Teammate**.
- The admin enters the colleague's email address and specifies their role (`member` or `client_viewer`).
- A row is inserted in `team_members` with `status = 'pending'`.
- When the invited user signs up via Google OAuth or Email/Password matching that email, their auth account is automatically linked to that pending row and flipped to `status = 'active'`.
- Anyone signing up without an invite sees the polite **Access Restricted: Ask your admin for an invite** screen and cannot access workspace data due to RLS.

---

## 🔐 Confirming Row Level Security (RLS)

Every table has RLS explicitly enabled:
- `teams`: Viewable only by active team members (`is_team_member(id)`).
- `team_members`: Viewable by teammates; updatable/removable only by team admins.
- `projects`: Isolated by `team_id`.
- `goals`: Isolated by `team_id`.
- `tasks`: Accessible only via project join (`projects.team_id`).
- `resources`: Isolated by `team_id`.
- `resource_links`: Isolated by join to `resources.team_id`.
- `meetings`: Isolated by `team_id`.
- `action_items`: Isolated by join to `meetings.team_id`.
- `focus_sessions`: Isolated by user or teammates in the same team.
- `activity_log`: Isolated by `team_id`, populated by database triggers.

---

## ⚡ Running the App Locally

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```
