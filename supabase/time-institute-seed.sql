-- ============================================================
-- AMS Seed Data — TIME Institute (Pilot Client)
-- The Institute of Management & Entrepreneurship, Hyderabad
-- Website: https://time.org.pk
-- Run AFTER schema.sql
-- ============================================================

-- ============================================================
-- QR ID FORMAT STANDARD (Production Level)
-- ============================================================
-- Format:  {SCHOOL_CODE}-{TYPE}-{NNNN}
-- Example: TIME-STF-0001
--
--   SCHOOL_CODE  →  3–4 uppercase letters, unique per school (assigned by you at onboarding)
--   TYPE         →  STD = Student | STF = Staff/Trainer | ADM = Admin/Management
--   NNNN         →  4-digit zero-padded sequence (0001–9999)
--
-- This format guarantees global uniqueness across all schools.
-- Even if 100 schools all have a "member #1", no two QR codes are identical.
-- The school code is readable by a human without a database lookup.
-- QR codes stay small and fast-scanning (14 chars max).
--
-- School code registry (add each new school here):
--   TIME  →  TIME Institute, Hyderabad
--   (next school gets assigned a 3–4 char code at onboarding)
-- ============================================================


-- ============================================================
-- 1. CREATE TIME INSTITUTE SCHOOL RECORD
-- ============================================================

INSERT INTO schools (id, name, address, contact_phone) VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'TIME Institute — The Institute of Management & Entrepreneurship',
    'Hyderabad, Sindh, Pakistan',
    NULL  -- Add Israr sahab contact when available
);

-- Retrieve generated API key after insert:
-- SELECT name, api_key FROM schools WHERE id = 'b0000000-0000-0000-0000-000000000001';
-- → Copy this API key into the Scanner PWA setup screen


-- ============================================================
-- 2. SCHOOL CONFIG
-- ============================================================

INSERT INTO config (
    school_id,
    school_start_time,
    late_threshold,
    attendance_window_end,
    notifications_enabled,
    notification_template,
    timezone
) VALUES (
    'b0000000-0000-0000-0000-000000000001',
    '09:00',   -- Sessions/classes start at 9 AM
    '09:15',   -- 15-minute grace period (professional institute standard)
    '10:00',   -- Attendance window closes at 10 AM
    FALSE,     -- Set TRUE once WhatsApp API is configured
    '{name} checked in at {time} ✅',
    'Asia/Karachi'
);


-- ============================================================
-- 3. REGISTER SCANNER DEVICE
-- ============================================================

INSERT INTO devices (school_id, device_name) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'TIME-Reception-01');


-- ============================================================
-- 4. STAFF MEMBERS (8 members from Master_List)
--
-- New IDs follow the production format: TIME-STF-NNNN
-- (replacing the old STD-10X sheet IDs)
--
-- "class" column → used for Department/Role in a training institute
-- "roll_no"      → sequential staff number
-- ============================================================

INSERT INTO students (student_id, name, class, roll_no, school_id, status) VALUES

    -- Leadership
    ('TIME-ADM-0001', 'Israr Hussain',    'Leadership',           1, 'b0000000-0000-0000-0000-000000000001', 'active'),

    -- Management & Operations
    ('TIME-ADM-0002', 'Rukhsar Ali',      'Management',           2, 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('TIME-ADM-0003', 'Khadija Brohi',    'Operations',           3, 'b0000000-0000-0000-0000-000000000001', 'active'),

    -- Training Staff
    ('TIME-STF-0001', 'Naveed Soomro',    'Training - AI',        4, 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('TIME-STF-0002', 'Rashid',           'Training - Marketing', 5, 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('TIME-STF-0003', 'Aqsa Memon',       'Training - English',   6, 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('TIME-STF-0004', 'Mushaf Kumbhar',   'Training - Web Dev',   7, 'b0000000-0000-0000-0000-000000000001', 'active'),

    -- Engineering / Technical
    ('TIME-ENG-0001', 'Wajid Javed',      'Engineering',          8, 'b0000000-0000-0000-0000-000000000001', 'active');

-- ============================================================
-- 5. VERIFY IMPORT
-- ============================================================
-- SELECT student_id, name, class FROM students
-- WHERE school_id = 'b0000000-0000-0000-0000-000000000001'
-- ORDER BY roll_no;
--
-- Expected output:
-- TIME-ADM-0001 | Israr Hussain    | Leadership
-- TIME-ADM-0002 | Rukhsar Ali      | Management
-- TIME-ADM-0003 | Khadija Brohi    | Operations
-- TIME-STF-0001 | Naveed Soomro    | Training - AI
-- TIME-STF-0002 | Rashid           | Training - Marketing
-- TIME-STF-0003 | Aqsa Memon       | Training - English
-- TIME-STF-0004 | Mushaf Kumbhar   | Training - Web Dev
-- TIME-ENG-0001 | Wajid Javed      | Engineering
