-- =============================
-- Migration: Update appointment_status enum and default
-- Changes:
-- - New statuses: PENDING, APPROVED, IN_PROGRESS, REJECTED, CANCELLED, RESCHEDULED, NO_SHOW, COMPLETED
-- - Map old values: SCHEDULED -> PENDING, IN_PROGRESS -> APPROVED (existing IN_PROGRESS stays IN_PROGRESS)
-- - Set default to PENDING on appointments.status
-- - Preserve existing data via USING mapping
-- =============================

-- Drop existing appointment_status type if it exists, then recreate
DROP TYPE IF EXISTS appointment_status CASCADE;

-- Create appointment_status enum type
CREATE TYPE appointment_status AS ENUM (
    'PENDING', 'APPROVED', 'IN_PROGRESS', 'REJECTED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW', 'COMPLETED', 'EXPIRED'
);

-- 3. Data Mapping & Default (Run only if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'status') THEN
    ALTER TABLE appointments ALTER COLUMN status SET DEFAULT 'PENDING';
    UPDATE appointments SET status = 'PENDING' WHERE status::text = 'SCHEDULED' OR status::text = 'pending';
    UPDATE appointments SET status = 'APPROVED' WHERE status::text = 'active' OR status::text = 'approved';
  END IF;
END $$;

-- MEDISYNC: PostgreSQL Database Schema
-- This schema supports a web and mobile platform for integrated healthcare
-- appointments, queue management, and a management information system.

-- It is recommended to install the uuid-ossp extension for UUID generation.
-- You can do this by running: CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Ensure uuid-ossp is available for uuid_generate_v4()
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -------------------------------------------
-- ENUMERATED TYPES
-- Using ENUMs for fixed sets of values ensures data consistency.
-- -------------------------------------------

-- Drop existing types if they exist, then recreate
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS gender_type CASCADE;
DROP TYPE IF EXISTS relationship_type CASCADE;
DROP TYPE IF EXISTS queue_status CASCADE;
DROP TYPE IF EXISTS notification_type CASCADE;

CREATE TYPE user_role AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN', 'STAFF', 'SUPERADMIN');
CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE', 'OTHER', 'NON_BINARY', 'PREFER_NOT_TO_SAY');
CREATE TYPE relationship_type AS ENUM ('SELF', 'SON', 'DAUGHTER', 'SPOUSE', 'FATHER', 'MOTHER', 'BROTHER', 'SISTER', 'GRANDFATHER', 'GRANDMOTHER', 'UNCLE', 'AUNT', 'COUSIN', 'OTHER');
CREATE TYPE queue_status AS ENUM ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'DONE', 'CANCELLED', 'SKIPPED', 'EXPIRED');
CREATE TYPE notification_type AS ENUM ('APPOINTMENT_REMINDER', 'QUEUE_UPDATE', 'CHAT_MESSAGE', 'ANNOUNCEMENT');

-- Add SUPERADMIN to user_role if not present (safe migration)
DO $$
BEGIN
  ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'SUPERADMIN';
EXCEPTION
  WHEN duplicate_object THEN null;
  WHEN others THEN null; -- Ignore if type doesn't exist yet (handled by CREATE TYPE above for new DBs)
END $$;
-- appointment_status is already handled at the top of the file


-- -------------------------------------------
-- TABLE CLEANUP MIGRATION
-- -------------------------------------------
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS prescriptions CASCADE;
DROP TABLE IF EXISTS refresh_tokens CASCADE;
DROP TYPE IF EXISTS invoice_status CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS transaction_status CASCADE;
DROP TYPE IF EXISTS discount_type CASCADE;

-- -------------------------------------------
-- CORE TABLES
-- -------------------------------------------

-- Table: users
-- Stores login and basic profile information for all individuals.
DROP TABLE IF EXISTS users CASCADE;
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Made nullable for Google OAuth users
    role user_role NOT NULL,
    profile_picture_url TEXT,
    is_active BOOLEAN DEFAULT true,
    is_email_verified BOOLEAN DEFAULT false,
    email_verification_token VARCHAR(255),
    email_verification_expires TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    reset_password_token VARCHAR(255),
    reset_password_expires TIMESTAMPTZ,
    -- Google OAuth fields
    google_id VARCHAR(255) UNIQUE,
    auth_provider VARCHAR(20) DEFAULT 'email', -- 'email' or 'google'
    profile_completed BOOLEAN DEFAULT false
);
-- Index for faster email lookups during login
CREATE INDEX idx_users_email ON users(email);
-- Index for Google OAuth lookups
CREATE INDEX idx_users_google_id ON users(google_id);


-- Table: doctors
-- Extends the 'users' table with doctor-specific information.
DROP TABLE IF EXISTS doctors CASCADE;
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) UNIQUE,
    specialization VARCHAR(100) NOT NULL, -- Combined from specializations table
    license_number VARCHAR(50) UNIQUE NOT NULL,
    ptr VARCHAR(50), -- Professional Tax Receipt
    gender gender_type,
    date_of_birth DATE,
    bio TEXT,
    consultation_fee NUMERIC(10, 2) DEFAULT 0.00,
    -- Fixed schedule: 9 AM to 12 PM (12:00 PM)
    schedule_start_time TIME DEFAULT '09:00:00',
    schedule_end_time TIME DEFAULT '12:00:00',
    -- New scheduling controls (date-only booking support)
    days_open TEXT[] DEFAULT ARRAY['MON','TUE','WED','THU','FRI'],
    max_appointments_per_day INT DEFAULT 20,
    -- Additional professional info
    experience_years INT,
    clinic VARCHAR(150),
    education TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Index for quick lookup of doctors by specialization
CREATE INDEX idx_doctors_specialization ON doctors(specialization);


-- Table: patients
-- Stores patient information - can be self or dependents managed by a guardian
DROP TABLE IF EXISTS patients CASCADE;
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE, -- Guardian who manages this patient
    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    date_of_birth DATE,
    gender gender_type,
    address TEXT,
    relationship_to_user relationship_type DEFAULT 'SELF',
    profile_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migration: Update patients table for dependent patient support
DO $$
BEGIN
  -- Ensure patients.user_id is nullable to support staff-created patients without accounts yet
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'user_id'
  ) THEN
    BEGIN
      ALTER TABLE patients ALTER COLUMN user_id DROP NOT NULL;
    EXCEPTION WHEN others THEN
      -- ignore if already nullable
      NULL;
    END;
  END IF;

  -- Ensure citext extension exists for case-insensitive email
  PERFORM 1 FROM pg_extension WHERE extname = 'citext';
  IF NOT FOUND THEN
    CREATE EXTENSION IF NOT EXISTS citext;
  END IF;

  -- Add patients.email CITEXT UNIQUE if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'email'
  ) THEN
    ALTER TABLE patients ADD COLUMN email CITEXT UNIQUE;
  END IF;

  -- Add relationship_to_user column if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'relationship_to_user'
  ) THEN
    ALTER TABLE patients ADD COLUMN relationship_to_user relationship_type DEFAULT 'SELF';
  END IF;

  -- Add profile_completed column if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'profile_completed'
  ) THEN
    ALTER TABLE patients ADD COLUMN profile_completed BOOLEAN DEFAULT false;
  END IF;

  -- Remove UNIQUE constraint from phone_number to allow multiple patients per guardian
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'patients' 
    AND constraint_name LIKE '%phone_number%'
    AND constraint_type = 'UNIQUE'
  ) THEN
    ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_phone_number_key;
  END IF;
END $$;


-- Table: staff
-- Extends the 'users' table with staff-specific information.
DROP TABLE IF EXISTS staff CASCADE;
CREATE TABLE staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) UNIQUE,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    department VARCHAR(100),
    job_title VARCHAR(100),
    hire_date DATE NOT NULL,
    salary NUMERIC(10, 2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Index for quick lookup of staff by employee ID
CREATE INDEX idx_staff_employee_id ON staff(employee_id);
CREATE INDEX idx_staff_department ON staff(department);

-- Migration: add optional assigned_doctor_id reference for staff→doctor mapping
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'assigned_doctor_id'
  ) THEN
    ALTER TABLE staff ADD COLUMN assigned_doctor_id UUID REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Note: Removed complex permissions table - using simple role-based access instead


-- Note: Removed doctor_schedules table - all doctors have fixed 9 AM to 12 PM schedule
-- Migration block: add new doctor columns if missing for scheduling/capacity
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='days_open'
  ) THEN
    ALTER TABLE doctors ADD COLUMN days_open TEXT[] DEFAULT ARRAY['MON','TUE','WED','THU','FRI'];
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='max_appointments_per_day'
  ) THEN
    ALTER TABLE doctors ADD COLUMN max_appointments_per_day INT DEFAULT 20;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='experience_years'
  ) THEN
    ALTER TABLE doctors ADD COLUMN experience_years INT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='clinic'
  ) THEN
    ALTER TABLE doctors ADD COLUMN clinic VARCHAR(150);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='education'
  ) THEN
    ALTER TABLE doctors ADD COLUMN education TEXT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='gender'
  ) THEN
    ALTER TABLE doctors ADD COLUMN gender gender_type;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='date_of_birth'
  ) THEN
    ALTER TABLE doctors ADD COLUMN date_of_birth DATE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='address'
  ) THEN
    ALTER TABLE doctors ADD COLUMN address TEXT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='blackout_dates'
  ) THEN
    ALTER TABLE doctors ADD COLUMN blackout_dates DATE[];
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='ptr'
  ) THEN
    ALTER TABLE doctors ADD COLUMN ptr VARCHAR(50);
  END IF;
END $$;

-- Migration: Add missing personal info fields to staff table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='staff' AND column_name='gender'
  ) THEN
    ALTER TABLE staff ADD COLUMN gender gender_type;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='staff' AND column_name='date_of_birth'
  ) THEN
    ALTER TABLE staff ADD COLUMN date_of_birth DATE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='staff' AND column_name='address'
  ) THEN
    ALTER TABLE staff ADD COLUMN address TEXT;
  END IF;
END $$;

-- Table: doctor_exceptions
-- Stores specific days when doctors are unavailable (or available overrides).
-- Only stores exceptions - by default, all doctors are available 9 AM to 12 PM.
DROP TABLE IF EXISTS doctor_exceptions CASCADE;
CREATE TABLE doctor_exceptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    exception_date DATE NOT NULL,
    -- Enhanced: support multiple blocks per date; optional full-day closure
    is_available BOOLEAN NOT NULL DEFAULT true,
    is_closed BOOLEAN NOT NULL DEFAULT false, -- if true, the date is closed regardless of blocks
    start_time TIME, -- Optional block start; NULL allowed when is_closed=true
    end_time TIME,   -- Optional block end; NULL allowed when is_closed=true
    capacity_per_block INT, -- Optional capacity override for this specific block
    reason TEXT,     -- Optional reason
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_doctor_exceptions_doctor_id ON doctor_exceptions(doctor_id);
CREATE INDEX idx_doctor_exceptions_date ON doctor_exceptions(exception_date);
CREATE INDEX idx_doctor_exceptions_available ON doctor_exceptions(is_available);
-- Prevent duplicate blocks for same time window
CREATE UNIQUE INDEX IF NOT EXISTS uq_doctor_exception_block ON doctor_exceptions(doctor_id, exception_date, start_time, end_time) WHERE is_closed = false;

-- Function to check if a doctor is available on a specific date
-- Returns true if available, false if unavailable
-- All doctors are available 9 AM to 12 PM unless there's an exception
CREATE OR REPLACE FUNCTION is_doctor_available(doctor_uuid UUID, check_date DATE)
RETURNS BOOLEAN AS $$
DECLARE
    closed_override BOOLEAN;
    block_count INT;
    weekday_name TEXT;
    weekly_blocks INT;
BEGIN
    -- Any closed override for the date?
    SELECT EXISTS (
        SELECT 1 FROM doctor_exceptions
        WHERE doctor_id = doctor_uuid AND exception_date = check_date AND is_closed = true
    ) INTO closed_override;
    IF closed_override THEN
        RETURN false;
    END IF;

    -- If there are exception blocks for the date, availability depends on blocks existing
    SELECT COUNT(*) FROM doctor_exceptions
    WHERE doctor_id = doctor_uuid AND exception_date = check_date AND is_available = true AND is_closed = false
    INTO block_count;
    IF block_count > 0 THEN
        RETURN true;
    END IF;

    -- Otherwise, use weekly schedule blocks only
    weekday_name := UPPER(TO_CHAR(check_date, 'DY'));
    SELECT COUNT(*) FROM doctor_schedule_blocks
    WHERE doctor_id = doctor_uuid AND weekday = weekday_name
    INTO weekly_blocks;
    RETURN weekly_blocks > 0;
END;
$$ LANGUAGE plpgsql;

