# Phase 2: System Design - Research & Design Plan

> **Date:** February 7, 2026  
> **Status:** Planning  
> **Goal:** Design the complete AMS system architecture before implementation

---

## System Overview (Confirmed)

```
┌─────────────────────────────────────────────────────────────────┐
│                    AMS SYSTEM FLOW                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📱 Phone (any QR scanner app)                                  │
│       │                                                          │
│       │ Scans QR on Student ID Card                             │
│       ▼                                                          │
│  🔗 QR contains URL → Opens in browser                          │
│       │                                                          │
│       ▼                                                          │
│  ⚙️ N8N Webhook (all logic handled here)                        │
│       │                                                          │
│       ├─► Validate QR                                           │
│       ├─► Check duplicates                                      │
│       ├─► Log attendance (Google Sheets)                        │
│       ├─► Send notification (WhatsApp)                          │
│       └─► Return response webpage                               │
│              │                                                   │
│              ▼                                                   │
│       📱 Phone displays: "Welcome Ahmed! ✓"                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Design Tasks

### 1. Database Schema Design
**Output:** `docs/design/database_schema.md`

| Item | Description |
|------|-------------|
| **Students Sheet** | Student ID, Name, Class, Parent Phone, QR Code URL |
| **Attendance Sheet** | Date, Student ID, Timestamp, Status, Device Info |
| **Classes Sheet** | Class ID, Class Name, Teacher, Schedule |
| **Config Sheet** | School settings, time windows, notification templates |

### 2. QR Code Specification
**Output:** `docs/design/qr_code_spec.md`

| Item | Description |
|------|-------------|
| **URL Format** | What URL structure to encode |
| **Data Included** | Student ID, school ID, security token |
| **Generation** | How to batch generate QR codes |
| **Printing** | ID card templates with QR |

### 3. N8N Workflow Design
**Output:** `docs/design/n8n_workflows.md`

| Workflow | Purpose |
|----------|---------|
| **Main Attendance** | Webhook → Validate → Log → Notify → Respond |
| **Daily Report** | Scheduled → Generate report → Email to admin |
| **Bulk QR Generator** | On-demand → Generate QR codes for students |

### 4. Response Webpage Design
**Output:** `docs/design/response_page.md`

| Page | Content |
|------|---------|
| **Success Page** | Student name, class, "Marked Present", timestamp |
| **Error Page** | Error message (already scanned, invalid QR, etc.) |
| **Styling** | Simple, fast-loading, mobile-friendly |

### 5. Notification System Design
**Output:** `docs/design/notifications.md`

| Item | Description |
|------|-------------|
| **WhatsApp Setup** | Twilio or free alternatives |
| **Message Templates** | "[Name] arrived at school at [Time]" |
| **SMS Fallback** | If WhatsApp fails |

---

## Research Needed for Phase 2

| Topic | Questions to Answer |
|-------|---------------------|
| **N8N Google Sheets** | Best way to connect N8N to Google Sheets |
| **WhatsApp Integration** | Free/low-cost WhatsApp API options for Pakistan |
| **QR Generation** | Best free tool to batch generate QR codes |
| **Security** | How to add basic token security to QR URLs |

---

## Deliverables

| # | Document | Status |
|---|----------|--------|
| 1 | `database_schema.md` | ✅ Done |
| 2 | `qr_code_spec.md` | ✅ Done |
| 3 | `n8n_workflows.md` | ✅ Done |
| 4 | `notifications.md` | ✅ Done |
| 5 | `implementation_plan.md` | ✅ Done |

---

## Next Steps

1. **Design database schema** (Google Sheets structure)
2. **Design N8N workflow** (main attendance flow)
3. **Design QR code format** (URL structure)
4. **Create implementation plan** for user review
5. **Proceed to build** after approval
