# 💼 AMS Business Model — Pakistani Private Schools

> How to turn a free attendance system into a sustainable business in Pakistan's private school market.

---

## 🎯 Market Overview

### The Opportunity

Pakistan has **~200,000+ private schools** ranging from low-cost (PKR 500–3,000/month fee) to premium (PKR 15,000–50,000+/month). Most of them:

- Still use **manual roll-call** or **paper registers**
- Parents have **zero real-time visibility** into attendance
- School owners want **technology** but can't afford dedicated IT systems
- **No affordable solution** exists in the local market (imported solutions cost PKR 500K–2M+)

### Target Segments

| Segment | Monthly Fee Range | # of Schools | Tech Readiness | Willingness to Pay |
|---------|-------------------|-------------|----------------|-------------------|
| **Tier 1: Premium** | PKR 15K–50K+ | ~5,000 | High | High (PKR 5K–15K/mo) |
| **Tier 2: Mid-Range** | PKR 3K–15K | ~40,000 | Medium | Medium (PKR 1K–5K/mo) |
| **Tier 3: Low-Cost** | PKR 500–3K | ~150,000+ | Low | Low (PKR 200–1K/mo) |

### Competitive Landscape

| Competitor | Price | Problem |
|-----------|-------|---------|
| RFID Systems | PKR 300K–1M+ setup | Expensive hardware, maintenance headaches |
| Biometric (fingerprint) | PKR 500K+ setup | Privacy concerns, slow for young kids |
| Imported SaaS (e.g., MyClassboard) | $50–200/mo | Too expensive, not localized, English-only |
| Manual registers | Free | Inaccurate, zero parent visibility, no reports |
| **AMS (us)** | PKR 0 setup, low monthly | Affordable, local, Urdu-ready, no hardware |

---

## 💰 Revenue Model

### Primary: SaaS Subscription (Per School Per Month)

| Plan | Monthly Price | What's Included |
|------|--------------|-----------------|
| **Free** | PKR 0 | Up to 50 students, basic attendance, 1 device |
| **Standard** | PKR 2,000–3,000 | Up to 300 students, WhatsApp notifications, 3 devices, monthly reports |
| **Professional** | PKR 5,000–8,000 | Up to 1,000 students, SMS + WhatsApp, unlimited devices, analytics dashboard, priority support |
| **Campus** | PKR 12,000–20,000 | Unlimited students, multi-branch, custom branding, API access, dedicated support |

> **Pricing logic:** A school charging PKR 5,000/month per student with 200 students earns PKR 1M/month. Our PKR 3,000/month plan is < 0.3% of their revenue — an easy decision.

### Secondary Revenue Streams

| Stream | Description | Revenue Potential |
|--------|-------------|-------------------|
| **ID Card Printing** | PVC ID cards with QR codes — PKR 50–100/card | PKR 25K–50K per school (200–500 students) |
| **Setup & Training** | On-site installation + guard training | PKR 5,000–15,000 one-time per school |
| **WhatsApp Notifications** | Per-message charge above free tier | PKR 0.50–1.00 per message |
| **Custom Reports** | Monthly/term-end attendance analytics PDFs | PKR 1,000–3,000/month |
| **Hardware Bundle (optional)** | Sell pre-configured tablets with case + stand | PKR 15K–25K per device (with markup) |

---

## 📊 Unit Economics

### Per School (Standard Plan — 200 students)

| Item | Amount |
|------|--------|
| **Monthly Revenue** | PKR 3,000 |
| Supabase cost (shared) | ~ PKR 0 (free tier, shared infra) |
| N8N hosting (shared) | ~ PKR 50 (allocated share) |
| WhatsApp API (200 messages/day) | ~ PKR 150/month |
| Support cost (allocated) | ~ PKR 300/month |
| **Monthly Profit Per School** | **PKR 2,500 (~83% margin)** |

### Scaling Math

| Milestone | Schools | Monthly Revenue | Monthly Profit |
|-----------|---------|----------------|----------------|
| **Year 1 Target** | 50 schools | PKR 150K | PKR 125K |
| **Year 2 Target** | 200 schools | PKR 600K | PKR 500K |
| **Year 3 Target** | 500 schools | PKR 1.5M | PKR 1.25M |
| **Dream Scale** | 2,000 schools | PKR 6M | PKR 5M |

> Add ID card printing revenue: 200 schools × PKR 35K avg = PKR 7M additional/year.

---

## 🚀 Go-To-Market Strategy

### Phase 1: Proof of Concept (Month 1–2)
- **Target**: 3–5 schools in your **personal network** (Karachi)
- **Offer**: **100% free** for 2 months
- **Goal**: Get testimonials, case study, iron out problems
- **Key metric**: > 90% daily usage by guards

