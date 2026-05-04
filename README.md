# KeyAuth SaaS — React Native (Expo)

A modern, dark-mode SaaS dashboard for mobile. **No custom backend** — auth is delegated to **KeyAuth**, realtime data to **Supabase**, and session persistence to **AsyncStorage**. Inspired by the Stripe / Vercel / Linear aesthetic.

> Designed to be developed entirely from a phone via [Expo Go](https://expo.dev/go).

---

## ✨ Features

- 🔐 **KeyAuth login system** — username/password, license-only, or registration flow.
- 📲 **Auto-login** with `AsyncStorage` session persistence + `keyauth.check()` validation.
- 👥 **Role gating** (user / admin) derived from your KeyAuth subscription label.
- 📊 **Dashboard** with live KPI cards, sparkline trend, and a realtime activity feed.
- 📈 **Stats screen** with mobile-optimised area + bar charts (Victory Native).
- ⚙️ **Admin UI** — user table with ban / unban actions, log viewer.
- 👤 **Profile** — masked license key, full account info, device fingerprint.
- 🌑 **Dark mode** by default with violet/cyan accents and gradient surfaces.
- ⚡ **Realtime** updates via Supabase channels (`postgres_changes`).
- 🧱 **Production-ready structure** with TypeScript, path aliases, and lint config.

---

## 📁 Project structure

```
keyauth-saas-app/
├── App.tsx                          # Root: providers + RootNavigator
├── index.js                         # Expo entry (registerRootComponent)
├── app.json                         # Expo config (dark mode, scheme, env)
├── package.json
├── tsconfig.json
├── babel.config.js
├── .env.example                     # Copy → .env and fill in your keys
├── supabase/
│   └── schema.sql                   # Run once in Supabase SQL editor
└── src/
    ├── api/
    │   ├── keyauth.ts               # KeyAuth 1.3 API client
    │   └── supabase.ts              # Supabase client + realtime helpers
    ├── components/                  # Card, Button, Input, Badge, charts...
    ├── context/
    │   ├── AuthContext.tsx          # KeyAuth-powered session state
    │   └── ThemeContext.tsx         # Design tokens
    ├── navigation/
    │   ├── RootNavigator.tsx        # Stack: Login ↔ Tabs
    │   └── TabNavigator.tsx         # Bottom tabs (Dashboard/Stats/Admin/Profile)
    ├── screens/                     # LoginScreen, DashboardScreen, StatsScreen,
    │                                #  AdminScreen, ProfileScreen, SplashScreen
    ├── theme/colors.ts              # Colors / radii / spacing / typography
    ├── types/index.ts               # Shared TS types
    └── utils/
        ├── device.ts                # HWID generation + license masking
        ├── format.ts                # Date / number formatters
        └── storage.ts               # Typed AsyncStorage wrapper
```

---

## 🚀 Step-by-Step Setup

### 1. Install Node + Expo CLI

```bash
node --version   # 18+ recommended (Expo SDK 51)
npm install -g expo
```

### 2. Clone & install

```bash
git clone https://github.com/<your-fork>/keyauth-saas-app.git
cd keyauth-saas-app
npm install
```

> Tip: on a phone you can run this entirely via [Termux](https://termux.dev/) or [Acode + Termux:API], or use [Snack](https://snack.expo.dev) for in-browser editing.

### 3. Set up KeyAuth

1. Create an application at <https://keyauth.cc/app/>.
2. From the dashboard, grab:
   - **Application name** (e.g. `MyApp`)
   - **Owner ID** (visible on your account page)
   - The **Application Version** you set in the dashboard (e.g. `1.0`)
3. Optional: create a **license** for testing.

### 4. Set up Supabase

1. Create a free project at <https://supabase.com>.
2. Open **Settings → API** and copy the **Project URL** and the **anon public** key.
3. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql) — this creates:
   - `app_stats`, `activity`, `users` tables
   - the `increment_stat` RPC
   - row-level-security policies (open for read; tighten for production)
   - seed data so the dashboard isn't empty
4. In **Database → Replication**, enable realtime on the three tables (or run the commented-out `ALTER PUBLICATION` statement at the bottom of the schema file).

### 5. Configure environment

```bash
cp .env.example .env
```

Fill in:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
EXPO_PUBLIC_KEYAUTH_NAME=MyApp
EXPO_PUBLIC_KEYAUTH_OWNERID=YourOwnerId
EXPO_PUBLIC_KEYAUTH_VERSION=1.0
EXPO_PUBLIC_KEYAUTH_API_VERSION=1.3
```

> **Note**: variables prefixed with `EXPO_PUBLIC_` are bundled into the client and visible to anyone with the APK/IPA. This is fine for the Supabase **anon** key (RLS protects your data) and for KeyAuth's name/ownerid. **Never** expose your KeyAuth seller key here.

### 6. Run on device

```bash
npx expo start
```

Scan the QR with **Expo Go** (Android/iOS) or press `a` / `i` to open the simulator.

To make it installable as a real app later, run `eas build` (no extra config required — `app.json` already declares the bundle/package identifiers).

---

## 🧠 How auth flows work

```
┌───────────────────────────────────────────────────────────────────┐
│  AuthProvider.bootstrap()                                          │
│  ├── keyauth.init()                  → returns sessionid           │
│  ├── AsyncStorage.getItem(authUser)  → cached AuthUser?            │
│  ├── AsyncStorage.getItem(session)   → cached sessionid?           │
│  └── keyauth.check()                 → validate cached session     │
│         ├── ok    → setUser(cached)                                │
│         └── fail  → wipe cache → LoginScreen                       │
│                                                                    │
│  loginWithLicense(key)                                             │
│  ├── keyauth.license(key, hwid)                                    │
│  ├── persist AuthUser + sessionid in AsyncStorage                  │
│  └── log activity to Supabase (best-effort)                        │
└───────────────────────────────────────────────────────────────────┘
```

The KeyAuth client lives at <ref_file file="src/api/keyauth.ts" /> and is a thin wrapper around the documented [KeyAuth 1.3 API](https://docs.keyauth.cc/api/). Each call goes through a single POST to `https://keyauth.win/api/1.3/` with form-encoded body.

Roles are resolved from the `subscription` label returned by KeyAuth — anything matching `admin / administrator / staff / owner` (case-insensitive) gets the `admin` role and unlocks the Admin tab.

---

## 🛡️ Production checklist

- [ ] Tighten Supabase RLS — the included policies allow anonymous reads on every table.
- [ ] Move `EXPO_PUBLIC_KEYAUTH_*` to a runtime config service if you don't want them in your bundle.
- [ ] Replace the placeholder PNGs in `assets/` with your real icon / splash artwork.
- [ ] Run `npx expo install --check` periodically to keep native versions aligned with the Expo SDK.
- [ ] Configure `eas.json` and run `eas build` for store submission.

---

## 🧰 Useful commands

| Command                | What it does                          |
|------------------------|----------------------------------------|
| `npm start`            | Start the Expo dev server              |
| `npm run android`      | Open on a connected Android device     |
| `npm run ios`          | Open in the iOS simulator              |
| `npm run web`          | Run the (limited) web build            |
| `npm run typecheck`    | `tsc --noEmit`                         |
| `npm run lint`         | ESLint over all `.ts/.tsx` files       |

---

## 📜 License

MIT — see [LICENSE](./LICENSE).
