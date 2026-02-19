# 🧠 AMS System Explained — How Everything Works

> All the "how" and "what if" questions answered in plain language.

---

## 1. What is a PWA?

**PWA = Progressive Web App.** It's just a website that *behaves like a mobile app*.

### Normal Website vs PWA

| Feature | Normal Website | PWA (What we built) |
|---------|---------------|---------------------|
| Open how? | Type URL in browser | Tap icon on home screen (like an app) |
| Works offline? | ❌ No | ✅ Yes — caches data locally |
| Can use camera? | ✅ Yes | ✅ Yes |
| Needs App Store? | No | **No** — install from browser |
| Needs download? | No | No (tiny cache, ~1MB) |
| Updates? | Always latest | Auto-updates when online |

### How it works for our scanner:

```
Guard opens phone → Taps "AMS Scanner" icon on home screen
→ App opens full screen (looks like a real app)
→ Camera starts → Scan QR → Done
```

### Why PWA instead of a "real" app?

| Concern | Answer |
|---------|--------|
| *"Why not make an Android app?"* | A real app needs Google Play approval, takes weeks, costs $25/year for Play Store. PWA works instantly. |
| *"Can the guard install it?"* | Yes — open URL in Chrome → tap "Add to Home Screen" → done in 10 seconds |
| *"Does it look like an app?"* | Yes — full screen, no browser toolbar, has its own icon |
| *"What about iPhone?"* | Works on iPhone Safari too. Same process. |

**In simple terms:** Our scanner IS an app. It just installs from a URL instead of the Play Store. That's a PWA.

---

## 2. How Do Multiple Schools Use the Same System?

This is called **multi-tenancy** — one system, many schools, data stays separate.

### The Architecture

```
School A (Karachi)  ──┐
School B (Lahore)   ──┤──► Same N8N Webhook ──► Same Supabase Database
School C (Islamabad)──┘
```

### How data stays separate

Every school gets its **own unique API key** when we onboard them:

```
School A: api_key = "a1b2c3d4..."
School B: api_key = "e5f6g7h8..."
School C: api_key = "i9j0k1l2..."
```

When School A's guard scans a student:

```
1. Scanner sends: { student_id: "STU-001", api_key: "a1b2c3d4..." }
2. N8N checks: Which school has api_key "a1b2c3d4..."? → School A
3. N8N looks up: Is STU-001 a student of School A? (not School B, not School C)
4. Logs attendance under School A only
```

### Data isolation in the database

```sql
-- Every table has a school_id column:

students table:
| id | student_id | name       | school_id        |
|----|-----------|------------|------------------|
| 1  | STU-001   | Ahmed Khan | school_a_uuid    |
| 2  | STU-001   | Ali Raza   | school_b_uuid    |   ← Same student_id, different school!

attendance table:
| student_id | date       | school_id        |
|-----------|------------|------------------|
| 1         | 2026-02-19 | school_a_uuid    |   ← Only School A can see this
```

**School A can NEVER see School B's students or attendance.** The `school_id` filter is enforced at every step.

### What each school gets

| Resource | Shared or Separate? |
|---------|--------------------|
| N8N workflow | **Shared** — one workflow handles all schools |
| Supabase database | **Shared** — but data filtered by school_id |
| Scanner PWA code | **Shared** — same app for all schools |
| API Key | **Separate** — unique per school |
| Student data | **Separate** — isolated by school_id |
| Attendance records | **Separate** — isolated by school_id |

---

## 3. Can the System Handle Peak Load? (The 8 AM Question)

### The Problem

> All schools start at roughly the same time (7:30–8:30 AM). Can our system handle 200+ schools scanning simultaneously?

### Let's do the math

```
200 schools × 300 students each = 60,000 scans
All within a 60-minute window (7:30–8:30 AM)
= 60,000 scans / 60 minutes = 1,000 scans per minute
= ~17 scans per second at peak
```

### Can our current stack handle this?

| Component | Can it handle 17 scans/sec? | Bottleneck? |
|-----------|---------------------------|-------------|
| **Scanner PWA** | ✅ Yes — runs on each school's own phone, no shared load | No |
| **N8N Cloud (free)** | ⚠️ Maybe not — free tier has execution limits (~5 workflows/sec) | **YES** |
| **Supabase (free)** | ⚠️ Maybe not — free tier has connection limits (max ~20 concurrent) | **YES** |

### Solution at each scale

#### 🟢 Stage 1: 1–20 Schools (Current — No changes needed)

```
20 schools × 300 students = 6,000 scans in 60 min
= 100 scans/min = ~2 scans/sec
```

**N8N cloud free tier + Supabase free tier = totally fine.** No changes needed.

#### 🟡 Stage 2: 20–100 Schools (Small upgrade needed)

```
100 schools × 300 students = 30,000 scans in 60 min
= 500 scans/min = ~8 scans/sec
```

**What to upgrade:**
| Component | Upgrade | Monthly Cost |
|-----------|---------|-------------|
| N8N | Self-host on a VPS (Hetzner/DigitalOcean) | ~PKR 3,000/mo ($10 VPS) |
| Supabase | Stay on free tier but add connection pooling | PKR 0 |

#### 🔴 Stage 3: 100–500+ Schools (Proper infrastructure)

```
500 schools × 300 students = 150,000 scans in 60 min
= 2,500 scans/min = ~42 scans/sec
```