-- Function to get doctor's available time slots for a specific date
-- Returns available time slots based on exceptions
CREATE OR REPLACE FUNCTION get_doctor_available_slots(doctor_uuid UUID, check_date DATE)
RETURNS TABLE(
    start_time TIME,
    end_time TIME,
    is_available BOOLEAN
) AS $$
DECLARE
    weekday_name TEXT;
BEGIN
    -- If date is explicitly closed, return empty
    IF EXISTS (
        SELECT 1 FROM doctor_exceptions
        WHERE doctor_id = doctor_uuid AND exception_date = check_date AND is_closed = true
    ) THEN
        RETURN;
    END IF;

    -- If exception blocks exist for date, return them
    IF EXISTS (
        SELECT 1 FROM doctor_exceptions
        WHERE doctor_id = doctor_uuid AND exception_date = check_date AND is_available = true AND is_closed = false
    ) THEN
        RETURN QUERY
        SELECT start_time, end_time, true
        FROM doctor_exceptions
        WHERE doctor_id = doctor_uuid AND exception_date = check_date AND is_available = true AND is_closed = false
        ORDER BY start_time NULLS LAST;
        RETURN;
    END IF;

    -- Otherwise use weekly schedule blocks if present
    weekday_name := UPPER(TO_CHAR(check_date, 'DY'));
    IF EXISTS (
        SELECT 1 FROM doctor_schedule_blocks WHERE doctor_id = doctor_uuid AND weekday = weekday_name
    ) THEN
        RETURN QUERY
        SELECT start_time, end_time, true
        FROM doctor_schedule_blocks
        WHERE doctor_id = doctor_uuid AND weekday = weekday_name
        ORDER BY start_time;
        RETURN;
    END IF;

    -- No fallback to default static window
END;
$$ LANGUAGE plpgsql;

-- Migration: Drop legacy fixed-schedule columns from doctors (now superseded by weekly blocks + exceptions)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='schedule_start_time'
  ) THEN
    ALTER TABLE doctors DROP COLUMN schedule_start_time;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='schedule_end_time'
  ) THEN
    ALTER TABLE doctors DROP COLUMN schedule_end_time;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='days_open'
  ) THEN
    ALTER TABLE doctors DROP COLUMN days_open;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='max_appointments_per_day'
  ) THEN
    ALTER TABLE doctors DROP COLUMN max_appointments_per_day;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_name='doctors' AND column_name='blackout_dates'
  ) THEN
    ALTER TABLE doctors DROP COLUMN blackout_dates;
  END IF;
END $$;

-- New: recurring weekly schedule blocks
DROP TABLE IF EXISTS doctor_schedule_blocks CASCADE;
CREATE TABLE doctor_schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    weekday TEXT NOT NULL CHECK (weekday IN ('MON','TUE','WED','THU','FRI','SAT','SUN')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity_per_block INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_doctor_weekday_time UNIQUE (doctor_id, weekday, start_time, end_time)
);
CREATE INDEX IF NOT EXISTS idx_doctor_schedule_blocks_doctor ON doctor_schedule_blocks(doctor_id);

-- Table: messages
-- Stores chat messages between users
-- =============================
-- Migration: Clean messages table with recipients approach
-- Changes:
-- - Create clean messages table with ONLY: id, sender_id, sent_via_staff_id, content, created_at
-- - Create message_recipients table for who can see messages
-- =============================

-- Drop existing tables and recreate with clean structure
DROP TABLE IF EXISTS message_recipients CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS messages_backup CASCADE;

-- Create clean messages table (EXACTLY as specified)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID NOT NULL REFERENCES users(id),      -- Doctor or Staff
    sent_via_staff_id UUID REFERENCES users(id),       -- Staff if doctor sent via staff
    content TEXT,
    image_url TEXT,
    video_url TEXT,
    file_url TEXT,
    file_name TEXT,
    audio_url TEXT,
    duration INTEGER,
    is_edited BOOLEAN DEFAULT FALSE,
    last_edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create message_recipients table (EXACTLY as specified)
CREATE TABLE message_recipients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,          -- patient, staff, doctor
    role TEXT NOT NULL,             -- 'patient', 'staff', 'doctor'
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Create indexes for performance
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_sent_via_staff ON messages(sent_via_staff_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_message_recipients_message ON message_recipients(message_id);
CREATE INDEX idx_message_recipients_user ON message_recipients(user_id);
CREATE INDEX idx_message_recipients_role ON message_recipients(role);
CREATE INDEX idx_message_recipients_deleted ON message_recipients(is_deleted);

-- Composite indexes for fast conversation queries
CREATE INDEX IF NOT EXISTS idx_mr_user_msg_read ON message_recipients(user_id, message_id, is_read, is_deleted);
CREATE INDEX IF NOT EXISTS idx_mr_msg_user ON message_recipients(message_id, user_id);
CREATE INDEX IF NOT EXISTS idx_messages_via_staff_created ON messages(sent_via_staff_id, created_at DESC) WHERE sent_via_staff_id IS NOT NULL;

-- Migration: Add image_url to messages if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'messages' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE messages ADD COLUMN image_url TEXT;
  END IF;
END $$;

-- Clean messages and message_recipients tables created successfully

-- -------------------------------------------
-- TRANSACTIONAL TABLES
-- -------------------------------------------

-- Table: appointments
-- The core table for managing all appointment bookings.
DROP TABLE IF EXISTS appointments CASCADE;
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    status appointment_status DEFAULT 'PENDING',
    was_approved BOOLEAN DEFAULT FALSE,
    reason_for_visit TEXT,
    notes TEXT, -- Doctor's notes after consultation
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Indexes for common queries
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_date_status ON appointments(appointment_date, status);
CREATE INDEX idx_appointments_was_approved ON appointments(was_approved);


-- Table: queue
-- Migration to add was_approved if missing and backfill
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'was_approved') THEN
        ALTER TABLE appointments ADD COLUMN was_approved BOOLEAN DEFAULT FALSE;
        -- Backfill: everything that is currently APPROVED, COMPLETED, or NO_SHOW must have been approved
        UPDATE appointments SET was_approved = TRUE WHERE status IN ('APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW');
    END IF;
END $$;

-- Unified queue table for both walk-in and scheduled appointments
DROP TABLE IF EXISTS queue CASCADE;
CREATE TABLE queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    queue_type VARCHAR(20) NOT NULL CHECK (queue_type IN ('walk-in', 'appointment')),
    status queue_status DEFAULT 'WAITING',
    handled_by_staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_by_staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
    queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    queue_number INT NOT NULL,
    reason_for_visit TEXT,
    check_in_time TIMESTAMPTZ DEFAULT NOW(),
    consultation_start_time TIMESTAMPTZ,
    consultation_end_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_queue_doctor_date_number UNIQUE (doctor_id, queue_date, queue_number),
    was_arrived_before_skip BOOLEAN DEFAULT FALSE
);
-- Add indexes for dependent patient queries
CREATE INDEX idx_patients_user_id ON patients(user_id);
CREATE INDEX idx_patients_relationship ON patients(relationship_to_user);
CREATE INDEX idx_patients_profile_completed ON patients(profile_completed);
CREATE INDEX idx_queue_type ON queue(queue_type);
CREATE INDEX idx_queue_appointment_id ON queue(appointment_id);

