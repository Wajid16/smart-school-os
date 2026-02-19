-- ============================================================
-- AMS Seed Data — Test school with sample students
-- Run AFTER schema.sql
-- ============================================================

-- Create a test school
INSERT INTO schools (id, name, address, contact_phone) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'ABC Public School', '123 Main Street, Karachi', '+923001234567');

-- Get the generated API key for this school:
-- SELECT api_key FROM schools WHERE id = 'a0000000-0000-0000-0000-000000000001';

-- School config
INSERT INTO config (school_id, school_start_time, late_threshold, attendance_window_end, timezone) VALUES
    ('a0000000-0000-0000-0000-000000000001', '08:30', '09:00', '09:30', 'Asia/Karachi');

-- Register a gate device
INSERT INTO devices (school_id, device_name) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Main Gate Tablet');

-- Sample students
INSERT INTO students (student_id, name, class, roll_no, parent_name, parent_phone, school_id) VALUES
    ('STU-001', 'Ahmed Khan',    '7-B', 15, 'Muhammad Khan',   '+923001111111', 'a0000000-0000-0000-0000-000000000001'),
    ('STU-002', 'Sara Ali',      '7-B',  8, 'Ali Hassan',      '+923002222222', 'a0000000-0000-0000-0000-000000000001'),
    ('STU-003', 'Bilal Ahmed',   '8-A', 22, 'Ahmed Raza',      '+923003333333', 'a0000000-0000-0000-0000-000000000001'),
    ('STU-004', 'Fatima Zahra',  '8-A',  3, 'Zahra Bibi',      '+923004444444', 'a0000000-0000-0000-0000-000000000001'),
    ('STU-005', 'Hassan Malik',  '9-C', 11, 'Malik Riaz',      '+923005555555', 'a0000000-0000-0000-0000-000000000001');
