# AMS Setup Guide — Step by Step

> Follow these steps in order. Each step builds on the previous one.

---

## Step 1: Get Your Supabase Credentials

You need 3 things from Supabase:

1. Go to your Supabase project → **Settings** (gear icon) → **API**
2. Copy these values:

| Value | Where to find it | What it looks like |
|-------|-------------------|--------------------|
| **Project URL** | Under "Project URL" | `https://abcdefgh.supabase.co` |
| **Service Role Key** | Under "Project API keys" → `service_role` | `eyJhbGciOiJI...` (long JWT) |

> ⚠️ Use `service_role` key (not `anon` key). The service role bypasses Row Level Security and has full access.

3. Get your school's API key — run this in **Supabase SQL Editor**:

```sql
SELECT api_key FROM schools;
```

Copy the API key value (it's a 64-character hex string).

---

## Step 2: Set Up Supabase Credentials in N8N

1. In N8N, go to **Settings** → **Credentials** → **Add Credential**
2. Search for **"Supabase"**
3. Fill in:
   - **Host**: Your Project URL (e.g. `https://abcdefgh.supabase.co`)
   - **Service Role Secret**: Paste the `service_role` key
4. Click **Save**
5. Name it something like "AMS Supabase"

---

## Step 3: Build the Attendance Workflow (Using Native Nodes)

Create a **new workflow** called `AMS_Attendance`. Build it node by node:

### Node 1: Webhook (Trigger)

- **Type**: Webhook
- **HTTP Method**: POST
- **Path**: `ams-attendance`
- **Response Mode**: "Using 'Respond to Webhook' Node"

### Node 2: Code — "Extract & Validate"

- **Type**: Code
- **JavaScript**:

```javascript
const authHeader = $input.first().json.headers.authorization || '';
const apiKey = authHeader.replace('Bearer ', '').trim();

if (!apiKey) {
  return [{ json: { valid: false, error: 'No API key' } }];
}

const body = $input.first().json.body;

return [{ json: {
  valid: true,
  api_key: apiKey,
  student_id: body.student_id,
  device_id: body.device_id || 'unknown',
  scanned_at: body.scanned_at || new Date().toISOString()
}}];
```

### Node 3: IF — "Has Auth?"

- **Condition**: `{{ $json.valid }}` equals `true`
- **True** → continues to Node 4
- **False** → goes to "Respond 401" node

### Node 4: Supabase — "Verify API Key"

- **Credential**: Select your "AMS Supabase" credential
- **Operation**: **Get Many Rows**
- **Table**: `schools`
- **Return All**: OFF
- **Limit**: 1
- **Filters**: Add filter:
  - Column: `api_key`
  - Value: `{{ $('Extract & Validate').item.json.api_key }}`

### Node 5: IF — "School Valid?"

- **Condition**: `{{ $json.id }}` is not empty
- **True** → continues to Node 6
- **False** → goes to "Respond 401" node

### Node 6: Supabase — "Lookup Student"

- **Operation**: **Get Many Rows**
- **Table**: `students`
- **Limit**: 1
- **Filters**: Add TWO filters:
  - Column: `student_id`, Value: `{{ $('Extract & Validate').item.json.student_id }}`
  - Column: `school_id`, Value: `{{ $('Verify API Key').item.json.id }}`

### Node 7: IF — "Student Found?"

- **Condition**: `{{ $json.id }}` is not empty
- **True** → continues to Node 8
- **False** → goes to "Respond Unknown Student" node

### Node 8: Supabase — "Check Today"

- **Operation**: **Get Many Rows**
- **Table**: `attendance`
- **Limit**: 1
- **Filters**: Add TWO filters:
  - Column: `student_id`, Value: `{{ $('Lookup Student').item.json.id }}`
  - Column: `date`, Value: `{{ $now.format('yyyy-MM-dd') }}`

### Node 9: IF — "Already Scanned?"

- **Condition**: `{{ $json.id }}` is not empty
- **True** → goes to "Respond Already Marked" node
- **False** → continues to Node 10

### Node 10: Code — "Determine Status"

```javascript
const scannedAt = $('Extract & Validate').item.json.scanned_at;
const scanTime = new Date(scannedAt);

const hours = scanTime.getHours();
const minutes = scanTime.getMinutes();

// Late after 9:00 AM (configurable later via config table)
let status = 'present';
if (hours > 9 || (hours === 9 && minutes > 0)) {
  status = 'late';
}

const timeStr = scanTime.toLocaleTimeString('en-US', {
  hour: '2-digit', minute: '2-digit', hour12: true
});

const student = $('Lookup Student').item.json;
const school = $('Verify API Key').item.json;

return [{ json: {
  student_uuid: student.id,
  student_id: student.student_id,
  student_name: student.name,
  student_class: student.class,
  student_roll: student.roll_no,
  school_id: school.id,
  attendance_status: status,
  check_in_time: timeStr,
  date: scanTime.toISOString().split('T')[0],
  device_id: $('Extract & Validate').item.json.device_id
}}];
```

### Node 11: Supabase — "Log Attendance"

- **Operation**: **Create a Row**
- **Table**: `attendance`
- **Columns to send**: Map these fields:
  - `date` → `{{ $json.date }}`
  - `student_id` → `{{ $json.student_uuid }}`
  - `check_in_time` → `{{ $json.check_in_time }}`
  - `status` → `{{ $json.attendance_status }}`
  - `device_id` → `{{ $json.device_id }}`
  - `school_id` → `{{ $json.school_id }}`
  - `parent_notified` → `false`

### Node 12: Respond to Webhook — "Respond Success"

- **Response Body (JSON)**:

```json
{
  "status": "success",
  "student": {
    "student_id": "{{ $('Determine Status').item.json.student_id }}",
    "name": "{{ $('Determine Status').item.json.student_name }}",
    "class": "{{ $('Determine Status').item.json.student_class }}",
    "roll_no": {{ $('Determine Status').item.json.student_roll || 0 }}
  },
  "attendance": {
    "status": "{{ $('Determine Status').item.json.attendance_status }}",
    "time": "{{ $('Determine Status').item.json.check_in_time }}"
  }
}
```

### Error Response Nodes

**"Respond 401"** (Respond to Webhook):
```json
{ "error": "unauthorized" }
```
Set Response Code: `401`

**"Respond Unknown Student"** (Respond to Webhook):
```json
{ "status": "unknown_student", "message": "Student ID not found" }
```

**"Respond Already Marked"** (Respond to Webhook):
```json
{
  "status": "already_marked",
  "student": {
    "student_id": "{{ $('Lookup Student').item.json.student_id }}",
    "name": "{{ $('Lookup Student').item.json.name }}",
    "class": "{{ $('Lookup Student').item.json.class }}",
    "roll_no": {{ $('Lookup Student').item.json.roll_no || 0 }}
  }
}
```

### Connections Summary

```
Webhook → Extract & Validate → Has Auth?
  ├─ true  → Verify API Key → School Valid?
  │           ├─ true  → Lookup Student → Student Found?
  │           │           ├─ true  → Check Today → Already Scanned?
  │           │           │           ├─ true  → Respond Already Marked
  │           │           │           └─ false → Determine Status → Log Attendance → Respond Success
  │           │           └─ false → Respond Unknown Student
  │           └─ false → Respond 401
  └─ false → Respond 401
```

---

## Step 4: Build the Students List Workflow

Create a **new workflow** called `AMS_Students_List`:

### Nodes:

1. **Webhook**: GET, path: `ams-students`, response mode: "Respond to Webhook"
2. **Code**: Extract API key (same as Step 3, Node 2, but simpler — just extract key)
3. **IF**: Has key?
4. **Supabase - Get Many Rows**: Table `schools`, filter `api_key = {{ key }}`
5. **IF**: School found?
6. **Supabase - Get Many Rows**: Table `students`, filter `school_id = {{ school.id }}` AND `status = active`, select: `student_id, name, class, roll_no, photo_url`
7. **Respond to Webhook**: Return the students array as JSON

---

## Step 5: Test the Webhooks

### 5a. Get your webhook URLs

After saving the workflows, click the **Webhook node** → copy the **Test URL** (looks like `https://wajid8.app.n8n.cloud/webhook-test/ams-attendance`).

### 5b. Test with Postman (Recommended)

1. Open Postman and create a new request
2. Set method to **POST**
3. Enter URL: `https://wajid8.app.n8n.cloud/webhook/ams-attendance`
4. Go to **Headers** tab:
   - Key: `Authorization` → Value: `Bearer <YOUR_SCHOOL_API_KEY>`
   - Key: `Content-Type` → Value: `application/json`
5. Go to **Body** tab:
   - Select **raw**
   - Select **JSON** (from the text dropdown)
   - Paste this JSON:
     ```json
     {
       "student_id": "STU-001",
       "device_id": "postman-test",
       "scanned_at": "2026-02-19T08:45:00+05:00"
     }
     ```
6. Click **Send**

**Expected Response (200 OK):**
```json
{
  "status": "success",
  "student": { "name": "Ahmed Khan", "class": "7-B", ... },
  "attendance": { "status": "present", "time": "08:45 AM" }
}
```

### 5c. Verify in Supabase

Go to Supabase → Table Editor → `attendance` table → confirm the row was inserted.

---

## Step 6: Host the Scanner PWA

The Scanner PWA needs a web server. Options:

### Option A: Quick Local Test
```bash
cd "c:\Users\wajid\Desktop\AMS (schools)\src\scanner-pwa"
npx -y serve .
```
Opens at `http://localhost:3000`

### Option B: Free Hosting (Vercel / Netlify)
1. Push `src/scanner-pwa/` to a GitHub repo
2. Connect to Vercel / Netlify
3. Deploy as static site

### Option C: GitHub Pages (Free, simplest)
1. Push `src/scanner-pwa/` to a GitHub repo
2. Settings → Pages → Deploy from branch

---

## Step 7: Configure the Scanner PWA

1. Open the PWA in a browser on the school's phone/tablet
2. You'll see the **Setup Screen**
3. Enter:
   - **Webhook URL**: Your N8N production webhook URL (e.g. `https://wajid8.app.n8n.cloud/webhook/ams-attendance`)
   - **API Key**: The school API key from Step 1
   - **Device Name**: e.g. "Main Gate Tablet"
4. Click "Save & Start Scanning"
5. Allow camera access

---

## Step 8: Test End-to-End

1. Generate a QR code for `STU-001` using any free QR generator (e.g. [qr-code-generator.com](https://www.qr-code-generator.com/))
   - Content: just the text `STU-001`
2. Print it or show on another screen
3. Scan it with the Scanner PWA
4. Verify:
   - ✅ Shows "Ahmed Khan — Present"
   - ✅ Row appears in Supabase `attendance` table
   - ✅ Scanning again shows "Already Marked"
   - ✅ Scanning `STU-999` shows "Not Found"

---

## Quick Reference

| What | Where |
|------|-------|
| Supabase URL | Supabase → Settings → API |
| Service Role Key | Supabase → Settings → API → service_role |
| School API Key | `SELECT api_key FROM schools;` |
| N8N Webhook URL | N8N → Webhook node → Production URL |
| Scanner PWA | `src/scanner-pwa/index.html` |