-- Function to generate next queue number for a doctor on a specific date
-- This function ensures sequential numbering by taking MAX + 1.
-- It avoids "filling gaps" (e.g., if #1 is deleted, it won't reuse 1) as that is confusing for staff.
CREATE OR REPLACE FUNCTION get_next_queue_number(doctor_uuid UUID, queue_date_param DATE)
RETURNS INT AS $$
DECLARE
    max_number INT;
BEGIN
    SELECT COALESCE(MAX(queue_number), 0)
    INTO max_number
    FROM queue 
    WHERE doctor_id = doctor_uuid AND queue_date = queue_date_param;
    
    RETURN max_number + 1;
END;
$$ LANGUAGE plpgsql;

-- View to show unified queue status
-- This provides a unified view for queue management
CREATE VIEW combined_queue_status AS
SELECT 
    q.queue_type,
    q.id,
    q.doctor_id,
    q.queue_date,
    q.queue_number,
    q.status,
    p.user_id as patient_user_id,
    CASE 
        WHEN p.middle_name IS NOT NULL THEN p.first_name || ' ' || p.middle_name || ' ' || p.last_name
        ELSE p.first_name || ' ' || p.last_name
    END as patient_name,
    q.check_in_time,
    q.consultation_start_time,
    q.consultation_end_time,
    q.reason_for_visit,
    q.handled_by_staff_id,
    q.created_by_staff_id,
    q.created_at,
    q.updated_at
FROM queue q
JOIN patients p ON q.patient_id = p.id;

-- Helper view for current day queue status
CREATE VIEW current_day_queue AS
SELECT * FROM combined_queue_status 
WHERE queue_date = CURRENT_DATE
ORDER BY doctor_id, queue_number;

-- Helper view for doctor's current queue
CREATE VIEW doctor_current_queue AS
SELECT 
    d.id as doctor_id,
    CASE 
        WHEN d.middle_name IS NOT NULL THEN d.first_name || ' ' || d.middle_name || ' ' || d.last_name
        ELSE d.first_name || ' ' || d.last_name
    END as doctor_name,
    d.specialization,
    COUNT(CASE WHEN cqs.status = 'WAITING' THEN 1 END) as patients_waiting,
    COUNT(CASE WHEN cqs.status = 'SERVING' THEN 1 END) as patients_serving,
    COUNT(CASE WHEN cqs.status = 'DONE' THEN 1 END) as patients_finished,
    MAX(cqs.queue_number) as last_queue_number
FROM doctors d
LEFT JOIN combined_queue_status cqs ON d.id = cqs.doctor_id AND cqs.queue_date = CURRENT_DATE
GROUP BY d.id, d.first_name, d.middle_name, d.last_name, d.specialization;

-- Function to get patient's current queue status (both scheduled and walk-in)
CREATE OR REPLACE FUNCTION get_patient_queue_status(patient_uuid UUID)
RETURNS TABLE(
    queue_type TEXT,
    doctor_name TEXT,
    specialization TEXT,
    queue_number INT,
    status queue_status,
    people_ahead INT,
    estimated_wait_minutes INT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cqs.queue_type,
        CASE 
            WHEN d.middle_name IS NOT NULL THEN d.first_name || ' ' || d.middle_name || ' ' || d.last_name
            ELSE d.first_name || ' ' || d.last_name
        END as doctor_name,
        d.specialization,
        cqs.queue_number,
        cqs.status,
        (SELECT COUNT(*) FROM combined_queue_status 
         WHERE doctor_id = cqs.doctor_id 
         AND queue_date = cqs.queue_date 
         AND status = 'WAITING' 
         AND queue_number < cqs.queue_number) as people_ahead,
        CASE 
            WHEN cqs.status = 'WAITING' THEN 
                (SELECT COUNT(*) FROM combined_queue_status 
                 WHERE doctor_id = cqs.doctor_id 
                 AND queue_date = cqs.queue_date 
                 AND status = 'WAITING' 
                 AND queue_number < cqs.queue_number) * 15 -- Estimate 15 minutes per patient
            ELSE 0
        END as estimated_wait_minutes
    FROM combined_queue_status cqs
    JOIN doctors d ON cqs.doctor_id = d.id
    WHERE cqs.patient_user_id = patient_uuid
    AND cqs.queue_date = CURRENT_DATE
    AND cqs.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING');
END;
$$ LANGUAGE plpgsql;


-- Table: medical_cases
-- Represents a single illness thread / case card.
DROP TABLE IF EXISTS medical_cases CASCADE;
CREATE TABLE medical_cases (
    case_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: medical_records
-- Stores patient medical history and documents.
-- Each consultation = one record entry under a medical_case.
DROP TABLE IF EXISTS medical_records CASCADE;
CREATE TABLE medical_records (
    record_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES medical_cases(case_id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    
    visit_date TIMESTAMPTZ DEFAULT NOW(),
    visit_time TIME,
    vitals_id UUID REFERENCES patient_vitals(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    
    chief_complaint TEXT,
    subjective TEXT,
    objective TEXT,
    assessment TEXT,
    
    plan_diagnostics TEXT,
    plan_medications TEXT,
    plan_instructions TEXT,
    plan_notes TEXT,
    
    diagnosis TEXT,
    diagnosis_icd_codes JSONB DEFAULT '[]',
    
    -- Supports UNLIMITED file/image uploads for Laboratory Results and Attachments
    laboratory_results_urls TEXT[] DEFAULT '{}',
    
    follow_up_date DATE,
    follow_up_appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_medical_cases_patient_id ON medical_cases(patient_id);
CREATE INDEX idx_medical_records_case_id ON medical_records(case_id);
CREATE INDEX idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX idx_medical_records_doctor_id ON medical_records(doctor_id);
CREATE INDEX idx_medical_records_visit_date ON medical_records(visit_date);

-- Table: patient_vitals
-- Stores vital sign entries for patients, recorded by staff or doctors
DROP TABLE IF EXISTS patient_vitals CASCADE;
CREATE TABLE patient_vitals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    recorded_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    weight_kg NUMERIC(5,2) CHECK (weight_kg >= 0 AND weight_kg <= 500),
    height_cm NUMERIC(5,2) CHECK (height_cm >= 0 AND height_cm <= 300),
    systolic_bp INT CHECK (systolic_bp >= 50 AND systolic_bp <= 300),
    diastolic_bp INT CHECK (diastolic_bp >= 30 AND diastolic_bp <= 200),
    temperature_c NUMERIC(4,1) CHECK (temperature_c >= 30.0 AND temperature_c <= 45.0),
    heart_rate_bpm INT CHECK (heart_rate_bpm >= 0 AND heart_rate_bpm <= 300),
    respiratory_rate_bpm INT CHECK (respiratory_rate_bpm >= 0 AND respiratory_rate_bpm <= 100),
    oxygen_saturation_pct NUMERIC(5,2) CHECK (oxygen_saturation_pct >= 0 AND oxygen_saturation_pct <= 100),
    pain_scale NUMERIC(4,2) CHECK (pain_scale >= 0 AND pain_scale <= 10),
    blood_glucose NUMERIC(6,2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common vitals queries
CREATE INDEX IF NOT EXISTS idx_patient_vitals_patient_id ON patient_vitals(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_vitals_recorded_at ON patient_vitals(recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_vitals_recorded_by ON patient_vitals(recorded_by_user_id);

-- View: latest_patient_vitals (most recent vitals per patient with computed BMI)
CREATE OR REPLACE VIEW latest_patient_vitals AS
SELECT DISTINCT ON (pv.patient_id)
    pv.patient_id,
    pv.id AS vital_id,
    pv.recorded_at,
    pv.weight_kg,
    pv.height_cm,
    CASE 
      WHEN pv.weight_kg IS NOT NULL AND pv.height_cm IS NOT NULL AND pv.height_cm > 0
      THEN ROUND((pv.weight_kg / ((pv.height_cm/100.0)^2))::numeric, 2)
      ELSE NULL
    END AS bmi,
    pv.systolic_bp,
    pv.diastolic_bp,
    pv.temperature_c,
    pv.heart_rate_bpm,
    pv.respiratory_rate_bpm,
    pv.oxygen_saturation_pct,
    pv.pain_scale,
    pv.blood_glucose,
    pv.notes,
    pv.recorded_by_user_id
FROM patient_vitals pv
ORDER BY pv.patient_id, pv.recorded_at DESC;

-- -------------------------------------------
-- REAL-TIME FEATURES TABLES
-- -------------------------------------------

-- Notifications table
DROP TABLE IF EXISTS notifications CASCADE;
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    related_entity_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- Migration: Remove push_token column from notifications table
-- Since we now have a dedicated device_tokens table, remove the redundant push_token column
DO $$
BEGIN
  -- Check if push_token column exists in notifications table
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' 
    AND column_name = 'push_token'
    AND table_schema = 'public'
  ) THEN
    -- Drop the index first
    DROP INDEX IF EXISTS idx_notifications_push_token;
    
    -- Drop the column
    ALTER TABLE notifications DROP COLUMN push_token;
    
    RAISE NOTICE 'Removed push_token column from notifications table';
  END IF;
END $$;

-- -------------------------------------------
-- DEVICE TOKENS
-- -------------------------------------------

-- Stores Expo push tokens per user/device for mobile notifications
DROP TABLE IF EXISTS device_tokens CASCADE;
CREATE TABLE device_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expo_push_token TEXT NOT NULL,
    platform VARCHAR(20) NOT NULL, -- ios | android | web
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, expo_push_token)
);
CREATE INDEX idx_device_tokens_user_id ON device_tokens(user_id);

-- -------------------------------------------
-- PHARMACY INVENTORY MODULE - SIMPLIFIED
-- -------------------------------------------

-- Table: inventory_suppliers
DROP TABLE IF EXISTS inventory_suppliers CASCADE;
CREATE TABLE inventory_suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(20), -- Short code for batch generation (e.g., "MED")
    contact_person VARCHAR(100),
    phone_number VARCHAR(30),
    email VARCHAR(255),
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add code column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_suppliers' AND column_name = 'code'
  ) THEN
    ALTER TABLE inventory_suppliers ADD COLUMN code VARCHAR(20);
    CREATE INDEX IF NOT EXISTS idx_inventory_suppliers_code ON inventory_suppliers(code);
  END IF;
END $$;

-- Add is_active column to inventory_suppliers if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_suppliers' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE inventory_suppliers ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
  END IF;
END $$;

-- Table: inventory_products (simplified structure)
DROP TABLE IF EXISTS inventory_products CASCADE;
CREATE TABLE inventory_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_name VARCHAR(150) NOT NULL UNIQUE,          -- e.g., "Biogesic 500mg"
    generic_name VARCHAR(150) NOT NULL,        -- e.g., "Paracetamol"
    code VARCHAR(20),                          -- Short code for batch generation (e.g., "AMP" for Amoxicillin)
    category VARCHAR(100) NOT NULL,            -- e.g., "Over-the-Counter (OTC) Medicines"
    subcategory VARCHAR(100) NOT NULL,         -- e.g., "Analgesics & Antipyretics"
    supplier_id UUID REFERENCES inventory_suppliers(id) ON DELETE SET NULL,
    -- qty_on_hand removed - now tracked in inventory_stock_items.quantity_on_hand
    -- next_expiry removed - now tracked in inventory_stock_items.next_expiry
    reorder_point INT DEFAULT 0,               -- minimum stock threshold
    cost_price DECIMAL(10,2) NOT NULL,         -- purchase cost per unit
    sell_price DECIMAL(10,2) NOT NULL,         -- selling price per unit
      image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add code column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_products' AND column_name = 'code'
  ) THEN
    ALTER TABLE inventory_products ADD COLUMN code VARCHAR(20);
    CREATE INDEX IF NOT EXISTS idx_inventory_products_code ON inventory_products(code);
  END IF;
END $$;

-- Indexes for performance (basic indexes)
CREATE INDEX idx_inventory_products_supplier_id ON inventory_products(supplier_id);
CREATE INDEX idx_inventory_products_subcategory ON inventory_products(subcategory);
CREATE INDEX idx_inventory_products_brand_name ON inventory_products(brand_name);
CREATE INDEX idx_inventory_products_generic_name ON inventory_products(generic_name);
-- Note: idx_inventory_products_category will be created after qty_on_hand migration below

-- Table: inventory_product_batches REMOVED
-- Batch tracking is now handled by inventory_receive_stock_items (batch_no, expiry_date, quantity)

-- Table: inventory_stock_movements REMOVED
-- Stock movements are now tracked via inventory_receive_stock_items (receiving) and pos_sales (sales)
-- Batch tracking moved to inventory_receive_stock_items (batch_no, expiry_date)

-- Remove qty_on_hand column from inventory_products FIRST (before views are created)
DO $$
BEGIN
  -- Drop old views that might reference qty_on_hand
  DROP VIEW IF EXISTS inventory_low_stock CASCADE;
  DROP VIEW IF EXISTS inventory_expiring_soon CASCADE;
  DROP VIEW IF EXISTS inventory_total_inventory_value CASCADE;
  DROP VIEW IF EXISTS inventory_product_list CASCADE;
  DROP VIEW IF EXISTS inventory_stockout_items CASCADE;
  DROP VIEW IF EXISTS inventory_category_value_breakdown CASCADE;
  DROP VIEW IF EXISTS inventory_total_units_on_hand CASCADE;
  DROP VIEW IF EXISTS inventory_stock_on_hand CASCADE;
  
  -- Drop indexes that reference qty_on_hand
  DROP INDEX IF EXISTS idx_inventory_products_reorder;
  DROP INDEX IF EXISTS idx_inventory_products_active_qty;
  
  -- Drop the columns if they exist
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_products' AND column_name = 'qty_on_hand'
  ) THEN
    ALTER TABLE inventory_products DROP COLUMN qty_on_hand;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_products' AND column_name = 'next_expiry'
  ) THEN
    ALTER TABLE inventory_products DROP COLUMN next_expiry;
  END IF;
  
  -- Drop sell_price from inventory_stock_items if it exists (sell_price belongs in inventory_products)
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_stock_items' AND column_name = 'sell_price'
  ) THEN
    ALTER TABLE inventory_stock_items DROP COLUMN sell_price;
  END IF;
END $$;

-- Create inventory tables BEFORE views (views depend on them)
-- Header table: inventory_receive_stocks
DROP TABLE IF EXISTS inventory_receive_stocks CASCADE;
CREATE TABLE inventory_receive_stocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID REFERENCES inventory_suppliers(id) ON DELETE SET NULL,
  reference_no VARCHAR(100),
  receive_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  remarks TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure created_by FK allows NULL and doesn't fail if user doesn't exist
-- Drop and recreate the constraint to make it more lenient if needed
DO $$
BEGIN
  -- If the constraint exists with a different definition, this will handle it
  -- The ON DELETE SET NULL already allows NULL, so we just need to ensure proper handling
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'inventory_receive_stocks_created_by_fkey'
    AND table_name = 'inventory_receive_stocks'
  ) THEN
    -- Constraint exists, no need to recreate
    NULL;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_inventory_receive_stocks_supplier_id ON inventory_receive_stocks(supplier_id);
CREATE INDEX IF NOT EXISTS idx_inventory_receive_stocks_receive_date ON inventory_receive_stocks(receive_date);

-- Detail table: inventory_receive_stock_items
DROP TABLE IF EXISTS inventory_receive_stock_items CASCADE;
CREATE TABLE inventory_receive_stock_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  receive_stock_id UUID NOT NULL REFERENCES inventory_receive_stocks(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE RESTRICT,
  batch_no VARCHAR(100),
  expiry_date DATE,
  quantity INT NOT NULL CHECK (quantity >= 0),
  cost_price DECIMAL(10,2) NOT NULL CHECK (cost_price >= 0),
  subtotal DECIMAL(12,2) NOT NULL CHECK (subtotal >= 0)
);
CREATE INDEX IF NOT EXISTS idx_inventory_receive_items_receive_id ON inventory_receive_stock_items(receive_stock_id);
CREATE INDEX IF NOT EXISTS idx_inventory_receive_items_product_id ON inventory_receive_stock_items(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_receive_items_expiry ON inventory_receive_stock_items(expiry_date);

-- Live stock table: inventory_stock_items (batch-level tracking - one row per product+batch+cost combination)
DROP TABLE IF EXISTS inventory_stock_items CASCADE;
CREATE TABLE inventory_stock_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE CASCADE,
  batch_no VARCHAR(100) NOT NULL,            -- batch number from receive_stock_items
  quantity_on_hand INT NOT NULL DEFAULT 0,
  cost_price DECIMAL(10,2),                 -- cost price for this specific batch
  next_expiry DATE,                          -- expiry date for this batch
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, batch_no, cost_price)
);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_items_product_id ON inventory_stock_items(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_items_batch_no ON inventory_stock_items(batch_no);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_items_product_batch ON inventory_stock_items(product_id, batch_no);

-- Add batch_no column if it doesn't exist (migration)
DO $$
BEGIN
  -- Drop old unique constraint on product_id if it exists
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'inventory_stock_items_product_id_key'
  ) THEN
    ALTER TABLE inventory_stock_items DROP CONSTRAINT inventory_stock_items_product_id_key;
  END IF;
  
  -- Add batch_no column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'inventory_stock_items' AND column_name = 'batch_no'
  ) THEN
    ALTER TABLE inventory_stock_items ADD COLUMN batch_no VARCHAR(100);
  END IF;
  
  -- Create unique constraint/index handling NULL batch_no properly
  -- Use partial unique index for non-NULL batch_no, and separate handling for NULL
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_inventory_stock_items_unique_batch'
  ) THEN
    -- Partial unique index for non-NULL batch_no
    CREATE UNIQUE INDEX idx_inventory_stock_items_unique_batch 
    ON inventory_stock_items(product_id, batch_no, cost_price) 
    WHERE batch_no IS NOT NULL;
  END IF;
  
  -- Create indexes if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_inventory_stock_items_batch_no'
  ) THEN
    CREATE INDEX idx_inventory_stock_items_batch_no ON inventory_stock_items(batch_no);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_inventory_stock_items_product_batch'
  ) THEN
    CREATE INDEX idx_inventory_stock_items_product_batch ON inventory_stock_items(product_id, batch_no);
  END IF;
END $$;

