# N8N Workflow Design

> **Purpose:** Define all N8N workflows for the AMS system

---

## Workflow 1: Main Attendance (Webhook)

### Trigger
- **Type:** Webhook
- **Method:** GET
- **URL:** `https://your-n8n.com/webhook/attendance`
- **Query Parameter:** `token` (student's unique QR token)

### Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         ATTENDANCE WEBHOOK FLOW                          │
└─────────────────────────────────────────────────────────────────────────┘

[WEBHOOK] ─► Receive: ?token=a1b2c3d4
     │
     ▼
[GOOGLE SHEETS - Lookup] ─► Find student by qr_token
     │
     ├── NOT FOUND ─────────────────────────────────────────────┐
     │                                                           │
     ▼                                                           ▼
[Found Student]                                    [RESPOND - ERROR HTML]
     │                                              "Invalid QR Code"
     ▼
[GOOGLE SHEETS - Check] ─► Already scanned today?
     │
     ├── YES (Duplicate) ──────────────────────────────────────┐
     │                                                          │
     ▼                                                          ▼
[Not Duplicate]                                   [RESPOND - INFO HTML]
     │                                            "Already Marked Today"
     ▼
[CODE Node] ─► Determine status (Present/Late)
     │         Based on current time vs school_start_time
     ▼
[GOOGLE SHEETS - Append] ─► Add row to Attendance sheet
     │
     ▼
[IF Node] ─► Notifications enabled?
     │
     ├── YES ──────────────────────────┐
     │                                  ▼
     │                    [WHATSAPP/TWILIO Node]
     │                     Send: "{name} arrived at {time}"
     │                                  │
     ▼◄──────────────────────────────── ┘
[RESPOND TO WEBHOOK]
     │
     ▼
Return HTML:
┌────────────────────────────────┐
│     ✓ Welcome, Ahmed!          │
│     Class: 7-B                 │
│     Status: Present            │
│     Time: 08:45 AM             │
└────────────────────────────────┘
```

### Nodes Detail

| # | Node Type | Purpose |
|---|-----------|---------|
| 1 | **Webhook** | Receive scan request with token |
| 2 | **Google Sheets (Lookup)** | Find student by qr_token |
| 3 | **IF** | Check if student found |
| 4 | **Google Sheets (Search)** | Check if already scanned today |
| 5 | **IF** | Check for duplicate |
| 6 | **Code** | Calculate status (Present/Late) |
| 7 | **Google Sheets (Append)** | Log attendance record |
| 8 | **IF** | Check if notifications enabled |
| 9 | **HTTP Request / Twilio** | Send WhatsApp notification |
| 10 | **Respond to Webhook** | Return HTML response |

---

## Response HTML Templates

### Success Response
```html
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .card {
            background: white;
            border-radius: 20px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            max-width: 320px;
        }
        .checkmark {
            font-size: 80px;
            color: #4CAF50;
        }
        .name {
            font-size: 28px;
            font-weight: bold;
            margin: 20px 0 10px;
            color: #333;
        }
        .class {
            font-size: 18px;
            color: #666;
        }
        .status {
            display: inline-block;
            padding: 8px 20px;
            border-radius: 20px;
            margin-top: 15px;
            font-weight: bold;
        }
        .present { background: #e8f5e9; color: #2e7d32; }
        .late { background: #fff3e0; color: #ef6c00; }
        .time {
            margin-top: 20px;
            color: #999;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="checkmark">✓</div>
        <div class="name">{{student_name}}</div>
        <div class="class">Class: {{class}}</div>
        <div class="status present">{{status}}</div>
        <div class="time">{{time}}</div>
    </div>
</body>
</html>
```

### Error Response (Invalid QR)
```html
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
        }
        .card {
            background: white;
            border-radius: 20px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            max-width: 320px;
        }
        .error-icon { font-size: 80px; color: #f44336; }
        .message { font-size: 24px; font-weight: bold; margin: 20px 0; color: #333; }
        .hint { color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="card">
        <div class="error-icon">✗</div>
        <div class="message">Invalid QR Code</div>
        <div class="hint">Please contact school admin</div>
    </div>
</body>
</html>
```

### Already Scanned Response
```html
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
        }
        .card {
            background: white;
            border-radius: 20px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            max-width: 320px;
        }
        .info-icon { font-size: 80px; color: #2196F3; }
        .name { font-size: 24px; font-weight: bold; margin: 20px 0 10px; color: #333; }
        .message { color: #666; font-size: 16px; }
    </style>
</head>
<body>
    <div class="card">
        <div class="info-icon">ℹ</div>
        <div class="name">{{student_name}}</div>
        <div class="message">Already marked present today</div>
    </div>
</body>
</html>
```

---

## Workflow 2: Daily Report (Scheduled)

### Trigger
- **Type:** Schedule
- **Time:** Every day at 10:00 AM (after attendance window closes)

### Flow
```
[SCHEDULE] ─► 10:00 AM daily
     │
     ▼
[GOOGLE SHEETS] ─► Get today's attendance records
     │
     ▼
[GOOGLE SHEETS] ─► Get all students list
     │
     ▼
[CODE] ─► Calculate:
     │     - Total present
     │     - Total absent
     │     - Total late
     │     - Absentee list
     ▼
[EMAIL] ─► Send report to admin
```

---

## Workflow 3: Bulk QR Generator (Manual)

### Trigger
- **Type:** Manual / Webhook
- **Purpose:** Generate QR codes for new students

### Flow
```
[MANUAL TRIGGER]
     │
     ▼
[GOOGLE SHEETS] ─► Get students without QR token
     │
     ▼
[LOOP] ─► For each student:
     │     - Generate unique token
     │     - Create QR code URL
     │     - Update student record
     ▼
[GOOGLE SHEETS] ─► Update qr_token column
```

---

## N8N Setup Requirements

| Requirement | Details |
|-------------|---------|
| **N8N Instance** | Self-hosted or n8n.cloud |
| **Google Sheets** | OAuth connection to Google account |
| **Twilio (Optional)** | For WhatsApp notifications |
| **Public URL** | Webhook must be accessible from internet |
