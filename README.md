# 🏫 AMS — Automated Attendance System for Schools

A **free, production-ready** attendance system where a school installs a scanner on a phone at the gate, students scan their ID cards, and attendance is logged automatically.

## How It Works

```
Student shows ID card → Guard scans QR → Attendance logged → (v2) Parent notified
```

## Tech Stack

| Component | Technology |
|-----------|------------|
| Scanner | PWA (HTML/JS) on school's phone/tablet |
| Backend | N8N webhooks |
| Database | Supabase (PostgreSQL, free tier) |
| QR Codes | Printed on student ID cards |

## Cost

**$0** — All components use free tiers.

## Project Status

| Phase | Status |
|-------|--------|
| Architecture & Design | ✅ Complete |
| Database Schema | 🔲 Ready to deploy |
| N8N Workflow | 🔲 Ready to build |
| Scanner PWA | 🔲 Ready to build |
| QR Code Generator | 🔲 Ready to build |
| WhatsApp Notifications | ⏸️ v2 |

## Quick Start

See [docs/architecture.md](docs/architecture.md) for the full production architecture.

## For AI Agents

Read [AGENT.md](AGENT.md) first — it has the complete project context.