-- Function to generate automatic batch number: {SupplierCode}-{ProductCode}-{YYYYMMDD}-{Incremental}
-- MUST be created BEFORE the trigger that uses it
CREATE OR REPLACE FUNCTION inventory_generate_batch_no(
  p_receive_stock_id UUID,
  p_product_id UUID,
  p_receive_date DATE,
  p_supplier_id UUID DEFAULT NULL
)
RETURNS VARCHAR(100) AS $$
DECLARE
  v_supplier_code VARCHAR(20);
  v_product_code VARCHAR(20);
  v_date_str VARCHAR(8);
  v_incremental INT;
  v_batch_no VARCHAR(100);
  v_existing_count INT := 0;
  v_same_transaction_count INT := 0;
BEGIN
  -- Get supplier code (use first 3 chars of name if code is NULL)
  SELECT COALESCE(code, UPPER(SUBSTRING(name FROM 1 FOR 3)), 'SUP') INTO v_supplier_code
  FROM inventory_suppliers
  WHERE id = p_supplier_id
  LIMIT 1;
  
  -- Default to 'SUP' if supplier not found
  IF v_supplier_code IS NULL THEN
    v_supplier_code := 'SUP';
  END IF;
  
  -- Get product code (use first 3 chars of brand_name if code is NULL)
  SELECT COALESCE(code, UPPER(SUBSTRING(brand_name FROM 1 FOR 3)), 'PRD') INTO v_product_code
  FROM inventory_products
  WHERE id = p_product_id
  LIMIT 1;
  
  -- Default to 'PRD' if product not found
  IF v_product_code IS NULL THEN
    v_product_code := 'PRD';
  END IF;
  
  -- Format date as YYYYMMDD
  v_date_str := TO_CHAR(p_receive_date, 'YYYYMMDD');
  
  -- Count batches from other receive_stocks (committed transactions) for same product on same day
  SELECT COALESCE(COUNT(*), 0) INTO v_existing_count
  FROM inventory_receive_stock_items rsi
  INNER JOIN inventory_receive_stocks rs ON rsi.receive_stock_id = rs.id
  WHERE rsi.product_id = p_product_id
    AND rs.receive_date = p_receive_date
    AND (p_receive_stock_id IS NULL OR rsi.receive_stock_id != p_receive_stock_id);
  
  -- Count items in the same transaction (same receive_stock_id) for the same product
  -- This ensures sequential numbering within the same receiving transaction
  IF p_receive_stock_id IS NOT NULL THEN
    SELECT COALESCE(COUNT(*), 0) INTO v_same_transaction_count
    FROM inventory_receive_stock_items rsi
    WHERE rsi.receive_stock_id = p_receive_stock_id
      AND rsi.product_id = p_product_id;
  END IF;
  
  -- Incremental = existing from other transactions + items already in this transaction + 1 (current item)
  v_incremental := v_existing_count + v_same_transaction_count + 1;
  
  -- Format incremental as 2-digit (01, 02, etc.)
  v_batch_no := v_supplier_code || '-' || v_product_code || '-' || v_date_str || '-' || LPAD(v_incremental::TEXT, 2, '0');
  
  RETURN v_batch_no;
END;
$$ LANGUAGE plpgsql;

-- Trigger functions for inventory_receive_stock_items (needed before views that might reference them)
-- Ensure subtotal stays in sync = quantity * cost_price
CREATE OR REPLACE FUNCTION inventory_receive_item_set_subtotal()
RETURNS TRIGGER AS $$
DECLARE
  v_receive_date DATE;
  v_supplier_id UUID;
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    NEW.subtotal := COALESCE(NEW.quantity,0) * COALESCE(NEW.cost_price,0);
    
    -- Auto-generate batch_no if not provided (NULL or empty string)
    IF NEW.batch_no IS NULL OR TRIM(COALESCE(NEW.batch_no, '')) = '' THEN
      -- Get receive_date and supplier_id from parent receive_stocks
      SELECT rs.receive_date, rs.supplier_id INTO v_receive_date, v_supplier_id
      FROM inventory_receive_stocks rs
      WHERE rs.id = NEW.receive_stock_id;
      
      -- Only generate if we have valid data
      IF v_receive_date IS NOT NULL AND NEW.product_id IS NOT NULL THEN
        -- Generate batch number (function must exist before this trigger)
        NEW.batch_no := inventory_generate_batch_no(
          NEW.receive_stock_id,
          NEW.product_id,
          v_receive_date,
          v_supplier_id
        );
      ELSE
        -- Fallback: generate a simple batch number using product ID substring
        NEW.batch_no := 'BATCH-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || SUBSTRING(REPLACE(NEW.product_id::TEXT, '-', ''), 1, 8);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_inventory_receive_item_set_subtotal_ins ON inventory_receive_stock_items;
CREATE TRIGGER trg_inventory_receive_item_set_subtotal_ins
BEFORE INSERT ON inventory_receive_stock_items
FOR EACH ROW EXECUTE FUNCTION inventory_receive_item_set_subtotal();

DROP TRIGGER IF EXISTS trg_inventory_receive_item_set_subtotal_upd ON inventory_receive_stock_items;
CREATE TRIGGER trg_inventory_receive_item_set_subtotal_upd
BEFORE UPDATE ON inventory_receive_stock_items
FOR EACH ROW EXECUTE FUNCTION inventory_receive_item_set_subtotal();

-- Recalculate header total_cost from its items
CREATE OR REPLACE FUNCTION inventory_recalc_receive_total(p_receive_id UUID)
RETURNS VOID AS $$
DECLARE
  v_total DECIMAL(12,2);
BEGIN
  SELECT COALESCE(SUM(subtotal),0) INTO v_total
  FROM inventory_receive_stock_items
  WHERE receive_stock_id = p_receive_id;

  UPDATE inventory_receive_stocks
  SET total_cost = v_total
  WHERE id = p_receive_id;
END;
$$ LANGUAGE plpgsql;

-- Drop old trigger and function (order matters - drop trigger first, then function)
DROP TRIGGER IF EXISTS trg_inventory_handle_receive_item_change ON inventory_receive_stock_items;
DROP FUNCTION IF EXISTS inventory_handle_receive_item_change() CASCADE;

-- Trigger to update inventory_stock_items when receive_stock_items are inserted/updated/deleted
CREATE OR REPLACE FUNCTION inventory_handle_receive_item_change()
RETURNS TRIGGER AS $$
DECLARE
  v_batch_no VARCHAR(100);
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Batch_no should be set by BEFORE trigger, but ensure it's not NULL
    v_batch_no := COALESCE(NEW.batch_no, '');
    IF v_batch_no = '' OR v_batch_no IS NULL THEN
      -- This shouldn't happen if BEFORE trigger works, but provide fallback
      v_batch_no := 'BATCH-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || SUBSTRING(REPLACE(NEW.product_id::TEXT, '-', ''), 1, 8);
    END IF;
    
    -- Call batch-level update function when item is received
    PERFORM inventory_update_stock_items_on_receive(
      NEW.product_id,
      v_batch_no,
      NEW.quantity,
      NEW.cost_price,
      NEW.expiry_date
    );
    -- Recalculate header total
    PERFORM inventory_recalc_receive_total(NEW.receive_stock_id);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Handle quantity/cost changes: decrement old, increment new
    IF OLD.quantity > 0 AND OLD.batch_no IS NOT NULL AND TRIM(COALESCE(OLD.batch_no, '')) != '' THEN
      -- Decrement old batch
      UPDATE inventory_stock_items
      SET quantity_on_hand = GREATEST(0, quantity_on_hand - OLD.quantity),
          last_updated = NOW()
      WHERE product_id = OLD.product_id
        AND batch_no = OLD.batch_no
        AND cost_price = OLD.cost_price;
    END IF;
    
    -- Ensure NEW.batch_no is set
    v_batch_no := COALESCE(NEW.batch_no, '');
    IF v_batch_no = '' OR v_batch_no IS NULL THEN
      v_batch_no := 'BATCH-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || SUBSTRING(REPLACE(NEW.product_id::TEXT, '-', ''), 1, 8);
    END IF;
    
    -- Increment new batch
    PERFORM inventory_update_stock_items_on_receive(
      NEW.product_id,
      v_batch_no,
      NEW.quantity,
      NEW.cost_price,
      NEW.expiry_date
    );
    -- Recalculate header total
    PERFORM inventory_recalc_receive_total(NEW.receive_stock_id);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement stock when receive item is deleted
    IF OLD.quantity > 0 AND OLD.batch_no IS NOT NULL THEN
      UPDATE inventory_stock_items
      SET quantity_on_hand = GREATEST(0, quantity_on_hand - OLD.quantity),
          last_updated = NOW()
      WHERE product_id = OLD.product_id
        AND batch_no = OLD.batch_no
        AND cost_price = OLD.cost_price;
    END IF;
    -- Recalculate header total
    PERFORM inventory_recalc_receive_total(OLD.receive_stock_id);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_inventory_handle_receive_item_change ON inventory_receive_stock_items;
CREATE TRIGGER trg_inventory_handle_receive_item_change
AFTER INSERT OR UPDATE OR DELETE ON inventory_receive_stock_items
FOR EACH ROW EXECUTE FUNCTION inventory_handle_receive_item_change();

-- Drop old version of function if it exists (with old signature)
DROP FUNCTION IF EXISTS inventory_update_stock_items_on_receive(UUID, INTEGER, NUMERIC, DATE) CASCADE;
DROP FUNCTION IF EXISTS inventory_update_stock_items_on_receive(UUID, VARCHAR, INTEGER, NUMERIC, DATE) CASCADE;