**What to upgrade:**
| Component | Upgrade | Monthly Cost |
|-----------|---------|-------------|
| N8N | Self-host on dedicated server with queue workers | ~PKR 8,000/mo |
| Supabase | Paid plan OR self-host PostgreSQL | ~PKR 5,000–8,000/mo |
| Add a queue | Redis/BullMQ to handle burst traffic | Included in server |

**How the queue works:**

```
                   Without Queue (current):
Scanner → N8N → Supabase → Response  (if Supabase is slow, everything waits)

                   With Queue (at scale):
Scanner → N8N → Quick "received" response → Queue → Worker → Supabase
                    ↑                                         ↓
              Guard sees ✅ instantly           Attendance logged 1-2 sec later
```

The guard gets instant feedback. The actual database write happens asynchronously. This means even if 50 scans arrive in the same second, they queue up and process without crashing.

---

## 4. Other Important Questions

### 🔌 What if the internet goes down at a school?

**Already handled.** Our PWA has offline mode:

```
Internet dies → Scans saved to phone's IndexedDB (local storage)
                → Guard keeps scanning normally
Internet returns → PWA automatically syncs all queued scans to server
```

The guard doesn't even notice the internet was down.

### 🔒 Can School A hack into School B's data?

**No.** Here's why:

1. API keys are unique and randomly generated (64-char hex — impossible to guess)
2. Every database query filters by `school_id`
3. Even if someone intercepts School A's API key, they can only see School A's data
4. Supabase has Row Level Security (RLS) as an additional layer

### 📱 What if the school's phone breaks?

**No data loss.** Attendance is stored in the cloud (Supabase), not on the phone.

```
Phone breaks → Buy any new phone → Open PWA URL → Enter API key → Done
```

All historical data is intact. The phone is just a scanner — it doesn't store anything permanently.

### 💰 What if Supabase free tier runs out?

Supabase free tier limits:

| Resource | Free Limit | When we hit it |
|----------|-----------|---------------|
| Database size | 500 MB | ~50 schools, 2 years of data |
| API requests | 500K/month | ~80 schools |
| File storage | 1 GB | Not using this |

**When we outgrow free tier:**
- Option 1: Supabase Pro plan ($25/month = ~PKR 7,000) — easy upgrade
- Option 2: Self-host PostgreSQL on a VPS — cheaper at scale

### ⏰ What about N8N execution limits?

N8N cloud free tier gives you limited executions. At scale:

| Scale | Solution | Cost |
|-------|----------|------|
| 1–20 schools | N8N cloud free | PKR 0 |
| 20–50 schools | N8N cloud Starter plan | ~PKR 5,500/mo ($20) |
| 50+ schools | Self-host N8N on VPS | ~PKR 3,000/mo (one-time setup) |

Self-hosting N8N means **unlimited executions** — you only pay for the server.

### 🏫 How do we onboard a new school?

The process for adding a new school:

```
1. Add school to Supabase `schools` table (name, address, api_key)       ← 1 min
2. Upload student list to `students` table (CSV import in Supabase)      ← 5 min
3. Generate + print QR code ID cards                                      ← 1 hour
4. Install PWA on school's phone (open URL, add to home screen)          ← 2 min
5. Enter API key in the PWA setup screen                                 ← 1 min
6. Train the guard (show how to scan)                                     ← 10 min
```

**Total time: ~1.5 hours per school.** Can be done remotely except for step 3 and 6.

### 📊 How do reports work for each school?

Each school only sees their own data:

```
Admin opens Supabase → Filters by their school_id →
  - Today's attendance count
  - Absent students list
  - Late students list
  - Monthly attendance percentage
```

In v2, we build a proper dashboard that auto-filters by school.

### 🔄 What if two guards scan the same student?

**Already handled.** Database has a `UNIQUE(student_id, date)` constraint:

```
Guard 1 scans Ahmed at 8:00 AM → ✅ "Present"
Guard 2 scans Ahmed at 8:05 AM → ⚠️ "Already Marked"
```

No duplicates, ever. Even if the code logic somehow fails, the database rejects the duplicate.

---

## 5. Infrastructure Cost Roadmap

| Schools | Monthly Infra Cost | Monthly Revenue | Profit Margin |
|---------|-------------------|-----------------|---------------|
| 1–20 | **PKR 0** (all free tiers) | PKR 0–60K | 100% |
| 20–50 | **~PKR 3,000** (VPS for N8N) | PKR 60K–150K | 97% |
| 50–100 | **~PKR 8,000** (N8N + Supabase Pro) | PKR 150K–300K | 97% |
| 100–500 | **~PKR 20,000** (dedicated servers) | PKR 300K–1.5M | 98% |

> **The beauty:** Infrastructure costs grow very slowly compared to revenue. Software has near-infinite margins.

---

## Summary — TL;DR

| Question | Answer |
|----------|--------|
| What is PWA? | A website that works like a mobile app — installed from browser, works offline |
| Multiple schools same system? | Yes — each school gets a unique API key, data isolated by school_id |
| Can it handle peak 8 AM traffic? | Up to 20 schools = yes on free tier. Beyond that, self-host N8N on a $10 VPS |
| Internet goes down? | Offline mode — scans queue locally, sync when back online |
| School can see other school's data? | No — every query filtered by school_id + API key |
| Phone breaks? | No data loss — just set up any new phone in 5 minutes |
| Free tiers run out? | Upgrade to VPS (~PKR 3K/mo) or paid plans — trivial cost vs revenue |
