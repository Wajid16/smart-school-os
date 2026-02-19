# Notification System Design

> **Purpose:** Design the parent notification system via WhatsApp/SMS

---

## Notification Flow

```
Student scans QR
       │
       ▼
N8N logs attendance
       │
       ▼
Is notification enabled? (Config sheet)
       │
       ├── NO ─► Skip notification
       │
       ▼ YES
Get parent phone from Students sheet
       │
       ▼
Send WhatsApp message via Twilio/API
       │
       ▼
Mark `notified = TRUE` in Attendance sheet
```

---

## WhatsApp Integration Options

### Option 1: Twilio WhatsApp API (Paid, Reliable)

| Aspect | Details |
|--------|---------|
| **Cost** | ~$0.005-0.01 per message |
| **Setup** | Easy, well-documented |
| **Reliability** | Very high |
| **N8N Node** | Native Twilio node available |

**Template Message:**
```
Your child {{student_name}} has arrived at school at {{time}}.

- {{school_name}} Attendance System
```

### Option 2: WhatsApp Business API (Official)

| Aspect | Details |
|--------|---------|
| **Cost** | Per-message pricing |
| **Setup** | Requires business verification |
| **Reliability** | Official, very reliable |
| **N8N Node** | HTTP Request node |

### Option 3: Free/Low-Cost Alternatives

| Service | Notes |
|---------|-------|
| **CallMeBot** | Free WhatsApp API (limited) |
| **UltraMsg** | Low-cost WhatsApp gateway |
| **WATI** | WhatsApp Business solution |

---

## Message Templates

### Arrival Notification
```
✅ Attendance Alert

Student: Ahmed Khan
Class: 7-B
Status: Present
Time: 08:45 AM

- ABC School
```

### Late Arrival
```
⚠️ Late Arrival Alert

Student: Ahmed Khan
Class: 7-B
Status: LATE
Time: 09:15 AM

- ABC School
```

### Daily Absent Report (to Admin)
```
📊 Daily Attendance Report
Date: February 7, 2026

Total Students: 150
Present: 142
Late: 5
Absent: 3

Absent Students:
- Sara Ali (7-B)
- Bilal Ahmed (8-A)
- Fatima Khan (6-C)

- ABC School AMS
```

---

## N8N Implementation

### Using Twilio Node:
```
Node: Twilio
Operation: Send SMS / WhatsApp
To: {{parent_phone}}
From: whatsapp:+14155238886 (Twilio sandbox)
Body: ✅ {{student_name}} arrived at school at {{time}}
```

### Using HTTP Request (for other APIs):
```
Node: HTTP Request
Method: POST
URL: https://api.callmebot.com/whatsapp.php
Query Parameters:
  phone: {{parent_phone}}
  text: {{message}}
  apikey: {{api_key}}
```

---

## SMS Fallback (Optional)

If WhatsApp fails, send SMS via:
- Twilio SMS
- Local SMS gateway
- Bulk SMS services (Jazz, Telenor API in Pakistan)

---

## Cost Estimation

| School Size | Messages/Day | Monthly Cost (Twilio) |
|-------------|--------------|----------------------|
| 100 students | 100 | ~$15-30 |
| 300 students | 300 | ~$45-90 |
| 500 students | 500 | ~$75-150 |

**Free Alternative:** CallMeBot WhatsApp API (limited to personal use, may not scale)

---

## Configuration in Google Sheets

Add to Config sheet:

| Setting | Value |
|---------|-------|
| `notify_enabled` | TRUE |
| `notify_method` | whatsapp |
| `twilio_sid` | ACxxxxxx... |
| `twilio_token` | xxxxxx... |
| `twilio_from` | whatsapp:+14155238886 |
| `message_template` | ✅ {name} arrived at school at {time} |