-- Update inventory_stock_items when receiving stock (batch-level logic)
CREATE OR REPLACE FUNCTION inventory_update_stock_items_on_receive(
  p_product_id UUID, 
  p_batch_no VARCHAR(100), 
  p_quantity INT, 
  p_cost DECIMAL, 
  p_expiry DATE DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_existing_batch_id UUID;
  v_existing_cost DECIMAL(10,2);
BEGIN
  -- Ensure batch_no is never NULL (should be auto-generated by BEFORE trigger, but handle edge case)
  IF p_batch_no IS NULL OR TRIM(COALESCE(p_batch_no, '')) = '' THEN
    p_batch_no := 'BATCH-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || SUBSTRING(REPLACE(p_product_id::TEXT, '-', ''), 1, 8);
  END IF;
  
  -- Check if batch exists with same product_id, batch_no, and cost_price
  SELECT id, cost_price INTO v_existing_batch_id, v_existing_cost
  FROM inventory_stock_items
  WHERE product_id = p_product_id 
    AND batch_no = p_batch_no
    AND cost_price = p_cost;
  
  IF v_existing_batch_id IS NOT NULL THEN
    -- Batch exists with same cost: update quantity
    UPDATE inventory_stock_items
    SET 
      quantity_on_hand = quantity_on_hand + COALESCE(p_quantity, 0),
      next_expiry = LEAST(COALESCE(next_expiry, p_expiry), COALESCE(p_expiry, next_expiry)),
      last_updated = NOW()
    WHERE id = v_existing_batch_id;
  ELSE
    -- No matching batch: create new row
    -- Use ON CONFLICT with partial unique index (for non-NULL batch_no)
    BEGIN
      INSERT INTO inventory_stock_items(
        product_id, 
        batch_no, 
        quantity_on_hand, 
        cost_price, 
        next_expiry, 
        last_updated
      )
      VALUES (
        p_product_id, 
        p_batch_no, 
        COALESCE(p_quantity, 0), 
        p_cost, 
        p_expiry, 
        NOW()
      );
    EXCEPTION
      WHEN unique_violation THEN
        -- If conflict occurs (shouldn't happen due to SELECT check), update instead
        UPDATE inventory_stock_items
        SET 
          quantity_on_hand = quantity_on_hand + COALESCE(p_quantity, 0),
          next_expiry = LEAST(COALESCE(next_expiry, p_expiry), COALESCE(p_expiry, next_expiry)),
          last_updated = NOW()
        WHERE product_id = p_product_id 
          AND batch_no = p_batch_no
          AND cost_price = p_cost;
    END;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Recreate indexes without qty_on_hand reference
CREATE INDEX IF NOT EXISTS idx_inventory_products_category ON inventory_products(category) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_dashboard_stats ON inventory_products(is_active, reorder_point, cost_price) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_products_reorder ON inventory_products(reorder_point) WHERE is_active = true;

-- View: inventory_low_stock (products below reorder point - aggregated across all batches)
CREATE OR REPLACE VIEW inventory_low_stock AS
SELECT 
    p.id AS product_id, 
    p.brand_name, 
    p.generic_name,
    p.category,
    p.subcategory,
    COALESCE(SUM(si.quantity_on_hand), 0) AS qty_on_hand,
    p.reorder_point
FROM inventory_products p
LEFT JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true
GROUP BY p.id, p.brand_name, p.generic_name, p.category, p.subcategory, p.reorder_point
HAVING COALESCE(SUM(si.quantity_on_hand), 0) <= p.reorder_point
ORDER BY COALESCE(SUM(si.quantity_on_hand), 0) ASC;

-- View: inventory_expiring_soon (products expiring within 60 days)
CREATE OR REPLACE VIEW inventory_expiring_soon AS
SELECT 
    p.id AS product_id, 
    p.brand_name, 
    p.generic_name,
    p.category,
    p.subcategory,
    i.batch_no AS batch_number, 
    i.expiry_date, 
    i.quantity
FROM inventory_receive_stock_items i
JOIN inventory_products p ON i.product_id = p.id
WHERE i.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '60 days')
AND p.is_active = true
ORDER BY i.expiry_date ASC;

-- View: inventory_total_inventory_value (uses batch cost_price, not product cost_price)
CREATE OR REPLACE VIEW inventory_total_inventory_value AS
SELECT COALESCE(SUM(si.cost_price * si.quantity_on_hand), 0) AS total_value
FROM inventory_products p
INNER JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true;

-- View: inventory_supplier_list
CREATE OR REPLACE VIEW inventory_supplier_list AS
SELECT id, name, contact_person, phone_number, email, address FROM inventory_suppliers;

-- View: inventory_product_list (simplified)
CREATE OR REPLACE VIEW inventory_product_list AS
SELECT 
  p.id,
    p.brand_name,
  p.generic_name,
    p.category,
    p.subcategory,
  s.name AS supplier,
    COALESCE(SUM(si.quantity_on_hand), 0) AS qty_on_hand,
    p.sell_price,
  p.cost_price,
  p.reorder_point,
    MIN(si.next_expiry) AS next_expiry,
    p.is_active
FROM inventory_products p
LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
LEFT JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true
GROUP BY p.id, p.brand_name, p.generic_name, p.category, p.subcategory, s.name, p.sell_price, p.cost_price, p.reorder_point, p.is_active
ORDER BY p.brand_name ASC;

-- Seed sample suppliers
INSERT INTO inventory_suppliers(name, contact_person, phone_number, email, address) VALUES
('United Pharma', 'Sales Team', '+63 917 000 1111', 'sales@unitedpharma.ph', 'Taguig, Metro Manila'),
('MedExpress Distributors', 'Accounts', '+63 917 000 2222', 'orders@medexpress.ph', 'Makati, Metro Manila'),
('RX Wholesale', 'Support', '+63 917 000 3333', 'support@rxwholesale.ph', 'Quezon City, Metro Manila')
ON CONFLICT DO NOTHING;

-- Seed sample products (simplified structure) - qty_on_hand and next_expiry removed, will be in inventory_stock_items
INSERT INTO inventory_products (brand_name, generic_name, category, subcategory, supplier_id, reorder_point, cost_price, sell_price) VALUES
('Biogesic 500mg', 'Paracetamol', 'Over-the-Counter (OTC) Medicines', 'Analgesics & Antipyretics', 
 (SELECT id FROM inventory_suppliers WHERE name='United Pharma'), 100, 1.50, 3.00),

('Amoxicillin 500mg', 'Amoxicillin', 'Prescription Medicines (Rx)', 'Antibiotics', 
 (SELECT id FROM inventory_suppliers WHERE name='MedExpress Distributors'), 50, 6.00, 10.00),

('Ventolin Inhaler', 'Salbutamol', 'Prescription Medicines (Rx)', 'Respiratory', 
 (SELECT id FROM inventory_suppliers WHERE name='RX Wholesale'), 10, 180.00, 240.00),

('Omeprazole 20mg', 'Omeprazole', 'Prescription Medicines (Rx)', 'Gastrointestinal', 
 (SELECT id FROM inventory_suppliers WHERE name='United Pharma'), 40, 6.00, 12.00),

('Cetirizine 10mg', 'Cetirizine', 'Over-the-Counter (OTC) Medicines', 'Allergy & Antihistamines', 
 (SELECT id FROM inventory_suppliers WHERE name='MedExpress Distributors'), 60, 3.00, 6.00),

 ('Ascorbic Acid 500mg', 'Vitamin C (Ascorbic Acid)', 'Vitamins & Supplements', 'Single Vitamins', 
 (SELECT id FROM inventory_suppliers WHERE name='RX Wholesale'), 80, 2.00, 5.00)
ON CONFLICT DO NOTHING;
-- View: inventory_stockout_items (products with zero quantity)
CREATE OR REPLACE VIEW inventory_stockout_items AS
SELECT p.id AS product_id, p.brand_name, p.generic_name, p.category, p.subcategory
FROM inventory_products p
LEFT JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true AND COALESCE(si.quantity_on_hand, 0) = 0;

-- View: inventory_category_value_breakdown
CREATE OR REPLACE VIEW inventory_category_value_breakdown AS
SELECT 
    p.category, 
    COALESCE(SUM(p.cost_price * COALESCE(si.quantity_on_hand, 0)), 0) AS value
FROM inventory_products p
LEFT JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true
GROUP BY p.category
ORDER BY value DESC;

-- View: inventory_total_units_on_hand
CREATE OR REPLACE VIEW inventory_total_units_on_hand AS
SELECT COALESCE(SUM(si.quantity_on_hand), 0) AS total_units
FROM inventory_products p
LEFT JOIN inventory_stock_items si ON si.product_id = p.id
WHERE p.is_active = true;

-- Remove legacy tables not used by inventory module anymore
DO $$
BEGIN
  -- Drop inventory_stock_movements
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'inventory_stock_movements'
  ) THEN
    DROP TABLE inventory_stock_movements CASCADE;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_type t WHERE t.typname = 'inventory_stock_movement_type'
  ) THEN
    DROP TYPE inventory_stock_movement_type;
  END IF;
  
  -- Drop inventory_product_batches (batch tracking now in inventory_receive_stock_items)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'inventory_product_batches'
  ) THEN
    DROP TABLE inventory_product_batches CASCADE;
  END IF;
END $$;

-- -------------------------------------------
-- POS TABLES
-- -------------------------------------------

-- Table: pos_sales (Header / Transaction)
-- Represents one full transaction (like one receipt or invoice)
DROP TABLE IF EXISTS pos_sales CASCADE;
CREATE TABLE pos_sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    payment_type VARCHAR(20) NOT NULL DEFAULT 'cash', -- cash only
    cash_received NUMERIC(10, 2) NOT NULL,
    change_given NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: pos_sales_items (Line Items)
-- Represents each product sold within that transaction
DROP TABLE IF EXISTS pos_sales_items CASCADE;
CREATE TABLE pos_sales_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_id UUID NOT NULL REFERENCES pos_sales(id) ON DELETE CASCADE,
    product_id UUID REFERENCES inventory_products(id) ON DELETE SET NULL,
    batch_no VARCHAR(100), -- batch from which stock is deducted
    quantity INTEGER NOT NULL DEFAULT 1,
    sell_price NUMERIC(10, 2) NOT NULL, -- price per unit at time of sale
    subtotal NUMERIC(10, 2) NOT NULL, -- quantity × sell_price
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migration: Convert old pos_sales structure to new structure
DO $$
DECLARE
    v_old_table_exists BOOLEAN;
    v_new_table_exists BOOLEAN;
BEGIN
    -- Check if old pos_sales table exists with old structure
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'pos_sales' AND column_name = 'transaction_number'
    ) INTO v_old_table_exists;
  
    -- Check if new tables already exist
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'pos_sales_items'
    ) INTO v_new_table_exists;
    
    -- Only migrate if old structure exists and new doesn't
    IF v_old_table_exists AND NOT v_new_table_exists THEN
        -- Create temporary table to hold unique transactions
        CREATE TEMP TABLE temp_sales_headers AS
        SELECT DISTINCT ON (transaction_number)
            transaction_number,
            MIN(created_at) as sale_date,
            MAX(total_amount) as total_amount,
            MAX(payment_method::text) as payment_type,
            MAX(cash_received) as cash_received,
            MAX(change_given) as change_given,
            MAX(cashier_id) as created_by,
            MIN(created_at) as created_at
        FROM pos_sales
        GROUP BY transaction_number, created_at;
        
        -- Insert headers into new pos_sales table
        INSERT INTO pos_sales (id, sale_date, total_amount, payment_type, cash_received, change_given, created_by, created_at)
        SELECT 
            uuid_generate_v4(),
            sale_date,
            total_amount,
            COALESCE(payment_type, 'cash'),
            COALESCE(cash_received, 0),
            COALESCE(change_given, 0),
            created_by,
            created_at
        FROM temp_sales_headers;
        
        -- Insert line items into pos_sales_items
        INSERT INTO pos_sales_items (sale_id, product_id, batch_no, quantity, sell_price, subtotal, created_at)
        SELECT 
            s.id,
            ps.product_id,
            ps.batch_no,
            ps.quantity,
            ps.unit_price,
            ps.line_total,
            ps.created_at
        FROM pos_sales ps
        JOIN temp_sales_headers t ON ps.transaction_number = t.transaction_number
        JOIN pos_sales s ON s.sale_date = t.sale_date AND s.total_amount = t.total_amount AND s.created_by = t.created_by
        WHERE ps.product_id IS NOT NULL;
        
        DROP TABLE temp_sales_headers;
        
        -- Drop old pos_sales table
        DROP TABLE pos_sales CASCADE;
        
        -- Recreate new pos_sales table
        CREATE TABLE pos_sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
            payment_type VARCHAR(20) NOT NULL DEFAULT 'cash',
            cash_received NUMERIC(10, 2) NOT NULL,
            change_given NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
            created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
    END IF;
END $$;

-- Ensure tables exist with correct structure (idempotent)
DO $$
BEGIN
    -- Ensure pos_sales has correct structure
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pos_sales' AND column_name = 'sale_date'
    ) THEN
        -- Drop and recreate if structure is wrong
        DROP TABLE IF EXISTS pos_sales CASCADE;
        CREATE TABLE pos_sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
            payment_type VARCHAR(20) NOT NULL DEFAULT 'cash',
            cash_received NUMERIC(10, 2) NOT NULL,
            change_given NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
            created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
            created_at TIMESTAMPTZ DEFAULT NOW()
);
    END IF;
    
    -- Ensure pos_sales_items exists
    IF NOT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'pos_sales_items'
    ) THEN
        CREATE TABLE pos_sales_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            sale_id UUID NOT NULL REFERENCES pos_sales(id) ON DELETE CASCADE,
            product_id UUID REFERENCES inventory_products(id) ON DELETE SET NULL,
            batch_no VARCHAR(100),
            quantity INTEGER NOT NULL DEFAULT 1,
            sell_price NUMERIC(10, 2) NOT NULL,
            subtotal NUMERIC(10, 2) NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
    END IF;
END $$;

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_pos_sales_date ON pos_sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_pos_sales_created_by ON pos_sales(created_by);
CREATE INDEX IF NOT EXISTS idx_pos_sales_items_sale_id ON pos_sales_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_pos_sales_items_product_id ON pos_sales_items(product_id);
CREATE INDEX IF NOT EXISTS idx_pos_sales_items_batch_no ON pos_sales_items(batch_no);

-- Drop other POS tables if they exist (removed per requirements)
DROP TABLE IF EXISTS pos_hold_transactions CASCADE;
DROP TABLE IF EXISTS pos_discounts CASCADE;
DROP TABLE IF EXISTS pos_services CASCADE;

-- -------------------------------------------
-- POS VIEWS
-- -------------------------------------------

-- View: pos_daily_sales_summary
DROP VIEW IF EXISTS pos_daily_sales_summary CASCADE;
CREATE OR REPLACE VIEW pos_daily_sales_summary AS
SELECT 
    DATE(s.sale_date) as sale_date,
    COUNT(DISTINCT s.id) as total_transactions,
    SUM(s.total_amount) as total_sales,
    SUM(CASE WHEN s.payment_type = 'cash' THEN s.total_amount ELSE 0 END) as cash_sales,
    AVG(s.total_amount) as average_transaction_value
FROM pos_sales s
GROUP BY DATE(s.sale_date)
ORDER BY sale_date DESC;

-- View: pos_top_selling_items
DROP VIEW IF EXISTS pos_top_selling_items CASCADE;
CREATE OR REPLACE VIEW pos_top_selling_items AS
SELECT 
    p.brand_name as item_name,
    SUM(si.quantity) as total_quantity_sold,
    SUM(si.subtotal) as total_revenue,
    COUNT(DISTINCT si.sale_id) as transaction_count
FROM pos_sales_items si
JOIN pos_sales s ON si.sale_id = s.id
LEFT JOIN inventory_products p ON si.product_id = p.id
WHERE si.product_id IS NOT NULL
GROUP BY p.brand_name
ORDER BY total_quantity_sold DESC;

-- View: pos_cashier_performance
DROP VIEW IF EXISTS pos_cashier_performance CASCADE;
CREATE OR REPLACE VIEW pos_cashier_performance AS
SELECT
    COALESCE(st.first_name || ' ' || st.last_name, u.email) as cashier_name,
    COUNT(DISTINCT s.id) as total_transactions,
    SUM(s.total_amount) as total_sales,
    AVG(s.total_amount) as average_transaction_value
