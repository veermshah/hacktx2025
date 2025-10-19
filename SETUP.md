# Tuner - Setup Instructions

## 🎯 What's Been Set Up

### ✅ Authentication System

-   Email/password authentication
-   OAuth support (Google & GitHub)
-   Protected routes with middleware
-   Server-side and client-side Supabase clients

### ✅ Pages Created

-   `/login` - Sign in page with email and OAuth
-   `/signup` - Registration page
-   `/dashboard` - Protected dashboard showing user's trading rules
-   `/auth/callback` - OAuth callback handler

### ✅ Database Schema

-   `rules` table with Row Level Security (RLS)
-   User can only access their own rules

---

## 🚀 Setup Instructions

### 1. Set up the Database

Go to your Supabase project dashboard:
**https://jtzoprtqyihyqybqkakx.supabase.co**

1. Click on **SQL Editor** in the left sidebar
2. Click **New Query**
3. Copy and paste the contents of `supabase-schema.sql`
4. Click **Run** to execute the SQL

This will create:

-   The `rules` table
-   Indexes for performance
-   Row Level Security policies
-   Proper permissions

### 2. Configure OAuth Providers (Optional)

If you want to use Google/GitHub OAuth:

#### For Google OAuth:

1. Go to Supabase Dashboard → Authentication → Providers
2. Enable Google provider
3. Add your Google OAuth credentials

#### For GitHub OAuth:

1. Go to Supabase Dashboard → Authentication → Providers
2. Enable GitHub provider
3. Add your GitHub OAuth credentials

### 3. Configure Email Authentication

1. Go to Supabase Dashboard → Authentication → Settings
2. Under **Auth Providers**, make sure **Email** is enabled
3. Configure email templates if desired

### 4. Start the Development Server

```bash
npm run dev
```

Visit **http://localhost:3000**

---

## 📁 Project Structure

```
src/
├── app/
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts          # OAuth callback handler
│   ├── dashboard/
│   │   ├── page.tsx              # Dashboard (server component)
│   │   └── DashboardClient.tsx   # Dashboard UI (client component)
│   ├── login/
│   │   └── page.tsx              # Login page
│   ├── signup/
│   │   └── page.tsx              # Signup page
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   └── Navbar.tsx                # Updated with auth links
├── lib/
│   ├── supabase.ts               # Original client (still works)
│   ├── supabase-client.ts        # Browser client for SSR
│   └── supabase-server.ts        # Server client for SSR
└── middleware.ts                 # Route protection
```

---

## 🔐 Protected Routes

The middleware automatically:

-   Redirects unauthenticated users from `/dashboard` to `/login`
-   Redirects authenticated users from `/login` and `/signup` to `/dashboard`

---

## 🎨 Features

### Dashboard

-   View all your trading rules
-   Create demo rules (click "Create Demo Rule")
-   See stats (total rules, active, inactive)
-   Sign out functionality

### Authentication

-   Email/password login and signup
-   OAuth login (Google, GitHub)
-   Email confirmation for new signups
-   Secure session management

---

## 📊 Database Schema

### `rules` Table

| Column       | Type      | Description                              |
| ------------ | --------- | ---------------------------------------- |
| `id`         | UUID      | Primary key                              |
| `user_id`    | UUID      | Foreign key to auth.users                |
| `rule`       | JSONB     | Trading rule data (flexible JSON)        |
| `status`     | TEXT      | Rule status (e.g., 'active', 'inactive') |
| `created_at` | TIMESTAMP | Creation timestamp                       |

**Example rule JSON:**

```json
{
    "condition": "If RSI < 30",
    "action": "Buy",
    "parameters": {
        "indicator": "RSI",
        "threshold": 30,
        "action": "buy"
    }
}
```

---

## 🔄 Next Steps

1. **Run the SQL schema** in Supabase SQL Editor
2. **Test authentication** - Sign up and log in
3. **Create a demo rule** on the dashboard
4. **Build out natural language processing** for rule creation
5. **Add backtesting functionality**
6. **Connect to trading APIs**

---

## 🛠️ Development Tips

### Check if user is authenticated (Server Component):

```typescript
import { createClient } from "@/lib/supabase-server";

const supabase = await createClient();
const {
    data: { user },
} = await supabase.auth.getUser();
```

### Check if user is authenticated (Client Component):

```typescript
import { createClient } from "@/lib/supabase-client";

const supabase = createClient();
const {
    data: { user },
} = await supabase.auth.getUser();
```

### Query rules:

```typescript
const { data: rules } = await supabase
    .from("rules")
    .select("*")
    .order("created_at", { ascending: false });
```

---

## 🎉 You're All Set!

Your Tuner platform now has:

-   ✅ Full authentication system
-   ✅ Protected routes
-   ✅ Database schema with RLS
-   ✅ Dashboard to manage rules
-   ✅ Beautiful UI with TailwindCSS

Happy trading! 📈
