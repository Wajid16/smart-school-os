# Production Architecture

> The scanner is the security. QR code is just a student ID.

## System Flow

```
┌──────────────────────────────────────────────────────────┐
│  📱 School Phone/Tablet (Gate)                           │
│  └── Scanner PWA (html5-qrcode + IndexedDB)             │
│       ├── Scans student QR badge                        │
│       ├── Shows instant feedback (✅/❌)                 │
│       └── Works offline (queues + syncs)                │
│            │                                             │
│            ▼   POST + Authorization: Bearer API_KEY      │
│  ⚙️ N8N Webhook                                         │
│       ├── Validates API key                             │
│       ├── Looks up student in Supabase                  │
│       ├── Checks duplicate (same student + today)       │
│       ├── Determines Present/Late                       │
│       ├── Logs attendance                               │
│       └── Returns JSON response                        │
│            │                                             │
│  🗄️ Supabase (PostgreSQL)                               │
│       ├── schools, students, attendance, config         │
│       └── UNIQUE(student_id, date) constraint           │
└──────────────────────────────────────────────────────────┘
```

## Components

| # | Component | Tech | Purpose |
|---|-----------|------|---------|
| 1 | Scanner PWA | HTML/JS/CSS + html5-qrcode | Camera scanning on school device |
| 2 | N8N Backend | N8N webhook (self-hosted) | Validation, logging, notifications |
| 3 | Database | Supabase free tier (PostgreSQL) | Students, attendance, config |
| 4 | Admin UI (v1) | Supabase Table Editor | Manage students, view records |
| 5 | QR Generator | Python script | Batch generate QR codes for ID cards |

## API Contract

### Scan Endpoint

```
POST /webhook/ams-attendance
Headers: Authorization: Bearer <SCHOOL_API_KEY>
Content-Type: application/json

Body:
{
  "student_id": "STU-001",
  "device_id": "gate-tablet-1",
  "scanned_at": "2026-02-19T08:45:00+05:00"
}

Response (200):
{
  "status": "success",           // or "already_marked", "unknown_student"
  "student": {
    "name": "Ahmed Khan",
    "class": "7-B",
    "roll_no": 15
  },
  "attendance": {
    "status": "present",         // or "late"
    "time": "08:45 AM"
  }
}

Response (401):
{ "error": "unauthorized" }
```

## Scanner PWA — Key Features

| Feature | Detail |
|---------|--------|
| Continuous scan mode | Scan → 3s feedback → auto-ready for next |
| Offline queue | Scans cached in IndexedDB, synced when online |
| Student photo display | Guard verifies face matches card |
| Sound feedback | Beep on success, buzz on error |
| Manual search fallback | Type student name/ID if QR is damaged |

## QR Code Format

The QR code encodes **just the student ID** as plain text:

```
STU-001
```

No URL. No signature. The security is in the scanner (API key), not the QR.

## Database Schema

See [../supabase/schema.sql](../supabase/schema.sql) for the full schema.

**Tables:** `schools`, `students`, `attendance`, `config`, `devices`

**Key constraint:** `UNIQUE(student_id, date)` on attendance — prevents duplicates at the database level even if N8N logic fails.

## Build Order

1. Deploy `supabase/schema.sql` to Supabase
2. Build N8N webhook workflow with Supabase nodes
3. Build Scanner PWA (online mode first, then offline)
4. Build QR generator script
5. End-to-end test
