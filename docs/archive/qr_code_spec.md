# QR Code Specification

> **Purpose:** Define the QR code format, generation, and printing for student ID cards

---

## QR Code Content

Each QR code contains a simple URL:

```
https://[N8N_DOMAIN]/webhook/attendance?token=[UNIQUE_TOKEN]
```

### Examples:
```
https://n8n.schoolname.com/webhook/attendance?token=a1b2c3d4
https://n8n.schoolname.com/webhook/attendance?token=e5f6g7h8
https://n8n.schoolname.com/webhook/attendance?token=i9j0k1l2
```

---

## Token Format

| Aspect | Specification |
|--------|---------------|
| **Length** | 8 characters |
| **Characters** | Alphanumeric (a-z, 0-9) |
| **Uniqueness** | Must be unique per student |
| **Generation** | Random or sequential with prefix |

### Token Examples:
```
a1b2c3d4
xy7z8w9v
stu00123
```

---

## QR Code Physical Specifications

| Aspect | Specification |
|--------|---------------|
| **Minimum Size** | 1.5 x 1.5 cm (for reliable scanning) |
| **Recommended Size** | 2 x 2 cm |
| **Error Correction** | Level M (15% recovery) |
| **Quiet Zone** | Minimum 4 modules (white border) |
| **Color** | Black on white (high contrast) |

---

## ID Card Layout

```
┌─────────────────────────────────────────┐
│                                         │
│           [SCHOOL LOGO]                 │
│         ABC PUBLIC SCHOOL               │
│                                         │
│  ┌──────────┐                          │
│  │  PHOTO   │    Name: Ahmed Khan      │
│  │          │    Class: 7-B            │
│  │          │    Roll No: 15           │
│  └──────────┘                          │
│                                         │
│           ┌─────────┐                  │
│           │ QR CODE │                  │
│           │         │                  │
│           └─────────┘                  │
│           STU-001                       │
│                                         │
└─────────────────────────────────────────┘

Card Size: 85.6 x 54 mm (standard credit card size)
QR Position: Bottom center
QR Size: 20 x 20 mm
```

---

## QR Code Generation Methods

### Method 1: Online Generator (Simple)
Use free online tools:
- [QR Code Generator](https://www.qr-code-generator.com/)
- [QRCode Monkey](https://www.qrcode-monkey.com/)

### Method 2: Google Sheets + QR Formula (Recommended)
Add a formula column in Google Sheets:

```
=IMAGE("https://api.qrserver.com/v1/create-qr-code/?size=150x150&data="&ENCODEURL(B2))
```

Where B2 contains the full URL.

### Method 3: Batch Generation Script
Use N8N workflow or Python script to generate QR codes in bulk.

---

## Security Considerations

| Risk | Mitigation |
|------|------------|
| Token guessing | Use random alphanumeric (not sequential) |
| URL sharing | One scan per day limit |
| Photocopy | Staff supervision at gate |

### Optional Security Enhancements:
1. **Add timestamp to URL** - Makes URL time-sensitive
2. **Add school ID** - For multi-school setups
3. **HMAC signature** - Cryptographic verification

### Enhanced URL Format (Optional):
```
https://n8n.school.com/webhook/attendance?token=a1b2c3d4&school=ABC
```

---

## Generation Workflow

### For New Students:
1. Add student to Google Sheets (Students sheet)
2. Generate unique 8-character token
3. Store token in `qr_token` column
4. Generate QR code image
5. Print on ID card

### Bulk Generation:
1. Export student list with tokens
2. Use batch QR generator
3. Match QR images to students
4. Print ID cards

---

## Testing QR Codes

Before printing:
1. Generate test QR code
2. Scan with phone camera
3. Verify URL opens correctly
4. Verify N8N webhook responds
5. Check Google Sheets logging
