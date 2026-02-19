# Database Schema Design

> **Storage:** Google Sheets  
> **Reason:** Free, accessible, easy for schools to view/edit

---

## Sheet 1: Students

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `student_id` | Text | Unique identifier | `STU-001` |
| `name` | Text | Student full name | `Ahmed Khan` |
| `class` | Text | Class/Grade | `7-B` |
| `roll_no` | Number | Roll number in class | `15` |
| `parent_name` | Text | Parent/Guardian name | `Muhammad Khan` |
| `parent_phone` | Text | WhatsApp number | `+923001234567` |
| `qr_token` | Text | Unique token for QR | `a1b2c3d4` |
| `status` | Text | Active/Inactive | `Active` |
| `created_date` | Date | When added | `2026-02-07` |

**Sample Data:**
```
student_id | name        | class | roll_no | parent_name    | parent_phone   | qr_token | status
-----------|-------------|-------|---------|----------------|----------------|----------|--------
STU-001    | Ahmed Khan  | 7-B   | 15      | Muhammad Khan  | +923001234567  | a1b2c3d4 | Active
STU-002    | Sara Ali    | 7-B   | 8       | Ali Hassan     | +923009876543  | e5f6g7h8 | Active
STU-003    | Bilal Ahmed | 8-A   | 22      | Ahmed Raza     | +923007654321  | i9j0k1l2 | Active
```

---

## Sheet 2: Attendance

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `id` | Number | Auto-increment | `1` |
| `date` | Date | Attendance date | `2026-02-07` |
| `student_id` | Text | Reference to Students | `STU-001` |
| `student_name` | Text | For quick reference | `Ahmed Khan` |
| `class` | Text | Class at time of scan | `7-B` |
| `check_in_time` | Time | When scanned | `08:45:23` |
| `status` | Text | Present/Late/Absent | `Present` |
| `notified` | Boolean | Parent notified? | `TRUE` |

**Sample Data:**
```
id | date       | student_id | student_name | class | check_in_time | status  | notified
---|------------|------------|--------------|-------|---------------|---------|----------
1  | 2026-02-07 | STU-001    | Ahmed Khan   | 7-B   | 08:45:23      | Present | TRUE
2  | 2026-02-07 | STU-002    | Sara Ali     | 7-B   | 08:52:10      | Present | TRUE
3  | 2026-02-07 | STU-003    | Bilal Ahmed  | 8-A   | 09:05:45      | Late    | TRUE
```

---

## Sheet 3: Config (School Settings)

| Setting | Value | Description |
|---------|-------|-------------|
| `school_name` | ABC School | School name for display |
| `school_start_time` | 08:30 | Classes start time |
| `late_threshold` | 09:00 | After this = Late |
| `attendance_end` | 09:30 | Stop accepting after this |
| `webhook_url` | https://n8n.xxx/webhook/xxx | N8N webhook URL |
| `notify_enabled` | TRUE | Send WhatsApp notifications |
| `notify_template` | {name} arrived at {time} | Message template |

---

## QR Code → URL Format

Each student's QR code contains:
```
https://your-n8n-instance.com/webhook/attendance?token=a1b2c3d4
```

The `token` matches the `qr_token` in the Students sheet.

---

## How Lookup Works

```
1. Student scans QR → URL contains token: a1b2c3d4
2. N8N receives webhook → Extracts token from query
3. N8N searches Students sheet → Find row where qr_token = a1b2c3d4
4. N8N gets student details → name, class, parent_phone
5. N8N checks Attendance sheet → Already scanned today?
6. N8N logs attendance → If not duplicate
7. N8N sends notification → WhatsApp to parent
8. N8N returns HTML → "Welcome Ahmed! ✓"
```
