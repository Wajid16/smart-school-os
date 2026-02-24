# AMS — QR ID Format Standard

> **Rule:** Every QR code in the system encodes a globally unique member ID.  
> **Format:** `{SCHOOL_CODE}-{TYPE}-{NNNN}`

---

## Format Breakdown

```
TIME-STF-0004
 │     │    │
 │     │    └── 4-digit zero-padded sequence (0001–9999)
 │     └──────── Member type (see table below)
 └────────────── School code (3–4 chars, assigned at onboarding)
```

## Type Codes

| Code  | Meaning                                  |
|-------|------------------------------------------|
| `STD` | Student (regular school student)         |
| `STF` | Staff / Trainer / Teacher                |
| `ADM` | Admin / Management / Principal           |
| `ENG` | Engineering / Technical / IT             |
| `GRD` | Security Guard / Support Staff           |

## School Code Registry

> Add a new row every time you onboard a school. Code must be unique.

| Code   | Institution                    | City       | Onboarded  |
|--------|-------------------------------|------------|------------|
| `TIME` | TIME Institute                 | Hyderabad  | 2026-02-19 |
| *(next school)* | ...              | ...        | ...        |

**Rules for assigning school codes:**
- 3–4 uppercase English letters
- Derived from the school name (abbreviation or first letters)
- Must be unique — check this table before assigning
- Once assigned, a school code **never changes** (it's on printed QR cards)

## Examples Across Schools

| QR ID          | Meaning                                       |
|----------------|-----------------------------------------------|
| `TIME-ADM-0001`| TIME Institute, Admin/Leadership, Member #1 (Israr Hussain) |
| `TIME-STF-0003`| TIME Institute, Trainer, #3 (Aqsa Memon)     |
| `TIME-ENG-0001`| TIME Institute, Engineering, #1 (Wajid)      |
| `GNPS-STD-0042`| GN Public School, Student #42                |
| `ALKH-STD-0001`| Al-Khair School, Student #1                  |
| `BNRS-STF-0002`| Benarasi School, Teacher #2                  |

## Why This Format Works for Production

| Problem                          | How this format solves it                      |
|----------------------------------|------------------------------------------------|
| Two schools both have ID `STD-001` | School code prefix makes every ID globally unique |
| QR code accidentally scanned at wrong school | N8N validates both `student_id` AND `school_id` (API key) — double protection |
| Guard reads a stuck/damaged card manually | `TIME-STF-0003` is human-readable; guard can type it |
| Debugging N8N logs              | Log shows `TIME-STF-0003`, you immediately know which school |
| Student transfers to new school | Generate new ID under new school code; old ID stays in old school's records |

## QR Code Size

14 characters max → generates a small, dense QR code that scans instantly even on budget phones.

## N8N & Scanner PWA Compatibility

The Scanner PWA and N8N webhook are **format-agnostic** — they accept any string as `student_id`. No code changes needed.  
The format is enforced at the **data entry level** (this doc + seeding convention).