FROM pos_sales s
JOIN users u ON s.created_by = u.id
LEFT JOIN staff st ON u.id = st.user_id
GROUP BY u.id, COALESCE(st.first_name || ' ' || st.last_name, u.email)
ORDER BY total_sales DESC;

-- Insert sample specializations (now stored directly in doctors table)
-- Note: Specializations are now stored as VARCHAR in doctors.specialization field

-- Insert sample users (password: 'password123' - hashed with bcrypt)
-- Admin user (admin account, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('superadmin@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'SUPERADMIN', true, true);

-- Doctor users (admin-created accounts, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('dr.smith@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true),
('dr.johnson@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true),
('dr.wilson@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true);

-- Patient users
INSERT INTO users (email, password_hash, role, is_email_verified) VALUES
('patient1@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true),
('patient2@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true),
('patient3@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true);

-- Staff users (admin-created accounts, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('staff1@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true),
('staff2@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true),
('staff3@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true);

-- Insert doctor profiles
INSERT INTO doctors (user_id, first_name, middle_name, last_name, phone_number, specialization, license_number, bio, consultation_fee) VALUES
((SELECT id FROM users WHERE email = 'dr.smith@gmail.com'), 'John', 'Michael', 'Smith', '+1234567891', 'Cardiology', 'MD12345', 'Experienced cardiologist with 15+ years of practice', 150.00),
((SELECT id FROM users WHERE email = 'dr.johnson@gmail.com'), 'Sarah', 'Elizabeth', 'Johnson', '+1234567892', 'Pediatrics', 'MD12346', 'Pediatrician specializing in child development', 120.00),
((SELECT id FROM users WHERE email = 'dr.wilson@gmail.com'), 'Michael', 'David', 'Wilson', '+1234567893', 'General Medicine', 'MD12347', 'Family medicine practitioner with holistic approach', 100.00);

-- Add INVENTORY_ADMIN role to user_role enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'user_role' AND e.enumlabel = 'INVENTORY_ADMIN') THEN
    ALTER TYPE user_role ADD VALUE 'INVENTORY_ADMIN';
  END IF;
END $$;

-- Insert inventory admin user (password: 'password123') - admin account, profile_completed = true
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed)
VALUES ('inventory@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'INVENTORY_ADMIN', true, true);

-- Add POS_ADMIN role to user_role enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'user_role' AND e.enumlabel = 'POS_ADMIN') THEN
    ALTER TYPE user_role ADD VALUE 'POS_ADMIN';
  END IF;
END $$;

-- Insert POS admin user (password: 'password123') - admin account, profile_completed = true
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed)
VALUES ('pos@gmail.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'POS_ADMIN', true, true);

-- Add STAFF role to user_role enum if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'user_role' AND e.enumlabel = 'STAFF') THEN
    ALTER TYPE user_role ADD VALUE 'STAFF';
  END IF;
END $$;

-- Ensure POS cashier user exists for POS transactions (admin account, profile_completed = true)
INSERT INTO users (id, email, password_hash, role, is_email_verified, profile_completed)
VALUES (
  'c9ce7ae0-9874-4150-9d6e-5e58c13559fd',
  'cashier@example.com',
  '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', -- password: password123
  'POS_ADMIN',
  true,
  true
)
ON CONFLICT (id) DO NOTHING;

-- Sample POS sales using new structure (pos_sales header + pos_sales_items line items)
-- Note: Only inserting if products exist
DO $$
DECLARE
    v_cashier_id UUID;
    v_product1_id UUID;
    v_product2_id UUID;
    v_sale1_id UUID;
    v_sale2_id UUID;
BEGIN
    -- Get cashier ID
    SELECT id INTO v_cashier_id FROM users WHERE email = 'pos@gmail.com' LIMIT 1;
    
    -- Get product IDs if they exist
    SELECT id INTO v_product1_id FROM inventory_products WHERE brand_name = 'Biogesic 500mg' LIMIT 1;
    SELECT id INTO v_product2_id FROM inventory_products WHERE brand_name = 'Amoxicillin 500mg' LIMIT 1;
    
    -- Only insert sample sales if cashier and products exist
    IF v_cashier_id IS NOT NULL AND v_product1_id IS NOT NULL THEN
        -- Sample Sale 1: Biogesic purchase
        INSERT INTO pos_sales (sale_date, total_amount, payment_type, cash_received, change_given, created_by)
        VALUES (NOW(), 3.00, 'cash', 5.00, 2.00, v_cashier_id)
        RETURNING id INTO v_sale1_id;
        
        INSERT INTO pos_sales_items (sale_id, product_id, batch_no, quantity, sell_price, subtotal)
        VALUES (v_sale1_id, v_product1_id, NULL, 1, 3.00, 3.00);
    END IF;
    
    IF v_cashier_id IS NOT NULL AND v_product2_id IS NOT NULL THEN
        -- Sample Sale 2: Amoxicillin purchase
        INSERT INTO pos_sales (sale_date, total_amount, payment_type, cash_received, change_given, created_by)
        VALUES (NOW(), 10.00, 'cash', 10.00, 0.00, v_cashier_id)
        RETURNING id INTO v_sale2_id;
        
        INSERT INTO pos_sales_items (sale_id, product_id, batch_no, quantity, sell_price, subtotal)
        VALUES (v_sale2_id, v_product2_id, NULL, 1, 10.00, 10.00);
    END IF;
END $$;

-- Insert patient profiles
INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address) VALUES
((SELECT id FROM users WHERE email = 'patient1@gmail.com'), 'Alice', 'Marie', 'Brown', '+1234567894', '1990-05-15', 'FEMALE', '123 Main St, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient2@gmail.com'), 'Bob', 'James', 'Davis', '+1234567895', '1985-08-22', 'MALE', '456 Oak Ave, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient3@gmail.com'), 'Carol', 'Ann', 'Miller', '+1234567896', '1992-12-10', 'FEMALE', '789 Pine Rd, City, State 12345');

-- Insert staff profiles
INSERT INTO staff (user_id, first_name, middle_name, last_name, phone_number, employee_id, department, job_title, hire_date, salary) VALUES
((SELECT id FROM users WHERE email = 'staff1@gmail.com'), 'Maria', 'Cruz', 'Santos', '+639999999996', 'EMP001', 'Reception', 'Receptionist', '2024-01-15', 25000.00),
((SELECT id FROM users WHERE email = 'staff2@gmail.com'), 'Juan', 'Carlos', 'Cruz', '+639999999995', 'EMP002', 'Administration', 'Administrative Assistant', '2024-02-01', 28000.00),
((SELECT id FROM users WHERE email = 'staff3@gmail.com'), 'Ana', 'Isabel', 'Reyes', '+639999999994', 'EMP003', 'Nursing', 'Nurse Assistant', '2024-03-01', 30000.00);

-- Note: Removed doctor_schedules - all doctors have fixed 9 AM to 12 PM schedule

-- Insert sample doctor exceptions (unavailable days)
INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES
-- Dr. Smith unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-12-26', false, 'Boxing Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2026-01-01', false, 'New Year Day'),

-- Dr. Johnson unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), '2026-01-01', false, 'New Year Day'),

-- Dr. Wilson unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), '2026-01-01', false, 'New Year Day');

-- Insert sample appointments
INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit) VALUES
-- Today's appointments for Dr. Smith (Updated to current date)
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-10-03', 'PENDING', 'Heart checkup - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-10-03', 'PENDING', 'Blood pressure check - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-10-03', 'APPROVED', 'ECG Test - Today'),

-- Tomorrow's appointments for Dr. Smith (Updated to current date + 1)
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-10-04', 'PENDING', 'Follow-up consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-10-04', 'PENDING', 'Cardiac stress test'),

-- Day after tomorrow for Dr. Smith
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), '2025-08-29', 'PENDING', 'Echocardiogram'),

-- This week appointments for Dr. Johnson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), '2025-08-28', 'PENDING', 'Child wellness check'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), '2025-08-30', 'PENDING', 'Vaccination appointment'),

-- This week appointments for Dr. Wilson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), '2025-08-29', 'PENDING', 'General consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), '2025-08-31', 'PENDING', 'Annual physical exam');

-- Insert sample queue entries
INSERT INTO queue (patient_id, doctor_id, appointment_id, queue_type, queue_date, queue_number, status) VALUES
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')) AND appointment_date = '2025-10-03' LIMIT 1), 'appointment', '2025-10-03', 1, 'WAITING'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')) AND appointment_date = '2025-08-28' LIMIT 1), 'appointment', '2025-08-28', 1, 'WAITING'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')) AND appointment_date = '2025-08-29' LIMIT 1), 'appointment', '2025-08-29', 1, 'WAITING');

-- Insert sample walk-in queue entries with different statuses
INSERT INTO queue (patient_id, doctor_id, queue_type, queue_date, queue_number, status, reason_for_visit) VALUES
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@gmail.com')), 'walk-in', '2025-10-03', 4, 'WAITING', 'Walk-in consultation for chest pain'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@gmail.com')), 'walk-in', '2025-10-03', 2, 'CALLING', 'Walk-in consultation for fever'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@gmail.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@gmail.com')), 'walk-in', '2025-10-03', 2, 'SERVING', 'Walk-in consultation for back pain');


-- Sample chat messages removed - chat will start empty for real conversations

-- ==========================================
-- UNIFIED QUEUE SYSTEM DOCUMENTATION
-- ==========================================
-- 
-- This schema now supports both scheduled appointments and walk-in patients
-- through a unified queue management system using a single 'queue' table.
--
-- KEY FEATURES:
-- 1. queue table - Unified table for both walk-in and appointment queues
-- 2. queue_type column - Distinguishes between 'walk-in' and 'appointment'
-- 3. get_next_queue_number() function - Generates sequential queue numbers
-- 4. combined_queue_status view - Unified view of all queue types
-- 5. Helper views for common queue operations
-- 6. Staff tracking - handled_by_staff_id and created_by_staff_id columns
-- 5. get_patient_queue_status() function - Patient queue status with ETA
--
-- USAGE EXAMPLES:
--
-- 1. Join walk-in queue:
-- INSERT INTO queue (patient_id, doctor_id, queue_date, queue_number, reason_for_visit, queue_type)
-- VALUES (patient_uuid, doctor_uuid, CURRENT_DATE, 
--         get_next_queue_number(doctor_uuid, CURRENT_DATE), 'Reason for visit', 'walk-in');
--
-- 2. Get current queue status:
-- SELECT * FROM current_day_queue WHERE doctor_id = 'doctor_uuid';
--
-- 3. Get patient's queue status:
-- SELECT * FROM get_patient_queue_status('patient_uuid');
--
-- 4. Get doctor's queue summary:
-- SELECT * FROM doctor_current_queue WHERE doctor_id = 'doctor_uuid';
--
-- 5. Update queue status:
-- UPDATE queue SET status = 'CALLING' WHERE id = 'queue_uuid';
-- UPDATE queue SET status = 'SERVING' WHERE id = 'queue_uuid';
--
-- QUEUE FLOW:
-- 1. Patient joins walk-in queue (status: WAITING) - Hidden from doctor
-- 2. Staff marks patient as arrived (status: ARRIVED) - Doctor can see in "waiting" list
-- 3. Staff calls patient (status: CALLING) - "Now Calling: Q-102"
-- 4. Doctor starts serving (status: SERVING) - Doctor screen shows "Now Serving Q-102"
-- 5. Doctor marks as done (status: DONE) - Removes from active queue
--
-- QUEUE MANAGEMENT ACTIONS:
-- - Join Queue: Patient → WAITING (hidden from doctor)
-- - Mark as Arrived: Staff → ARRIVED (doctor can see in waiting list)
-- - Call Patient: Staff → CALLING (sends notification, shows "Now Calling: Q-102")
-- - Start Serving: Doctor (auto) → SERVING (shows "Now Serving Q-102")
-- - Mark as Done: Doctor → DONE (removes from active queue)
-- - Recall Patient: Staff → CALLING (sends recall notification, status stays CALLING)
-- - Mark as No Show: Staff → CANCELLED (patient was called but never arrived)
--
-- API ENDPOINTS FOR QUEUE MANAGEMENT:
-- POST /api/staff/queue/:queueEntryId/mark-arrived - Changes status from WAITING to ARRIVED
-- POST /api/staff/queue/:queueEntryId/call - Changes status from ARRIVED to CALLING
-- POST /api/staff/queue/:queueEntryId/recall - Sends recall notification (status stays CALLING)
-- POST /api/doctor/queue/:queueEntryId/start-serving - Changes status from CALLING to SERVING
-- POST /api/doctor/queue/:queueEntryId/mark-done - Changes status from SERVING to DONE
-- POST /api/staff/queue/:queueEntryId/mark-no-show - Changes status from CALLING to CANCELLED
--
-- INTEGRATION NOTES:
-- - Queue numbers are sequential per doctor per day
-- - Both scheduled and walk-in patients share the same queue sequence
-- - The system automatically handles queue number generation
-- - All queue operations maintain referential integrity
-- - Performance optimized with proper indexing
-- - Real-time updates via Socket.IO for all status changes
-- - Patient notifications sent for CALL and RECALL actions

