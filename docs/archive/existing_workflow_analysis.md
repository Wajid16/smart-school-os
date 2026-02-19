# Existing Workflow Analysis

> **File:** `Attendance_Automation.json`  
> **Status:** Already built and working!

---

## Workflow Structure

```
[WEBHOOK: attendance-check]
       │
       │ Receives: ?id=STUDENT_ID
       ▼
[MASTER_LOOKUP] → Google Sheets "The Brain"
       │           Lookup by StudentID
       ▼
[STUDENT EXISTS?] → Check if Name is not empty
       │
       ├── FALSE → [RESPOND: Invalid Student ID]
       │
       ▼ TRUE
[SEARCH_DAILY_LOG] → Google Sheets "Attendance_Log"
       │              Check if StudentID + today's date exists
       ▼
[ALREADY SCANNED TODAY?] → Check if StudentID exists
       │
       ├── TRUE → [RESPOND: Already In! ⚠️]
       │
       ▼ FALSE
[APPEND ROW IN SHEET] → Add attendance record
       │
       ▼
[RESPOND: Attendance Marked! ✅]
```

---

## Nodes Summary

| Node | Type | Purpose |
|------|------|---------|
| `Webhook` | Trigger | Path: `/attendance-check`, receives `?id=` |
| `Master_Lookup` | Google Sheets | Find student by StudentID |
| `Student Exists?` | IF | Check if student found |
| `Search_Daily_Log` | Google Sheets | Check for duplicate scan today |
| `Already Scanned Today?` | IF | Prevent duplicates |
| `Append row in sheet` | Google Sheets | Log attendance |
| `Respond to Webhook` | Response | Invalid ID (text) |
| `Respond to Webhook1` | Response | Success HTML ✅ |
| `Respond to Webhook2` | Response | Already In HTML ⚠️ |

---

## Google Sheets Structure (Already Set Up)

### Sheet 1: "The Brain" (Students)
| Column | Purpose |
|--------|---------|
| StudentID | Unique identifier |
| Name | Student name |
| Course | Course/Class |
| (others) | As needed |

### Sheet 2: "Attendance_Log"
| Column | Purpose |
|--------|---------|
| Timestamp | Full datetime |
| Date | ISO date (for lookup) |
| StudentID | Reference |
| Name | Student name |
| Course | Course/Class |
| Status | Present/Late |

---

## QR Code URL Format

Currently expecting:
```
https://your-n8n.com/webhook/attendance-check?id=STUDENT_ID
```

Example:
```
https://your-n8n.com/webhook/attendance-check?id=STU001
```

---

## Response Pages

### Success (Green Theme)
- "Attendance Marked!"
- Shows: Name, Course, Time
- Brand: "TIME INSTITUTE"

### Already In (Orange Theme)
- "Already In!"
- Shows: Name, Course
- Message: "Status: Already Present today"

### Invalid (Text Only)
- "Invalid Student ID. Please scan your official Academy QR code or visit the office."

---

## What's Already Working ✅

- [x] Webhook receives scan
- [x] Student lookup from Google Sheets
- [x] Duplicate prevention (one scan per day)
- [x] Attendance logging
- [x] Beautiful HTML responses
- [x] TIME INSTITUTE branding

---

## Modifications for School AMS

To adapt for schools, we need:

1. **Change branding** - "TIME INSTITUTE" → School name (configurable)
2. **Add parent notification** - WhatsApp/SMS after successful scan
3. **Add Late status** - Compare time against school start time
4. **Add Config sheet** - For school settings (name, times, etc.)

### Additional Fields for Schools:
- `parent_phone` - For notifications
- `class` - Instead of Course
- `roll_no` - Roll number