### Phase 2: Local Launch (Month 3–6)
- **Target**: 20–50 schools in one city
- **Offer**: Free tier (50 students) + paid upgrades
- **Channels**:
  - School owner WhatsApp groups (massive in Pakistan)
  - Door-to-door demos to school principals — **live demo takes 5 minutes**
  - Facebook/Instagram ads targeting "school owner" interest
  - Partner with school supply shops and uniform vendors
- **Key tactic**: Show the **parent WhatsApp notification** — this sells itself

### Phase 3: City Expansion (Month 6–12)
- Hire **1 sales person per city** (commission-based: PKR 500/school signed)
- Target cities: Karachi → Lahore → Islamabad → Faisalabad → Multan
- Introduce the **Standard plan** as default with annual discount

### Phase 4: Scale (Year 2+)
- **School management system** upsell (fees, exams, results)
- **Education department partnerships** (government schools)
- **Franchise model** for city-level partnerships

---

## 🤝 Sales Approach

### The 5-Minute Demo

This is your **killer weapon**. Here's the script:

1. Walk into school with your phone
2. *"Let me show you something — it takes 2 minutes"*
3. Open Scanner PWA → scan a demo QR code
4. Show the attendance logged instantly in the dashboard
5. Show the WhatsApp message that goes to parents
6. *"How much do you spend on attendance registers every year?"*
7. *"This costs less than one month of register books."*

### Why Schools Say Yes

| Pain Point | Our Solution |
|-----------|--------------|
| *"Parents complain they don't know if child reached school"* | Instant WhatsApp notification on arrival |
| *"Teachers waste 10 minutes on roll call every class"* | Automatic gate-level attendance |
| *"Our attendance register is always incomplete"* | Digital records, can't miss |
| *"We can't afford expensive RFID systems"* | PKR 0 setup cost |
| *"Reports for education board take days to prepare"* | One-click monthly reports |

---

## 🏗️ What Needs To Be Built (Product Roadmap aligned with Revenue)

### v1 — Free Tier (Current)
- [x] QR Scanner PWA
- [x] N8N attendance backend
- [x] Supabase database
- [ ] QR code batch generator

### v2 — Standard Plan (Revenue starts here)
- [ ] Parent WhatsApp notifications (Meta Business API)
- [ ] Admin dashboard (attendance reports, daily summary)
- [ ] Multi-device support
- [ ] Monthly PDF reports (auto-generated)

### v3 — Professional Plan
- [ ] SMS notifications (for parents without WhatsApp)
- [ ] Analytics dashboard (trends, absenteeism patterns)
- [ ] Class-wise / section-wise attendance views
- [ ] Bulk student import (Excel/CSV upload)
- [ ] Urdu language support
- [ ] Mobile app for parents

### v4 — Campus Plan
- [ ] Multi-branch management
- [ ] Custom branding (school logo on PWA)
- [ ] API access for integration
- [ ] Leave management system
- [ ] Fee collection integration

---

## ⚠️ Key Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Schools won't pay** | No revenue | Free tier hooks them → upgrade pressure via limits |
| **Internet unreliable** | System fails at gate | Already solved — offline-first PWA with sync |
| **Guard can't use phone** | Adoption failure | Dead-simple UI + 10-min training + demo video |
| **Competition copies us** | Market share loss | Move fast, build relationships, add features |
| **WhatsApp API costs** | Margin squeeze | Pass through to schools or bundle in plan |
| **Supabase free tier limit** | Infrastructure crash | Migrate to self-hosted Postgres at 100+ schools |

---

## 💵 Investment Needed

### Bootstrap Option (PKR 0 — Current)

You already have everything running for free:
- N8N: Free cloud tier
- Supabase: Free tier (500MB, 50K rows)
- Hosting: Free (GitHub Pages / Vercel)
- Domain: Optional (~PKR 2,000/year)

### Growth Option (PKR 30K–50K)

| Item | Cost | Purpose |
|------|------|---------|
| Custom domain | PKR 2,000/yr | Professional branding |
| VPS for N8N (self-hosted) | PKR 3,000/mo | Handle 100+ schools |
| ID card printer | PKR 15,000–25,000 | Revenue stream |
| Marketing budget | PKR 10,000/mo | Facebook ads, printed flyers |
| PVC ID cards (bulk) | PKR 5,000 | First 500 cards stock |

---

## 📍 Summary: Why This Works in Pakistan

1. **Massive market** — 200K+ private schools, most without tech
2. **Zero competition** at this price point — we're the only free option
3. **WhatsApp is universal** — every parent already has it
4. **Low cost to serve** — near-zero marginal cost per school
5. **Recurring revenue** — monthly subscription = predictable income
6. **Clear upgrade path** — Free → Standard → Professional → Campus
7. **Physical touchpoint** — ID card printing creates a revenue + lock-in
8. **Network effects** — each school tells 5 others (school owner circles are tight)

---

> **Bottom line:** You've already built the hardest part — a working system at $0 cost. Now it's about packaging, pricing, and knocking on doors.