-- =============================
-- INVENTORY SYSTEM SIMPLIFIED
-- =============================
-- The inventory system has been simplified to use embedded category/subcategory
-- fields instead of separate tables, making it much more straightforward and efficient.

-- =============================
-- STAFF MANAGEMENT SYSTEM
-- =============================

-- View: staff_info
-- Simple view of staff members (no complex permissions)
CREATE OR REPLACE VIEW staff_info AS
SELECT 
    s.id as staff_id,
    s.employee_id,
    CASE 
        WHEN s.middle_name IS NOT NULL THEN s.first_name || ' ' || s.middle_name || ' ' || s.last_name
        ELSE s.first_name || ' ' || s.last_name
    END as full_name,
    u.email,
    s.phone_number,
    s.department,
    s.job_title,
    s.hire_date,
    s.salary,
    s.is_active,
    u.is_email_verified,
    u.created_at as user_created_at,
    s.created_at as staff_created_at
FROM staff s
JOIN users u ON s.user_id = u.id
WHERE s.is_active = true;

-- Function: get_staff_by_department
-- Gets all active staff members in a specific department
CREATE OR REPLACE FUNCTION get_staff_by_department(department_name VARCHAR(100))
RETURNS TABLE(
    staff_id UUID,
    employee_id VARCHAR(50),
    full_name TEXT,
    email VARCHAR(255),
    job_title VARCHAR(100),
    hire_date DATE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        s.id,
        s.employee_id,
        CASE 
            WHEN s.middle_name IS NOT NULL THEN s.first_name || ' ' || s.middle_name || ' ' || s.last_name
            ELSE s.first_name || ' ' || s.last_name
        END as full_name,
        u.email,
        s.job_title,
        s.hire_date
    FROM staff s
    JOIN users u ON s.user_id = u.id
    WHERE s.department = department_name
    AND s.is_active = true
    ORDER BY s.employee_id;
END;
$$ LANGUAGE plpgsql;

-- View: staff_login_info
-- Provides login information for staff members (for authentication)
CREATE OR REPLACE VIEW staff_login_info AS
SELECT 
    u.id as user_id,
    u.email,
    u.password_hash,
    CASE 
        WHEN s.middle_name IS NOT NULL THEN s.first_name || ' ' || s.middle_name || ' ' || s.last_name
        ELSE s.first_name || ' ' || s.last_name
    END as full_name,
    u.role,
    u.is_active as user_active,
    u.is_email_verified,
    s.id as staff_id,
    s.employee_id,
    s.department,
    s.job_title,
    s.is_active as staff_active
FROM users u
JOIN staff s ON u.id = s.user_id
WHERE u.role = 'STAFF'
AND u.is_active = true
AND s.is_active = true;

-- =============================
-- STAFF AUTHENTICATION NOTES
-- =============================
-- 
-- SIMPLIFIED ROLE-BASED ACCESS:
-- All staff members with role 'STAFF' have the same access level to:
-- - APPOINTMENTS: View, create, edit appointments
-- - QUEUE: Manage patient queue  
-- - MESSAGES: Send/receive messages with patients
-- - PROFILE: View/edit their own profile
--
-- Staff members can log in using their email and password.
-- The system checks:
-- 1. User exists with role 'STAFF'
-- 2. User is active (is_active = true)
-- 3. Staff profile is active (staff.is_active = true)
-- 4. Email is verified (is_email_verified = true)
--
-- Sample staff login credentials:
-- Email: staff1@gmail.com, Password: password123 (Maria Santos - Receptionist)
-- Email: staff2@gmail.com, Password: password123 (Juan Cruz - Administrative Assistant)  
-- Email: staff3@gmail.com, Password: password123 (Ana Reyes - Nurse Assistant)
--
-- =============================
-- AUTOMATIC PROFILE COMPLETION TRIGGERS
-- =============================
-- 
-- NOTE: These triggers only affect PATIENT role users.
-- DOCTOR and STAFF accounts are created by admins and don't need profile completion.
-- 
-- Function to automatically set profile_completed = true when patient data exists
CREATE OR REPLACE FUNCTION update_profile_completed_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update profile_completed for PATIENT role users
  -- AND only if the patient data is meaningful (not dummy data from signup)
  UPDATE users 
  SET profile_completed = true, updated_at = NOW()
  WHERE id = NEW.user_id 
  AND role = 'PATIENT'
  AND (
    NEW.first_name IS NOT NULL 
    AND NEW.first_name != 'First Name'
    AND NEW.last_name IS NOT NULL 
    AND NEW.last_name != 'Last Name'
    AND NEW.phone_number IS NOT NULL
    AND NEW.date_of_birth IS NOT NULL
    AND NEW.date_of_birth != '1990-01-01'
    AND NEW.gender IS NOT NULL
    AND NEW.gender != 'OTHER'
    AND NEW.address IS NOT NULL
    AND NEW.address != 'Address not provided'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for INSERT on patients table
CREATE TRIGGER trigger_patient_insert_profile_completed
  AFTER INSERT ON patients
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_completed_status();

-- Trigger for UPDATE on patients table  
CREATE TRIGGER trigger_patient_update_profile_completed
  AFTER UPDATE ON patients
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_completed_status();

-- Function to check and update existing users who have patient data but profile_completed = false
CREATE OR REPLACE FUNCTION sync_existing_profile_completion()
RETURNS void AS $$
BEGIN
  -- Only sync PATIENT role users who have patient data
  UPDATE users 
  SET profile_completed = true, updated_at = NOW()
  WHERE id IN (
    SELECT DISTINCT p.user_id 
    FROM patients p 
    WHERE p.user_id IS NOT NULL
  )
  AND role = 'PATIENT'
  AND profile_completed = false;
  
  RAISE NOTICE 'Synced profile_completed status for existing PATIENT users with patient data';
END;
$$ LANGUAGE plpgsql;

-- Run the sync function to fix existing data
SELECT sync_existing_profile_completion();

-- =============================
-- QUEUE TABLE MODIFICATION: Add was_arrived_before_skip
-- =============================
-- If not present, add the column to track if patient was arrived before being skipped
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='queue' AND column_name='was_arrived_before_skip') THEN
    ALTER TABLE queue ADD COLUMN was_arrived_before_skip BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- The was_arrived_before_skip column should be set to TRUE when a patient is skipped while already ARRIVED.
-- It should be set to FALSE on skip if they were WAITING, and reset to FALSE for all other status transitions.

-- ===========================================
-- INVENTORY MODULE — TRIGGERS & FUNCTIONS
-- Note: Tables are already created above (before views)
-- ===========================================

-- Note: inventory_receive_item_set_subtotal function and triggers
-- are defined earlier in this file (lines 1181-1224) with batch number auto-generation.
-- The old versions below have been removed. Only the batch-level versions remain.

-- Recalculate header total_cost from its items
CREATE OR REPLACE FUNCTION inventory_recalc_receive_total(p_receive_id UUID)
RETURNS VOID AS $$
DECLARE
  v_total DECIMAL(12,2);
BEGIN
  SELECT COALESCE(SUM(subtotal),0) INTO v_total
  FROM inventory_receive_stock_items
  WHERE receive_stock_id = p_receive_id;

  UPDATE inventory_receive_stocks
  SET total_cost = v_total
  WHERE id = p_receive_id;
END;
$$ LANGUAGE plpgsql;

-- Note: inventory_update_stock_items_on_receive and inventory_handle_receive_item_change
-- are defined earlier in this file (lines 1327-1321) with batch-level tracking support.
-- The old versions below have been removed. Only the batch-level versions remain.

-- Helper view: inventory_stock_on_hand (aligns with requested stock_items screen)
CREATE OR REPLACE VIEW inventory_stock_on_hand AS
SELECT 
  p.id AS product_id,
  p.brand_name,
  p.generic_name,
  p.category,
  p.subcategory,
  s.name AS supplier,
  COALESCE(si.quantity_on_hand, 0) AS quantity_on_hand,
  p.reorder_point,
  p.cost_price,
  p.sell_price,
  si.next_expiry,
  p.is_active
FROM inventory_products p
LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
LEFT JOIN inventory_stock_items si ON si.product_id = p.id;

-- END OF FILE - Clean messages structure implemented above

-- Migration: Add is_edited, last_edited_at, and video_url to messages if missing
DO $$
BEGIN
  ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE;
  ALTER TABLE messages ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMPTZ;
  ALTER TABLE messages ADD COLUMN IF NOT EXISTS video_url TEXT;
  RAISE NOTICE 'Added edit columns to messages table';
END $$;

-- =============================================================================
-- MASTER PHARMA SEED: FULL MONTH OF INVENTORY & SALES
-- =============================================================================
-- This script populates Suppliers, Products, Stock In (30 days ago), 
-- and Daily Sales (last 30 days) to make all Dashboards & Reports dynamic.

DO $$
DECLARE
    v_user_id UUID;
    v_supplier_id_1 UUID;
    v_supplier_id_2 UUID;
    v_supplier_id_3 UUID;
    v_p_id UUID;
    v_receive_id UUID;
    v_sale_id UUID;
    v_date DATE;
    v_timestamp TIMESTAMPTZ;
    v_i INT;
    v_j INT;
    v_qty INT;
    v_price NUMERIC;
    v_subtotal NUMERIC;
    v_total NUMERIC;
    v_batch VARCHAR(50);
BEGIN
    -- 1. GET VALID USER (Admin/Staff)
    SELECT id INTO v_user_id FROM users WHERE role IN ('SUPERADMIN', 'ADMIN', 'STAFF') LIMIT 1;
    IF v_user_id IS NULL THEN
        RAISE NOTICE 'No staff user found. Skipping seed.';
        RETURN;
    END IF;

    -- 2. SEED SUPPLIERS (If not exists)
    INSERT INTO inventory_suppliers (name, code, contact_person, phone_number, email, address)
    VALUES 
        ('United Pharma', 'UNI', 'John Doe', '09171112222', 'sales@unitedpharma.com', 'Metro Manila'),
        ('MedExpress', 'MED', 'Jane Smith', '09173334444', 'orders@medexpress.com', 'Cebu City'),
        ('RX Pharma', 'RXP', 'Mike Ross', '09175556666', 'mike@rxpharma.com', 'Davao')
    ON CONFLICT (name) DO NOTHING;
    
    SELECT id INTO v_supplier_id_1 FROM inventory_suppliers WHERE name = 'United Pharma';
    SELECT id INTO v_supplier_id_2 FROM inventory_suppliers WHERE name = 'MedExpress';
    SELECT id INTO v_supplier_id_3 FROM inventory_suppliers WHERE name = 'RX Pharma';

    -- 3. SEED DIVERSE PRODUCTS
    INSERT INTO inventory_products (brand_name, generic_name, category, subcategory, supplier_id, reorder_point, cost_price, sell_price)
    VALUES
        ('Biogesic 500mg', 'Paracetamol', 'OTC', 'Analgesic', v_supplier_id_1, 100, 1.50, 3.00),
        ('Amoxicillin 500mg', 'Amoxicillin', 'Rx', 'Antibiotic', v_supplier_id_2, 50, 4.00, 10.00),
        ('Ventolin Inhaler', 'Salbutamol', 'Rx', 'Respiratory', v_supplier_id_3, 10, 180.00, 240.00),
        ('Ceelin Drops', 'Vitamin C', 'OTC', 'Vitamins', v_supplier_id_1, 30, 85.00, 120.00),
        ('Neozep Forte', 'Phenylephrine', 'OTC', 'Cold & Flu', v_supplier_id_2, 100, 2.50, 5.00),
        ('Solmux 500mg', 'Carbocisteine', 'OTC', 'Cough', v_supplier_id_1, 60, 3.50, 7.00),
        ('Advant 80mg', 'Telmisartan', 'Rx', 'Hypertension', v_supplier_id_3, 20, 12.00, 25.00),
        ('Ascof Forte 600mg', 'Lagundi', 'OTC', 'Cough', v_supplier_id_2, 40, 8.00, 15.00),
        ('Enervon-C', 'Multivitamins', 'OTC', 'Vitamins', v_supplier_id_1, 100, 3.00, 6.00),
        ('Mefenamic 500mg', 'Mefenamic Acid', 'Rx', 'Pain', v_supplier_id_2, 80, 2.00, 5.00)
    ON CONFLICT (brand_name) DO NOTHING;

    -- 4. STOCK RECEPTION (30 Days Ago)
    v_date := (CURRENT_DATE - INTERVAL '31 days');
    
    -- Reception Header 1 (United Pharma)
    v_receive_id := uuid_generate_v4();
    INSERT INTO inventory_receive_stocks (id, supplier_id, reference_no, receive_date, total_cost, created_by)
    VALUES (v_receive_id, v_supplier_id_1, 'REF-INIT-001', v_date, 15000.00, v_user_id);
    
    FOR v_p_id IN (SELECT id FROM inventory_products WHERE supplier_id = v_supplier_id_1)
    LOOP
        v_batch := 'B-' || floor(random()*9000+1000);
        INSERT INTO inventory_receive_stock_items (receive_stock_id, product_id, batch_no, expiry_date, quantity, cost_price, subtotal)
        VALUES (v_receive_id, v_p_id, v_batch, (v_date + INTERVAL '2 years'), 500, 2.00, 1000.00);
        
        INSERT INTO inventory_stock_items (product_id, batch_no, quantity_on_hand, cost_price, next_expiry)
        VALUES (v_p_id, v_batch, 500, 2.00, (v_date + INTERVAL '2 years'))
        ON CONFLICT (product_id, batch_no, cost_price) DO UPDATE 
        SET quantity_on_hand = inventory_stock_items.quantity_on_hand + 500;
    END LOOP;

    -- Reception Header 2 (MedExpress)
    v_receive_id := uuid_generate_v4();
    INSERT INTO inventory_receive_stocks (id, supplier_id, reference_no, receive_date, total_cost, created_by)
    VALUES (v_receive_id, v_supplier_id_2, 'REF-INIT-002', v_date, 12000.00, v_user_id);

    FOR v_p_id IN (SELECT id FROM inventory_products WHERE supplier_id = v_supplier_id_2)
    LOOP
        v_batch := 'B-' || floor(random()*9000+1000);
        INSERT INTO inventory_receive_stock_items (receive_stock_id, product_id, batch_no, expiry_date, quantity, cost_price, subtotal)
        VALUES (v_receive_id, v_p_id, v_batch, (v_date + INTERVAL '1.5 years'), 300, 5.00, 1500.00);
        
        INSERT INTO inventory_stock_items (product_id, batch_no, quantity_on_hand, cost_price, next_expiry)
        VALUES (v_p_id, v_batch, 300, 5.00, (v_date + INTERVAL '1.5 years'))
        ON CONFLICT (product_id, batch_no, cost_price) DO UPDATE 
        SET quantity_on_hand = inventory_stock_items.quantity_on_hand + 300;
    END LOOP;

    -- 5. DAILY POS SALES (Last 30 Days)
    FOR v_date IN (SELECT generate_series(CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE, '1 day')::date)
    LOOP
        FOR v_i IN 1..(8 + floor(random()*8))
        LOOP
            v_timestamp := (v_date + (INTERVAL '8 hours' + random() * INTERVAL '10 hours'))::TIMESTAMPTZ;
            v_sale_id := uuid_generate_v4();
            v_total := 0;
            
            INSERT INTO pos_sales (id, sale_date, total_amount, payment_type, cash_received, change_given, created_by, created_at)
            VALUES (v_sale_id, v_timestamp, 0, (CASE WHEN random() > 0.3 THEN 'cash' ELSE 'gcash' END), 0, 0, v_user_id, v_timestamp);
            
            FOR v_j IN 1..(2 + floor(random()*3))
            LOOP
                SELECT id, sell_price INTO v_p_id, v_price FROM inventory_products ORDER BY random() LIMIT 1;
                v_qty := (1 + floor(random()*5));
                v_subtotal := v_qty * v_price;
                v_total := v_total + v_subtotal;
                
                INSERT INTO pos_sales_items (sale_id, product_id, quantity, sell_price, subtotal, created_at)
                VALUES (v_sale_id, v_p_id, v_qty, v_price, v_subtotal, v_timestamp);
            END LOOP;
            
            UPDATE pos_sales 
            SET total_amount = v_total, 
                cash_received = (CASE WHEN payment_type = 'cash' THEN ceil(v_total/50)*50 ELSE v_total END),
                change_given = (CASE WHEN payment_type = 'cash' THEN (ceil(v_total/50)*50) - v_total ELSE 0 END)
            WHERE id = v_sale_id;
        END LOOP;
    END LOOP;

    RAISE NOTICE 'MASTER SEED SUCCESSFUL: Initial stock and 30 days of sales generated.';
END $$;

-- ==========================================
-- SEED DATA: TWO MONTHS OF CLINICAL HISTORY
-- ==========================================

DO $$
DECLARE
    v_doctor_id UUID;
    v_patient_id UUID;
    v_staff_id UUID;
    v_appointment_id UUID;
    v_case_id UUID;
    v_vitals_id UUID;
    v_current_date DATE;
    v_start_date DATE := CURRENT_DATE - INTERVAL '60 days';
    v_end_date DATE := CURRENT_DATE;
    v_doctors UUID[];
    v_patients UUID[] := '{}';
    v_i INT;
    v_j INT;
    v_k INT;
    v_queue_num INT;
    v_status appointment_status;
    v_q_status queue_status;
BEGIN
    -- 1. CLEANUP PREVIOUS SEED (Optional, but ensures fresh data)
    DELETE FROM medical_records CASCADE; 
    DELETE FROM medical_cases CASCADE; 
    DELETE FROM queue CASCADE; 
    DELETE FROM appointments CASCADE; 
    DELETE FROM patient_vitals CASCADE;
    DELETE FROM users WHERE email LIKE '%@demo.com';

    -- 2. CREATE SAMPLE PATIENTS (50 total)
    FOR v_i IN 1..50 LOOP
        INSERT INTO users (email, password_hash, role, is_active, profile_completed) 
        VALUES ('patient_' || v_i || '@demo.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true, true)
        RETURNING id INTO v_patient_id;
        
        INSERT INTO patients (user_id, first_name, last_name, gender, date_of_birth, phone_number, relationship_to_user, profile_completed, email)
        VALUES (v_patient_id, 'Patient_FN_' || v_i, 'Patient_LN_' || v_i, CASE WHEN v_i % 2 = 0 THEN 'MALE'::gender_type ELSE 'FEMALE'::gender_type END, 
        '1980-01-01'::DATE + (v_i * INTERVAL '1 year'), '+639' || LPAD(v_i::text, 9, '0'), 'SELF', true, 'patient_' || v_i || '@demo.com')
        RETURNING id INTO v_patient_id;
        
        v_patients := array_append(v_patients, v_patient_id);
    END LOOP;

    -- 3. GET DOCTOR IDS
    SELECT array_agg(id) INTO v_doctors FROM doctors;

    -- 4. GENERATE HISTORY (DAILY LOOP)
    v_current_date := v_start_date;
    WHILE v_current_date <= v_end_date LOOP
        -- Skip weekends for high volume
        -- Seed every day (including weekends) for a dense demo history
            
            FOREACH v_doctor_id IN ARRAY v_doctors LOOP
                -- A. Appointments (8 per doctor per day)
                v_queue_num := 1;
                FOR v_j IN 1..8 LOOP
                    v_patient_id := v_patients[1 + floor(random() * 50)];
                    
                    -- LIVE STATUS LOGIC FOR TODAY VS PAST
                    IF v_current_date < CURRENT_DATE THEN
                        v_status := 'COMPLETED';
                        v_q_status := 'DONE';
                    ELSE
                        -- Distribution for Today: 3 Done, 2 Serving/Calling, remainder Waiting
                        CASE 
                            WHEN v_j <= 3 THEN 
                                v_status := 'COMPLETED'; 
                                v_q_status := 'DONE';
                            WHEN v_j <= 5 THEN 
                                v_status := 'IN_PROGRESS'; 
                                v_q_status := 'SERVING';
                            ELSE 
                                v_status := 'APPROVED'; 
                                v_q_status := 'WAITING';
                        END CASE;
                    END IF;

                    INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, was_approved, reason_for_visit, created_at)
                    VALUES (v_patient_id, v_doctor_id, v_current_date, v_status, true, 'Monthly Checkup - Demo Data', v_current_date + (v_j * INTERVAL '1 hour'))
                    RETURNING id INTO v_appointment_id;

                    -- B. Patient Vitals
                    INSERT INTO patient_vitals (patient_id, systolic_bp, diastolic_bp, heart_rate_bpm, respiratory_rate_bpm, temperature_c, weight_kg, height_cm, oxygen_saturation_pct, created_at)
                    VALUES (v_patient_id, 110 + floor(random()*20), 70 + floor(random()*15), 60 + floor(random()*20), 16 + floor(random()*4), 36.5 + (random()*1::numeric), 60 + floor(random()*20), 150 + floor(random()*30), 96 + floor(random()*4), v_current_date + INTERVAL '9 hours')
                    RETURNING id INTO v_vitals_id;

                    -- C. Queue Entry
                    INSERT INTO queue (patient_id, doctor_id, appointment_id, queue_type, status, queue_date, queue_number, check_in_time, consultation_start_time, consultation_end_time, created_at)
                    VALUES (v_patient_id, v_doctor_id, v_appointment_id, 'appointment', v_q_status, v_current_date, v_queue_num, 
                    v_current_date + INTERVAL '9 hours', 
                    CASE WHEN v_q_status IN ('SERVING', 'DONE') THEN v_current_date + INTERVAL '9 hours 15 minutes' ELSE NULL END,
                    CASE WHEN v_q_status = 'DONE' THEN v_current_date + INTERVAL '9 hours 30 minutes' ELSE NULL END,
                    v_current_date + INTERVAL '9 hours');
                    
                    -- D. Medical Record (Only if completed)
                    IF v_status = 'COMPLETED' THEN
                        -- Ensure case exists or create new
                        v_case_id := NULL;
                        SELECT case_id INTO v_case_id FROM medical_cases WHERE patient_id = v_patient_id LIMIT 1;
                        IF v_case_id IS NULL THEN
                            INSERT INTO medical_cases (patient_id, title, created_at) VALUES (v_patient_id, 'General Health Case', v_current_date) RETURNING case_id INTO v_case_id;
                        END IF;

                        INSERT INTO medical_records (case_id, patient_id, doctor_id, vitals_id, appointment_id, visit_date, chief_complaint, subjective, objective, assessment, diagnosis, created_at)
                        VALUES (v_case_id, v_patient_id, v_doctor_id, v_vitals_id, v_appointment_id, v_current_date + INTERVAL '9 hours 20 minutes', 
                        'Routine checkup for maintenance.', 'Patient feels fine, no major issues.', 'Vitals normal, heart sounds clear.', 'Healthy patient status.', 'General Wellness', v_current_date + INTERVAL '9 hours 20 minutes');
                    END IF;

                    v_queue_num := v_queue_num + 1;
                END LOOP;

                -- B. Walk-ins
                IF v_current_date = CURRENT_DATE THEN
                    -- For today, generate one of each kind of status for testing. There are 8 statuses.
                    FOR v_k IN 1..8 LOOP
                        v_patient_id := v_patients[1 + floor(random() * 50)];
                        
                        v_q_status := CASE v_k
                            WHEN 1 THEN 'WAITING'::queue_status
                            WHEN 2 THEN 'ARRIVED'::queue_status
                            WHEN 3 THEN 'CALLING'::queue_status
                            WHEN 4 THEN 'SERVING'::queue_status
                            WHEN 5 THEN 'DONE'::queue_status
                            WHEN 6 THEN 'CANCELLED'::queue_status
                            WHEN 7 THEN 'SKIPPED'::queue_status
                            WHEN 8 THEN 'EXPIRED'::queue_status
                        END;
                        
                        INSERT INTO queue (patient_id, doctor_id, queue_type, status, queue_date, queue_number, reason_for_visit, check_in_time, created_at)
                        VALUES (v_patient_id, v_doctor_id, 'walk-in', v_q_status, v_current_date, v_queue_num, 'Walk-in ' || v_q_status, v_current_date + INTERVAL '10 hours', v_current_date + INTERVAL '10 hours');
                        
                        v_queue_num := v_queue_num + 1;
                    END LOOP;
                ELSE
                    -- 3 per doctor per day for past days
                    FOR v_k IN 1..3 LOOP
                        v_patient_id := v_patients[1 + floor(random() * 50)];
                        
                        INSERT INTO queue (patient_id, doctor_id, queue_type, status, queue_date, queue_number, reason_for_visit, check_in_time, created_at)
                        VALUES (v_patient_id, v_doctor_id, 'walk-in', 'DONE'::queue_status, v_current_date, v_queue_num, 'Walk-in Consultation', v_current_date + INTERVAL '10 hours', v_current_date + INTERVAL '10 hours');
                        
                        v_queue_num := v_queue_num + 1;
                    END LOOP;
                END IF;
            END LOOP;
        v_current_date := v_current_date + 1;
    END LOOP;
    RAISE NOTICE 'Seed data generation complete for last 60 days.';
END $$;

