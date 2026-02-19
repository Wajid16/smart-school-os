# 🏫 AMS — Automated Attendance System (SaaS Edition)

A production-ready **School Attendance System** designed for Pakistani market constraints (offline-first, low-cost). Schools install this PWA on a gatekeeper's phone, scan student ID cards, and attendance is logged instantly to the cloud.

![Scanner PWA Screenshot](docs/assets/scanner-preview.png)

## System Architecture

| Component | Technology | Role |
|-----------|------------|------|
| **Scanner** | PWA (HTML/JS) | Offline-capable kiosk app for scanning QR codes |
| **Backend** | N8N | Workflow automation (webhooks, logic) |
| **Database** | Supabase | PostgreSQL storage for schools, students, logs |
| **Identity** | QR Codes | Printed on student cards (contains `student_id`) |

## Features (v1.0)
- **Kiosk Mode**: Direct boot to scanner, wake lock, fullscreen.
- **Offline-First**: Queues scans when internet fails, syncs automatically.
- **Admin Security**: 4-digit PIN protection for settings.
- **Premium UI**: Glassmorphism Light Theme with live clock and animations.
- **Feedback**: Distinct sounds for Success, Late, Error, and Queue.
- **Multi-Tenancy**: Single codebase supports multiple schools via API keys.

## Deployment

### 1. Database (Supabase)
Run `supabase/schema.sql` in your Supabase SQL Editor.
(Tables: `schools`, `students`, `attendance`, `config`, `devices`)

### 2. Backend (N8N)
Import the workflow from `docs/n8n/attendance-workflow.json`.
Set up webhook URL.

### 3. Scanner App (PWA)
Deploy the `src/scanner-pwa` folder to any static host:
- **GitHub Pages**: Go to Settings → Pages → Deploy from branch `main` folder `/src/scanner-pwa`.
- **Vercel/Netlify**: Connect repo → Set Root Directory to `src/scanner-pwa`.(Or use the provided `vercel.json` at root).

### 4. ID Card Generator
A tool to generate printable student ID cards (A4 PDF) is included.
- **URL**: `https://your-app.com/generator/`
- **Features**: Fetches students via Supabase, generates QR codes, formatted for printing.


## Documentation
- [Business Model & Pricing](docs/business-model.md)
- [System Architecture](docs/architecture.md)
- [Setup Guide](docs/setup-guide.md)
- [System Explanation](docs/system-explained.md)

---
© 2026 AMS. All rights reserved.
