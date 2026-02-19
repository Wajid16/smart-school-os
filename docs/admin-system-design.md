# AMS Admin System Design (Internal)

## Strategic Shift
Instead of asking schools to manage data, **AMS (We)** manage the data.
- **Schools**: Provide raw data (Excel/CSV) + Use Scanner App.
- **AMS Team**: Cleans data, imports to DB, generates QRs, prints cards, delivers to school.

## Architecture: "Provider" vs "Client"

| Component | User | Purpose | Access |
|-----------|------|---------|--------|
| **Scanner PWA** | School Guard | Mark Attendance | Public URL (Kiosk) |
| **AMS Admin** | **AMS Staff** | Manage Schools, Import Data, Print QRs | **Private/Internal** |

## AMS Admin Tool Features

### 1. School Management
- Create new School (generates API Key & School ID).
- View/Manage capabilities.

### 2. Student Onboarding (Bulk Import)
- **Input**: Excel/CSV file (Name, Class, Roll No, Guardian Phone).
- **Process**:
  1. Parse file (client-side JS).
  2. Validate data.
  3. Bulk Insert into Supabase `students` table.
  4. Auto-generate `student_id` (e.g. `SCH-001-2026-0001`).

### 3. QR Generation & Printing
- Fetch students by School.
- Filter (e.g., "Class 9 only" or "New admissions only").
- **Generate**: Create QR cards (using the design we verified).
- **Print**: Batch print to PDF.

## Technical Implementation
We will upgrade the current `card-generator` into a full **AMS Admin Dashboard**.

- **Location**: `src/card-generator` (or rename to `src/admin`).
- **Tech**: HTML/JS + `xlsx` library (for Excel import) + Supabase.
- **Security**: This tool requires a **Service Role** or **High-Privilege** login (since it writes to DB). For v1, we can use the Supabase Admin/Service Key (kept local/secure) or implement basic Auth.

## Workflow
1. **Receive Excel** from School A.
2. Open **AMS Admin**.
3. Select "School A".
4. Upload Excel → "Import Students".
5. Go to "Print IDs" → Select All → Print.
6. Deliver Physical Cards & Scanner Setup to School A.
