# Edge Cases & Solutions

> Every edge case considered for production deployment.

## Scanning

| Edge Case | Solution |
|-----------|----------|
| Internet drops mid-morning | Offline queue — scans cached in IndexedDB, auto-sync when online |
| Student lost ID card | Guard uses manual search (type name/ID in PWA) |
| QR code damaged/faded | Manual search fallback in PWA |
| Same student scans twice | DB `UNIQUE(student_id, date)` + UI "Already marked" message |
| Student arrives very late | Mark as "Late", don't reject. Config sets cutoffs |
| Student arrives before school opens | Accept, mark as "Present" |
| Wrong student's card (impersonation) | PWA shows student photo — guard verifies visually |
| Device battery dies | Backup phone charged; paper register as last resort |
| Multiple gates | Multiple registered devices, each with `device_id` |
| 500 students in 30-min rush | Continuous scan mode — 3 sec/student = 600 capacity |

## Operations

| Edge Case | Solution |
|-----------|----------|
| School holiday | Config table has holiday dates — system knows |
| Half-day / early dismissal | Config supports custom schedules |
| New student mid-year | Admin adds in Supabase → generate QR → print card |
| Student transfers class | Update `class` field in Supabase |
| Student leaves school | Set status to `inactive` — scanner ignores them |
| Teacher checks absentees | Supabase Table Editor shows today's records by class |
| Parent changes phone number | Update in Supabase (relevant when notifications added) |
| Annual promotion | Bulk update `class` field for all students |
| System down for a day | Manual register; admin can bulk-insert later |

## Security

| Edge Case | Solution |
|-----------|----------|
| Someone steals school phone | Revoke device token from Supabase → device can't scan |
| Guard marks fake attendance | Audit log: every scan has device_id + timestamp |
| Student makes fake QR | Fake ID won't match any student in DB → rejected |
| API key leaked | Rotate key in Supabase `schools` table → update on device |
| Brute force student IDs | Rate limiting on N8N webhook |
| Student shares QR screenshot | Doesn't matter — only school's scanner has the API key |

## Data & Sync

| Edge Case | Solution |
|-----------|----------|
| Offline scans conflict with server | Server is source of truth; offline scans merge on sync |
| IndexedDB student list is stale | Auto-refresh at midnight + manual refresh button |
| Supabase free tier limits hit | 500MB = ~10M attendance records — years of data for one school |
| N8N webhook timeout | PWA shows "Offline mode" and queues the scan |
