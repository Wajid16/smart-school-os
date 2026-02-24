# 🏫 AMS — Automated Attendance System (SaaS Edition)

A production-ready **School Attendance System** designed for emerging market constraints (offline-first, low-cost). Schools install this Progressive Web App (PWA) on a gatekeeper's phone, scan student ID cards, and attendance is logged instantly to the cloud.

> **Current Status:** Live with Pilot Client (TIME Institute, Hyderabad)

![Scanner PWA Screenshot](docs/assets/scanner-preview.png)

---

## 🏗️ System Architecture

| Component | Technology | Role |
|-----------|------------|------|
| **Scanner** | PWA (HTML/JS) | Offline-capable kiosk app for scanning QR codes at the gate |
| **Card Generator** | Web App | Secure self-service portal for schools to print QR ID cards |
| **Backend** | N8N | Workflow automation (webhooks, intelligent routing, notifications) |
| **Database** | Supabase | PostgreSQL storage for multi-tenant schools, students, and logs |

## ✨ Core Features
- **Offline-First Resilience**: Scans are queued in IndexedDB when internet fails and sync automatically upon reconnection.
- **Unified Security**: Both the Scanner and Card Generator authenticate directly with N8N using a unique `School API Key`. Direct database access is never exposed.
- **Production QR Format**: Implements the `{SCHOOL_CODE}-{TYPE}-{NNNN}` standard (e.g., `TIME-STF-0001`) preventing cross-school ID collisions.
- **Multi-Tenancy**: A single deployed codebase supports infinite schools. Data is isolated via API keys and `school_id` foreign keys.
- **Premium Kiosk UI**: Glassmorphism Light Theme with live clock, status badges, and distinctive audio feedback (Success/Late/Error/Queue).

---

## 🚀 Deployment Guide

### 1. Database (Supabase)
1. Run `supabase/schema.sql` in your Supabase SQL Editor to create tables.
2. Run `supabase/seed.sql` or `supabase/time-institute-seed.sql` to register schools.
3. Retrieve the generated `api_key` for your school.

### 2. Backend (N8N)
1. Import `docs/n8n/attendance-workflow.json`.
2. Configure your N8N instance to accept webhook requests.
3. The webhook acts as a secure proxy between the apps and Supabase.

### 3. Apps Deployment (Vercel / GitHub Pages)
Both apps are static HTML/JS/CSS and can be hosted anywhere for free.
- **Scanner PWA:** Deploy the `src/scanner-pwa/` folder.
- **Card Generator:** Deploy the `src/card-generator/` folder.

---

## 📚 Official Documentation
- [System Architecture](docs/architecture.md)
- [Setup Guide](docs/setup-guide.md)
- [QR ID Format Standard](docs/qr-id-format.md)
- [Business Model & Pricing](docs/business-model.md)

### Pilot Case Study
The system is currently powering attendance for **TIME Institute**, tracking operational staff and trainers using the `{TIME-STF-NNNN}` role-based QR structure.

---
© 2026 AMS. Built for scale.
