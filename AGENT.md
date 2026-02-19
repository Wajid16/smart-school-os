# AMS — Agent Context

> **Read this first.** This is the single source of truth for any AI working on this project.

## What This Is

**Automated Attendance Management System for Schools.** A school installs a scanner PWA on a phone/tablet at the gate. Guard scans student ID cards. Attendance is logged. Parents get notified.

## Architecture (v1)

```
Scanner PWA (school device) ──► N8N Webhook ──► Supabase (PostgreSQL)
```

| Component | Tech | Status |
|-----------|------|--------|
| **Scanner PWA** | HTML/JS + html5-qrcode | 🔲 Not started |
| **Backend** | N8N (self-hosted, running) | 🔲 Needs new workflow |
| **Database** | Supabase free tier | 🔲 Needs schema setup |
| **Admin UI** | Supabase Table Editor | ✅ Built-in (v1) |
| **QR Generator** | Python script | 🔲 Not started |
| **Notifications** | WhatsApp via Meta API | ⏸️ Deferred to v2 |

## Security Model

- QR code = just a student ID (e.g., `STU-001`). No crypto on the QR itself.
- **Scanner PWA sends an API key** in the `Authorization` header.
- N8N rejects any request without a valid API key.
- Only school-controlled devices have the API key.
- Guard at the gate verifies the physical student matches the card.

## Key Decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Database | Supabase (not Google Sheets) | Proper DB, ACID, free tier, no rate limits |
| Admin UI (v1) | Supabase Table Editor | Zero build effort, good enough for v1 |
| Notifications (v1) | Skip | Add in v2 using free Meta WhatsApp Business API |
| Scanner | School-controlled device only | Eliminates QR sharing/screenshot fraud |
| Offline | IndexedDB cache + sync queue | Works when internet drops at gate |

## Project Structure

```
AMS (schools)/
├── AGENT.md                  ← You are here
├── README.md                 ← Project overview
├── docs/
│   ├── architecture.md       ← Full production architecture
│   ├── edge-cases.md         ← All edge cases + solutions
│   └── archive/              ← Old v0 design docs (reference only)
├── src/
│   ├── scanner-pwa/          ← Gate scanner web app
│   └── qr-generator/        ← QR code generation script
├── n8n/
│   └── workflows/            ← N8N workflow JSON exports
├── supabase/
│   ├── schema.sql            ← Database schema
│   └── seed.sql              ← Test data
└── assets/
    └── qr-templates/         ← QR code assets
```

## Build Order

1. `supabase/schema.sql` — Create tables in Supabase
2. `n8n/workflows/` — New webhook with API key auth + Supabase
3. `src/scanner-pwa/` — Offline-first scanner PWA
4. `src/qr-generator/` — Batch QR code generation
5. Test end-to-end

## What NOT To Do

- Don't use Google Sheets as primary database
- Don't let students scan with their own phones
- Don't return HTML from the webhook (return JSON, PWA renders UI)
- Don't skip the API key check on the webhook
- Don't make QR codes with URLs (just plain student IDs)
