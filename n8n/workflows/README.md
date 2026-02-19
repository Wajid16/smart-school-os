# N8N Workflows

Import these into your N8N instance.

## Setup Required

Before importing, you need to:
1. Replace `YOUR_SUPABASE_URL` in both JSON files with your actual Supabase project URL
2. Set up HTTP Header Auth credentials in N8N with:
   - Header Name: `apikey`
   - Header Value: Your Supabase `service_role` key (found in Supabase → Settings → API)

## Workflows

| File | Webhook Path | Method | Purpose |
|------|-------------|--------|---------|
| `ams_attendance_v1.json` | `/webhook/ams-attendance` | POST | Main attendance scanning endpoint |
| `ams_students_v1.json` | `/webhook/ams-students` | GET | Student list for PWA offline cache |

## Flow: `ams_attendance_v1`

```
POST /webhook/ams-attendance
  → Extract & validate auth header
  → Verify API key against schools table
  → Lookup student by student_id
  → Check if already scanned today
  → Determine present/late
  → Log attendance to Supabase
  → Return JSON response
```

## Flow: `ams_students_v1`

```
GET /webhook/ams-students
  → Verify API key
  → Return all active students for that school
```
