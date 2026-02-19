-- ============================================================
-- AMS Database Schema for Supabase (PostgreSQL)
-- Deploy: Supabase SQL Editor → paste & run
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. SCHOOLS
-- ============================================================
CREATE TABLE schools (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name        TEXT NOT NULL,
    address     TEXT,
    contact_phone TEXT,
    api_key     TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE schools IS 'Each school gets a unique API key for their scanner devices';
COMMENT ON COLUMN schools.api_key IS 'Bearer token used by Scanner PWA to authenticate with N8N webhook';

-- ============================================================
-- 2. STUDENTS
-- ============================================================
CREATE TABLE students (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    student_id  TEXT NOT NULL,
    name        TEXT NOT NULL,
    class       TEXT NOT NULL,
    roll_no     INTEGER,
    parent_name TEXT,
    parent_phone TEXT,
    photo_url   TEXT,
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated')),
    school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(student_id, school_id)
);

CREATE INDEX idx_students_school ON students(school_id);
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_students_class ON students(school_id, class);

COMMENT ON TABLE students IS 'Student records — student_id is the value encoded in QR codes';
COMMENT ON COLUMN students.student_id IS 'e.g. STU-001 — this exact string is in the QR code';
COMMENT ON COLUMN students.status IS 'active students are scannable, inactive/graduated are ignored';

-- ============================================================
-- 3. ATTENDANCE
-- ============================================================
CREATE TABLE attendance (
    id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    check_in_time   TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'late')),
    device_id       TEXT,
    parent_notified BOOLEAN DEFAULT FALSE,
    school_id       UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(student_id, date)
);

CREATE INDEX idx_attendance_date ON attendance(school_id, date);
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);

COMMENT ON TABLE attendance IS 'One row per student per day — UNIQUE constraint prevents duplicates';
COMMENT ON COLUMN attendance.check_in_time IS 'Human-readable time e.g. 08:45 AM';
COMMENT ON COLUMN attendance.device_id IS 'Which scanner device recorded this — audit trail';

-- ============================================================
-- 4. CONFIG (School Settings)
-- ============================================================
CREATE TABLE config (
    id                      UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    school_id               UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE UNIQUE,
    school_start_time       TIME NOT NULL DEFAULT '08:30',
    late_threshold          TIME NOT NULL DEFAULT '09:00',
    attendance_window_end   TIME NOT NULL DEFAULT '09:30',
    notifications_enabled   BOOLEAN DEFAULT FALSE,
    notification_template   TEXT DEFAULT '{name} arrived at school at {time}',
    timezone                TEXT DEFAULT 'Asia/Karachi',
    created_at              TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE config IS 'One config row per school — school timing and notification settings';
COMMENT ON COLUMN config.late_threshold IS 'Students scanned after this time are marked Late';

-- ============================================================
-- 5. DEVICES (Registered Scanner Devices)
-- ============================================================
CREATE TABLE devices (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL,
    device_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE devices IS 'Registered scanner devices — deactivate to revoke access if stolen';
COMMENT ON COLUMN devices.device_token IS 'Optional per-device auth (v2). For v1, school API key is sufficient';

-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================
-- For v1 we use the N8N service role key which bypasses RLS.
-- Enable RLS when building a custom admin dashboard (v2+).

-- ALTER TABLE students ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE config ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
