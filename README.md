<div align="center">

# 🏫 Smart School OS: Automated Attendance System

**QR attendance for schools that works even when the internet doesn't.**
A gatekeeper's phone becomes a scanner, every student and staff card gets a QR code, and attendance lands in the cloud the moment it's scanned.

![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![n8n](https://img.shields.io/badge/n8n-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## The problem

Many schools still take attendance on paper. Registers get lost, late arrivals go unrecorded, and the internet at the gate is unreliable, so most cloud apps fail exactly when they're needed.

## What it does

| | |
|---|---|
| 📷 **Scans at the gate** | An installable web app (PWA) on any phone scans QR ID cards |
| 📴 **Works offline** | Scans are queued on the phone and sync automatically when the connection returns |
| ⏰ **Marks present or late** | Each scan is checked against the school's timing, and duplicate scans the same day are caught |
| 🪪 **Prints ID cards** | A card generator lets each school print QR cards for students and staff |
| 🏫 **Serves many schools** | One deployment serves several schools, each isolated by its own API key |
| 🔊 **Clear feedback** | The kiosk screen shows a live clock and plays different sounds for success, late, error and queued scans |

## How it works

```mermaid
flowchart LR
    S[Scanner PWA<br/>gate phone] -->|scan + school API key| N[n8n webhook]
    S -.->|offline| Q[(IndexedDB queue)]
    Q -.->|back online| N
    N --> V{Valid key?<br/>Known student?<br/>Already scanned?}
    V -->|yes| DB[(Supabase<br/>schools, students, logs)]
    V --> R[Present / late / error<br/>response to scanner]
    S -->|fetch student list<br/>for offline use| N
    CG[Card generator] -->|school API key| N
```

The apps never talk to the database directly. Every request goes through the n8n webhook, which checks the school's API key first.

QR codes follow the `{SCHOOL_CODE}-{TYPE}-{NNNN}` format, for example `TIME-STF-0001`, so IDs never clash between schools.

## Repository layout

```
smart-school-os/
├── src/
│   ├── scanner-pwa/      # offline-first gate scanner (installable)
│   └── card-generator/   # QR ID card printing portal
├── n8n/workflows/        # attendance + student list workflows
├── supabase/             # schema and seed data
└── docs/                 # architecture, setup, QR format, edge cases, business model
```

## Setup

**1. Database (Supabase)**

1. Run `supabase/schema.sql` in the Supabase SQL editor.
2. Run `supabase/seed.sql` to register a school, and copy its `api_key`.

**2. Backend (n8n)**

1. Import `n8n/workflows/ams_attendance_v1.json` and `n8n/workflows/ams_students_v1.json`.
2. Replace `YOUR_SUPABASE_URL` and add the Supabase header credential, as described in [the workflows guide](n8n/workflows/README.md).
3. Activate both workflows.

**3. Apps**

Both apps are static HTML, CSS and JavaScript, so any static host works. To try them locally:

```bash
npx serve src/scanner-pwa       # scanner
npx serve src/card-generator    # card generator
```

To deploy, point Vercel or GitHub Pages at each folder.

## Pilot

The system was piloted at TIME Institute in Hyderabad to track staff and trainers with `TIME-STF-NNNN` cards. See [the setup guide](docs/setup-guide.md) and [the architecture notes](docs/architecture.md) for the details.

## Author

Built by **Wajid Javed**, AI Automation Engineer in Lahore. [LinkedIn](https://www.linkedin.com/in/wajid-javed160/) · [GitHub](https://github.com/Wajid16)

## License

MIT, see [LICENSE](LICENSE).
