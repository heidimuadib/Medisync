-- =============================
-- Migration: Update appointment_status enum and default
-- Changes:
-- - New statuses: PENDING, APPROVED, IN_PROGRESS, REJECTED, CANCELLED, RESCHEDULED, NO_SHOW, COMPLETED
-- - Map old values: SCHEDULED -> PENDING, IN_PROGRESS -> APPROVED (existing IN_PROGRESS stays IN_PROGRESS)
-- - Set default to PENDING on appointments.status
-- - Preserve existing data via USING mapping
-- =============================
DO $$
BEGIN
  -- If appointment_status already contains the desired labels, just ensure default and exit
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE t.typname = 'appointment_status'
    GROUP BY t.oid
    HAVING array_agg(e.enumlabel::text ORDER BY e.enumsortorder) = ARRAY[
      'PENDING','APPROVED','IN_PROGRESS','REJECTED','CANCELLED','RESCHEDULED','NO_SHOW','COMPLETED'
    ]::text[]
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'appointments' AND column_name = 'status'
    ) THEN
      ALTER TABLE appointments ALTER COLUMN status SET DEFAULT 'PENDING';
    END IF;
    RETURN;
  END IF;

  -- Clean any leftover temp type to avoid name collision
  IF EXISTS (
    SELECT 1 FROM pg_type t WHERE t.typname = 'appointment_status_new'
  ) THEN
    DROP TYPE appointment_status_new;
  END IF;

  -- Create the new enum with desired values
  CREATE TYPE appointment_status_new AS ENUM (
    'PENDING',
    'APPROVED',
    'IN_PROGRESS',
    'REJECTED',
    'CANCELLED',
    'RESCHEDULED',
    'NO_SHOW',
    'COMPLETED'
  );

  -- Ensure the target column exists before attempting to alter
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'status'
  ) THEN
    -- Drop default, change type using mapped values
    ALTER TABLE appointments
      ALTER COLUMN status DROP DEFAULT,
      ALTER COLUMN status TYPE appointment_status_new
      USING (
        CASE status::text
          WHEN 'SCHEDULED'   THEN 'PENDING'
          WHEN 'IN_PROGRESS' THEN 'APPROVED'
          WHEN 'COMPLETED'   THEN 'COMPLETED'
          WHEN 'CANCELLED'   THEN 'CANCELLED'
          WHEN 'NO_SHOW'     THEN 'NO_SHOW'
          ELSE 'PENDING'
        END
      )::appointment_status_new;
  END IF;

  -- If target name already exists, skip rename and align the column back to it; otherwise rename
  IF EXISTS (
    SELECT 1 FROM pg_type t WHERE t.typname = 'appointment_status'
  ) THEN
    -- If appointments.status currently uses the temporary type, cast it back to appointment_status
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'appointments' AND column_name = 'status' AND udt_name = 'appointment_status_new'
    ) THEN
      ALTER TABLE appointments
        ALTER COLUMN status TYPE appointment_status
        USING (status::text::appointment_status);
    END IF;

    -- Try to drop the temporary type if it's no longer in use
    BEGIN
      DROP TYPE appointment_status_new;
    EXCEPTION WHEN others THEN
      -- ignore if still referenced elsewhere
      NULL;
    END;
  ELSE
    ALTER TYPE appointment_status_new RENAME TO appointment_status;
  END IF;

  -- Set the default to PENDING
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'status'
  ) THEN
    ALTER TABLE appointments ALTER COLUMN status SET DEFAULT 'PENDING';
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

CREATE TYPE user_role AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN', 'STAFF');
CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE', 'OTHER', 'NON_BINARY', 'PREFER_NOT_TO_SAY');
CREATE TYPE relationship_type AS ENUM ('SELF', 'SON', 'DAUGHTER', 'SPOUSE', 'FATHER', 'MOTHER', 'BROTHER', 'SISTER', 'GRANDFATHER', 'GRANDMOTHER', 'UNCLE', 'AUNT', 'COUSIN', 'OTHER');
-- Use IF NOT EXISTS to avoid conflicts and prefer final canonical values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t WHERE t.typname = 'appointment_status'
  ) THEN
    CREATE TYPE appointment_status AS ENUM (
      'PENDING', 'APPROVED', 'IN_PROGRESS', 'REJECTED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW', 'COMPLETED'
    );
  END IF;
END $$;
CREATE TYPE queue_status AS ENUM ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'DONE', 'CANCELLED', 'SKIPPED');
CREATE TYPE notification_type AS ENUM ('APPOINTMENT_REMINDER', 'QUEUE_UPDATE', 'CHAT_MESSAGE', 'ANNOUNCEMENT');
CREATE TYPE invoice_status AS ENUM ('UNPAID', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED');
CREATE TYPE payment_method AS ENUM ('CASH', 'G-CASH', 'MAYA', 'CARD', 'HMO_INSURANCE');
CREATE TYPE transaction_status AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED', 'REFUNDED');
CREATE TYPE discount_type AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT', 'SC_PWD', 'SENIOR_CITIZEN');


-- -------------------------------------------
-- CORE TABLES
-- -------------------------------------------

-- Table: users
-- Stores login and basic profile information for all individuals.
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
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) UNIQUE,
    specialization VARCHAR(100) NOT NULL, -- Combined from specializations table
    license_number VARCHAR(50) UNIQUE NOT NULL,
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
CREATE TABLE IF NOT EXISTS doctor_schedule_blocks (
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
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ
);
-- Indexes for faster message queries
CREATE INDEX idx_messages_sender_receiver ON messages(sender_id, receiver_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);


-- -------------------------------------------
-- TRANSACTIONAL TABLES
-- -------------------------------------------

-- Table: appointments
-- The core table for managing all appointment bookings.
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    status appointment_status DEFAULT 'PENDING',
    reason_for_visit TEXT,
    notes TEXT, -- Doctor's notes after consultation
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Indexes for common queries
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_date_status ON appointments(appointment_date, status);


-- Table: queue
-- Unified queue table for both walk-in and scheduled appointments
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
-- This function handles gaps in the sequence for the unified queue table
CREATE OR REPLACE FUNCTION get_next_queue_number(doctor_uuid UUID, queue_date_param DATE)
RETURNS INT AS $$
DECLARE
    next_number INT;
    max_number INT;
BEGIN
    -- Get the maximum queue number from the unified queue table
    SELECT COALESCE(MAX(queue_number), 0)
    INTO max_number
    FROM queue 
    WHERE doctor_id = doctor_uuid AND queue_date = queue_date_param;
    
    -- Find the first available number starting from 1
    next_number := 1;
    
    -- Check if number 1 is available
    WHILE EXISTS (
        SELECT 1 FROM queue 
        WHERE doctor_id = doctor_uuid 
        AND queue_date = queue_date_param 
        AND queue_number = next_number
    ) LOOP
        next_number := next_number + 1;
    END LOOP;
    
    RETURN next_number;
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


-- Table: medical_records
-- Stores patient medical history and documents.
-- Each consultation = one record.
CREATE TABLE medical_records (
    record_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL, -- optional if tied to appointment
    visit_date TIMESTAMPTZ DEFAULT NOW(),
    chief_complaint TEXT,
    diagnosis TEXT,
    treatment_prescription TEXT, -- text or JSON if structured
    lab_requests TEXT,
    notes TEXT,
    document_url TEXT, -- URL to a stored document (e.g., in S3)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Indexes for fetching medical records
CREATE INDEX idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX idx_medical_records_doctor_id ON medical_records(doctor_id);
CREATE INDEX idx_medical_records_appointment_id ON medical_records(appointment_id);
CREATE INDEX idx_medical_records_visit_date ON medical_records(visit_date);


-- Table: prescriptions
-- Stores prescriptions issued by doctors for a specific appointment.
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    medication_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    issue_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Indexes for common prescription queries
CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX idx_prescriptions_appointment_id ON prescriptions(appointment_id);


-- Table: invoices
-- Billing records tied to appointments/patients
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID UNIQUE NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    total_amount NUMERIC(10, 2) NOT NULL,
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    status invoice_status DEFAULT 'UNPAID',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_invoices_patient_id ON invoices(patient_id);
CREATE INDEX idx_invoices_status ON invoices(status);


-- Table: payments
-- Payments made against invoices
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount_paid NUMERIC(10, 2) NOT NULL,
    payment_date TIMESTAMPTZ NOT NULL,
    payment_method payment_method NOT NULL,
    transaction_ref VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_payments_invoice_id ON payments(invoice_id);


-- Table: reviews
-- Patient reviews/ratings for completed appointments
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    rating INT NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT rating_range CHECK (rating >= 1 AND rating <= 5),
    CONSTRAINT unique_review_per_appointment UNIQUE (appointment_id, patient_id)
);
CREATE INDEX idx_reviews_doctor_id ON reviews(doctor_id);
CREATE INDEX idx_reviews_patient_id ON reviews(patient_id);


-- -------------------------------------------
-- REAL-TIME FEATURES TABLES
-- -------------------------------------------

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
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
-- DEVICE TOKENS AND REFRESH TOKENS
-- -------------------------------------------

-- Stores Expo push tokens per user/device for mobile notifications
CREATE TABLE device_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expo_push_token TEXT NOT NULL,
    platform VARCHAR(20) NOT NULL, -- ios | android | web
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, expo_push_token)
);
CREATE INDEX idx_device_tokens_user_id ON device_tokens(user_id);

-- Optional: persistent refresh tokens for longer sessions
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);

-- -------------------------------------------
-- PHARMACY INVENTORY MODULE - SIMPLIFIED
-- -------------------------------------------

-- Table: inventory_suppliers
CREATE TABLE inventory_suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(100),
    phone_number VARCHAR(30),
    email VARCHAR(255),
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: inventory_products (simplified structure)
CREATE TABLE inventory_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_name VARCHAR(150) NOT NULL,          -- e.g., "Biogesic 500mg"
    generic_name VARCHAR(150) NOT NULL,        -- e.g., "Paracetamol"
    category VARCHAR(100) NOT NULL,            -- e.g., "Over-the-Counter (OTC) Medicines"
    subcategory VARCHAR(100) NOT NULL,         -- e.g., "Analgesics & Antipyretics"
    supplier_id UUID REFERENCES inventory_suppliers(id) ON DELETE SET NULL,
    qty_on_hand INT DEFAULT 0,                 -- current stock
    reorder_point INT DEFAULT 0,               -- minimum stock threshold
    cost_price DECIMAL(10,2) NOT NULL,         -- purchase cost per unit
    sell_price DECIMAL(10,2) NOT NULL,         -- selling price per unit
    next_expiry DATE,                          -- earliest batch expiry
      image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_inventory_products_supplier_id ON inventory_products(supplier_id);
CREATE INDEX idx_inventory_products_category ON inventory_products(category);
CREATE INDEX idx_inventory_products_subcategory ON inventory_products(subcategory);
CREATE INDEX idx_inventory_products_brand_name ON inventory_products(brand_name);
CREATE INDEX idx_inventory_products_generic_name ON inventory_products(generic_name);

-- Table: inventory_product_batches (for tracking individual batches)
CREATE TABLE inventory_product_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE CASCADE,
    batch_number VARCHAR(100) NOT NULL,
    expiry_date DATE NOT NULL,
    quantity INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_inventory_product_batch UNIQUE (product_id, batch_number)
);
CREATE INDEX idx_inventory_product_batches_expiry ON inventory_product_batches(expiry_date);
CREATE INDEX idx_inventory_product_batches_product_id ON inventory_product_batches(product_id);

-- Table: inventory_stock_movements (for tracking inventory changes)
CREATE TYPE inventory_stock_movement_type AS ENUM ('RECEIVE', 'ADJUST', 'DISPOSE', 'SALE', 'RETURN');

CREATE TABLE inventory_stock_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES inventory_products(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES inventory_product_batches(id) ON DELETE SET NULL,
    movement_type inventory_stock_movement_type NOT NULL,
    quantity INT NOT NULL,
    reason TEXT,
    reference TEXT, -- e.g., invoice number, adjustment note
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_inventory_stock_movements_product_id ON inventory_stock_movements(product_id);
-- Performance indexes for inventory dashboard
CREATE INDEX IF NOT EXISTS idx_inventory_products_active_qty ON inventory_products(is_active, qty_on_hand) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_products_reorder ON inventory_products(qty_on_hand, reorder_point) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_products_category ON inventory_products(category) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_batches_expiry ON inventory_product_batches(expiry_date);
CREATE INDEX IF NOT EXISTS idx_inventory_batches_product_expiry ON inventory_product_batches(product_id, expiry_date);

-- Composite index for dashboard queries
CREATE INDEX IF NOT EXISTS idx_inventory_dashboard_stats ON inventory_products(is_active, qty_on_hand, reorder_point, cost_price) WHERE is_active = true;

-- View: inventory_low_stock (products below reorder point)
CREATE OR REPLACE VIEW inventory_low_stock AS
SELECT 
    id AS product_id, 
    brand_name, 
    generic_name,
    category,
    subcategory,
    qty_on_hand,
    reorder_point
FROM inventory_products
WHERE is_active = true AND qty_on_hand <= reorder_point
ORDER BY qty_on_hand ASC;

-- View: inventory_expiring_soon (products expiring within 60 days)
CREATE OR REPLACE VIEW inventory_expiring_soon AS
SELECT 
    p.id AS product_id, 
    p.brand_name, 
    p.generic_name,
    p.category,
    p.subcategory,
    b.batch_number, 
    b.expiry_date, 
    b.quantity
FROM inventory_product_batches b
JOIN inventory_products p ON b.product_id = p.id
WHERE b.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '60 days')
AND p.is_active = true
ORDER BY b.expiry_date ASC;

-- View: inventory_total_inventory_value
CREATE OR REPLACE VIEW inventory_total_inventory_value AS
SELECT COALESCE(SUM(cost_price * qty_on_hand), 0) AS total_value
FROM inventory_products
WHERE is_active = true;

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
    p.qty_on_hand,
    p.sell_price,
  p.cost_price,
  p.reorder_point,
    p.next_expiry,
    p.is_active
FROM inventory_products p
LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
WHERE p.is_active = true
ORDER BY p.brand_name ASC;

-- Seed sample suppliers
INSERT INTO inventory_suppliers(name, contact_person, phone_number, email, address) VALUES
('United Pharma', 'Sales Team', '+63 917 000 1111', 'sales@unitedpharma.ph', 'Taguig, Metro Manila'),
('MedExpress Distributors', 'Accounts', '+63 917 000 2222', 'orders@medexpress.ph', 'Makati, Metro Manila'),
('RX Wholesale', 'Support', '+63 917 000 3333', 'support@rxwholesale.ph', 'Quezon City, Metro Manila')
ON CONFLICT DO NOTHING;

-- Seed sample products (simplified structure)
INSERT INTO inventory_products (brand_name, generic_name, category, subcategory, supplier_id, qty_on_hand, reorder_point, cost_price, sell_price, next_expiry) VALUES
('Biogesic 500mg', 'Paracetamol', 'Over-the-Counter (OTC) Medicines', 'Analgesics & Antipyretics', 
 (SELECT id FROM inventory_suppliers WHERE name='United Pharma'), 150, 100, 1.50, 3.00, '2025-12-31'),

('Amoxicillin 500mg', 'Amoxicillin', 'Prescription Medicines (Rx)', 'Antibiotics', 
 (SELECT id FROM inventory_suppliers WHERE name='MedExpress Distributors'), 75, 50, 6.00, 10.00, '2025-11-30'),

('Ventolin Inhaler', 'Salbutamol', 'Prescription Medicines (Rx)', 'Respiratory', 
 (SELECT id FROM inventory_suppliers WHERE name='RX Wholesale'), 25, 10, 180.00, 240.00, '2026-01-15'),

('Omeprazole 20mg', 'Omeprazole', 'Prescription Medicines (Rx)', 'Gastrointestinal', 
 (SELECT id FROM inventory_suppliers WHERE name='United Pharma'), 60, 40, 6.00, 12.00, '2025-10-20'),

('Cetirizine 10mg', 'Cetirizine', 'Over-the-Counter (OTC) Medicines', 'Allergy & Antihistamines', 
 (SELECT id FROM inventory_suppliers WHERE name='MedExpress Distributors'), 90, 60, 3.00, 6.00, '2025-09-30'),

('Ascorbic Acid 500mg', 'Vitamin C (Ascorbic Acid)', 'Vitamins & Supplements', 'Single Vitamins', 
 (SELECT id FROM inventory_suppliers WHERE name='RX Wholesale'), 120, 80, 2.00, 5.00, '2026-02-28')
ON CONFLICT DO NOTHING;
-- View: inventory_stockout_items (products with zero quantity)
CREATE OR REPLACE VIEW inventory_stockout_items AS
SELECT id AS product_id, brand_name, generic_name, category, subcategory
FROM inventory_products
WHERE is_active = true AND qty_on_hand = 0;

-- View: inventory_category_value_breakdown
CREATE OR REPLACE VIEW inventory_category_value_breakdown AS
SELECT 
    category, 
    COALESCE(SUM(cost_price * qty_on_hand), 0) AS value
FROM inventory_products
WHERE is_active = true
GROUP BY category
ORDER BY value DESC;

-- View: inventory_total_units_on_hand
CREATE OR REPLACE VIEW inventory_total_units_on_hand AS
SELECT COALESCE(SUM(qty_on_hand), 0) AS total_units
FROM inventory_products
WHERE is_active = true;

-- -------------------------------------------
-- POS TABLES
-- -------------------------------------------

-- Table: pos_sales
-- Combined table for POS sales transactions and items
CREATE TABLE pos_sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_number VARCHAR(50) NOT NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
    cashier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    -- Transaction-level fields
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount_type discount_type,
    vat_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    payment_method payment_method NOT NULL,
    payment_reference VARCHAR(100), -- For card/GCash/HMO reference numbers
    cash_received NUMERIC(10, 2), -- For cash payments
    change_given NUMERIC(10, 2), -- For cash payments
    status transaction_status NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    
    -- Item-level fields (one row per item in the transaction)
    product_id UUID REFERENCES inventory_products(id) ON DELETE SET NULL,
    service_name VARCHAR(200), -- For services like consultations, lab tests
    product_name VARCHAR(200) NOT NULL, -- Store name for historical records
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL,
    line_total NUMERIC(10, 2) NOT NULL,
    batch_id UUID REFERENCES inventory_product_batches(id) ON DELETE SET NULL,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster lookups
CREATE INDEX idx_pos_sales_number ON pos_sales(transaction_number);
CREATE INDEX idx_pos_sales_patient ON pos_sales(patient_id);
CREATE INDEX idx_pos_sales_cashier ON pos_sales(cashier_id);
CREATE INDEX idx_pos_sales_date ON pos_sales(created_at);
CREATE INDEX idx_pos_sales_product ON pos_sales(product_id);
CREATE INDEX idx_pos_sales_status ON pos_sales(status);

-- Table: pos_hold_transactions
-- Stores temporarily held transactions
CREATE TABLE pos_hold_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hold_reference VARCHAR(50) UNIQUE NOT NULL,
    cashier_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
    transaction_data JSONB NOT NULL, -- Store the entire transaction as JSON (now contains pos_sales structure)
    notes TEXT,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for cleanup of expired holds
CREATE INDEX idx_pos_hold_expires ON pos_hold_transactions(expires_at);

-- Table: pos_discounts
-- Stores discount configurations
CREATE TABLE pos_discounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    type discount_type NOT NULL,
    value NUMERIC(10, 2) NOT NULL, -- Percentage or fixed amount
    is_active BOOLEAN DEFAULT true,
    min_amount NUMERIC(10, 2), -- Minimum transaction amount
    max_amount NUMERIC(10, 2), -- Maximum discount amount
    valid_from TIMESTAMPTZ DEFAULT NOW(),
    valid_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: pos_services
-- Stores non-inventory services (consultations, lab tests, etc.)
CREATE TABLE pos_services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(200) NOT NULL,
    service_code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    category VARCHAR(100), -- 'CONSULTATION', 'LAB_TEST', 'PROCEDURE', etc.
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for service lookups
CREATE INDEX idx_pos_services_code ON pos_services(service_code);
CREATE INDEX idx_pos_services_category ON pos_services(category);

-- -------------------------------------------
-- POS VIEWS
-- -------------------------------------------

-- View: pos_daily_sales_summary
CREATE OR REPLACE VIEW pos_daily_sales_summary AS
SELECT 
    DATE(created_at) as sale_date,
    COUNT(DISTINCT transaction_number) as total_transactions,
    SUM(total_amount) as total_sales,
    SUM(CASE WHEN payment_method = 'CASH' THEN total_amount ELSE 0 END) as cash_sales,
    SUM(CASE WHEN payment_method = 'CARD' THEN total_amount ELSE 0 END) as card_sales,
    SUM(CASE WHEN payment_method = 'G-CASH' THEN total_amount ELSE 0 END) as gcash_sales,
    SUM(CASE WHEN payment_method = 'HMO_INSURANCE' THEN total_amount ELSE 0 END) as hmo_sales,
    AVG(total_amount) as average_transaction_value
FROM pos_sales 
WHERE status = 'COMPLETED'
GROUP BY DATE(created_at)
ORDER BY sale_date DESC;

-- View: pos_top_selling_items
CREATE OR REPLACE VIEW pos_top_selling_items AS
SELECT 
    COALESCE(p.brand_name, s.service_name) as item_name,
    SUM(s.quantity) as total_quantity_sold,
    SUM(s.line_total) as total_revenue,
    COUNT(DISTINCT s.transaction_number) as transaction_count
FROM pos_sales s
LEFT JOIN inventory_products p ON s.product_id = p.id
WHERE s.status = 'COMPLETED'
GROUP BY COALESCE(p.brand_name, s.service_name)
ORDER BY total_quantity_sold DESC;

-- View: pos_cashier_performance
CREATE OR REPLACE VIEW pos_cashier_performance AS
SELECT
    COALESCE(s.first_name || ' ' || s.last_name, u.email) as cashier_name,
    COUNT(DISTINCT ps.transaction_number) as total_transactions,
    SUM(ps.total_amount) as total_sales,
    AVG(ps.total_amount) as average_transaction_value,
    COUNT(CASE WHEN ps.status = 'COMPLETED' THEN 1 END) as completed_transactions,
    COUNT(CASE WHEN ps.status = 'CANCELLED' THEN 1 END) as cancelled_transactions
FROM pos_sales ps
JOIN users u ON ps.cashier_id = u.id
LEFT JOIN staff s ON u.id = s.user_id
GROUP BY u.id, COALESCE(s.first_name || ' ' || s.last_name, u.email)
ORDER BY total_sales DESC;

-- Insert sample specializations (now stored directly in doctors table)
-- Note: Specializations are now stored as VARCHAR in doctors.specialization field

-- Insert sample users (password: 'password123' - hashed with bcrypt)
-- Admin user (admin account, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('admin@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'ADMIN', true, true);

-- Doctor users (admin-created accounts, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('dr.smith@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true),
('dr.johnson@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true),
('dr.wilson@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'DOCTOR', true, true);

-- Patient users
INSERT INTO users (email, password_hash, role, is_email_verified) VALUES
('patient1@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true),
('patient2@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true),
('patient3@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'PATIENT', true);

-- Staff users (admin-created accounts, profile_completed = true)
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed) VALUES
('staff1@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true),
('staff2@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true),
('staff3@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'STAFF', true, true);

-- Insert doctor profiles
INSERT INTO doctors (user_id, first_name, middle_name, last_name, phone_number, specialization, license_number, bio, consultation_fee) VALUES
((SELECT id FROM users WHERE email = 'dr.smith@medisync.com'), 'John', 'Michael', 'Smith', '+1234567891', 'Cardiology', 'MD12345', 'Experienced cardiologist with 15+ years of practice', 150.00),
((SELECT id FROM users WHERE email = 'dr.johnson@medisync.com'), 'Sarah', 'Elizabeth', 'Johnson', '+1234567892', 'Pediatrics', 'MD12346', 'Pediatrician specializing in child development', 120.00),
((SELECT id FROM users WHERE email = 'dr.wilson@medisync.com'), 'Michael', 'David', 'Wilson', '+1234567893', 'General Medicine', 'MD12347', 'Family medicine practitioner with holistic approach', 100.00);

-- Add INVENTORY_ADMIN role to user_role enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'user_role' AND e.enumlabel = 'INVENTORY_ADMIN') THEN
    ALTER TYPE user_role ADD VALUE 'INVENTORY_ADMIN';
  END IF;
END $$;

-- Insert inventory admin user (password: 'password123') - admin account, profile_completed = true
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed)
VALUES ('inventory@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'INVENTORY_ADMIN', true, true);

-- Add POS_ADMIN role to user_role enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'user_role' AND e.enumlabel = 'POS_ADMIN') THEN
    ALTER TYPE user_role ADD VALUE 'POS_ADMIN';
  END IF;
END $$;

-- Insert POS admin user (password: 'password123') - admin account, profile_completed = true
INSERT INTO users (email, password_hash, role, is_email_verified, profile_completed)
VALUES ('pos@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'POS_ADMIN', true, true);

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

-- Insert sample POS services
INSERT INTO pos_services (service_name, service_code, description, price, category) VALUES
('General Consultation', 'CONS001', 'Standard doctor consultation', 500.00, 'CONSULTATION'),
('Cardiology Consultation', 'CONS002', 'Specialist cardiology consultation', 800.00, 'CONSULTATION'),
('Pediatric Consultation', 'CONS003', 'Children specialist consultation', 600.00, 'CONSULTATION'),
('CBC Blood Test', 'LAB001', 'Complete Blood Count', 300.00, 'LAB_TEST'),
('Urinalysis', 'LAB002', 'Urine analysis', 150.00, 'LAB_TEST'),
('X-Ray Chest', 'PROC001', 'Chest X-Ray examination', 400.00, 'PROCEDURE'),
('ECG', 'PROC002', 'Electrocardiogram', 250.00, 'PROCEDURE');

-- Insert sample POS sales (combined transactions and items)
INSERT INTO pos_sales (
    transaction_number, patient_id, cashier_id, subtotal, discount_amount, discount_type, 
    vat_amount, total_amount, payment_method, cash_received, change_given, status, 
    product_id, product_name, quantity, unit_price, line_total, batch_id
) VALUES
-- Transaction 1: Patient 1, Cashier POS Admin, Biogesic purchase
('TXN-001', 
 (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')),
 (SELECT id FROM users WHERE email = 'pos@medisync.com'),
 3.00, 0.00, NULL, 0.00, 3.00, 'CASH', 5.00, 2.00, 'COMPLETED',
 (SELECT id FROM inventory_products WHERE brand_name = 'Biogesic 500mg'),
 'Biogesic 500mg', 1, 3.00, 3.00, NULL),

-- Transaction 2: Patient 2, Cashier POS Admin, Amoxicillin purchase
('TXN-002',
 (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')),
 (SELECT id FROM users WHERE email = 'pos@medisync.com'),
 10.00, 0.00, NULL, 0.00, 10.00, 'CASH', 10.00, 0.00, 'COMPLETED',
 (SELECT id FROM inventory_products WHERE brand_name = 'Amoxicillin 500mg'),
 'Amoxicillin 500mg', 1, 10.00, 10.00, NULL),

-- Transaction 3: Patient 3, Cashier POS Admin, Ventolin purchase
('TXN-003',
 (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')),
 (SELECT id FROM users WHERE email = 'pos@medisync.com'),
 240.00, 0.00, NULL, 0.00, 240.00, 'CASH', 250.00, 10.00, 'COMPLETED',
 (SELECT id FROM inventory_products WHERE brand_name = 'Ventolin Inhaler'),
 'Ventolin Inhaler', 1, 240.00, 240.00, NULL),

-- Transaction 4: No patient, Cashier POS Admin, Multiple items with discount
('TXN-004',
 NULL,
 (SELECT id FROM users WHERE email = 'pos@medisync.com'),
 18.00, 2.00, 'FIXED_AMOUNT', 0.00, 16.00, 'CASH', 20.00, 4.00, 'COMPLETED',
 (SELECT id FROM inventory_products WHERE brand_name = 'Omeprazole 20mg'),
 'Omeprazole 20mg', 1, 12.00, 12.00, NULL),

-- Transaction 4 continued: Second item in same transaction
('TXN-004',
 NULL,
 (SELECT id FROM users WHERE email = 'pos@medisync.com'),
 18.00, 2.00, 'FIXED_AMOUNT', 0.00, 16.00, 'CASH', 20.00, 4.00, 'COMPLETED',
 (SELECT id FROM inventory_products WHERE brand_name = 'Cetirizine 10mg'),
 'Cetirizine 10mg', 1, 6.00, 6.00, NULL);

-- Insert sample POS discounts
INSERT INTO pos_discounts (name, type, value, min_amount, max_amount) VALUES
('Senior Citizen Discount', 'PERCENTAGE', 20.00, 0.00, 1000.00),
('PWD Discount', 'PERCENTAGE', 20.00, 0.00, 1000.00),
('SC/PWD Fixed Discount', 'SC_PWD', 0.00, 0.00, 200.00),
('Bulk Purchase Discount', 'PERCENTAGE', 10.00, 1000.00, 5000.00);

-- Insert patient profiles
INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address) VALUES
((SELECT id FROM users WHERE email = 'patient1@medisync.com'), 'Alice', 'Marie', 'Brown', '+1234567894', '1990-05-15', 'FEMALE', '123 Main St, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient2@medisync.com'), 'Bob', 'James', 'Davis', '+1234567895', '1985-08-22', 'MALE', '456 Oak Ave, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient3@medisync.com'), 'Carol', 'Ann', 'Miller', '+1234567896', '1992-12-10', 'FEMALE', '789 Pine Rd, City, State 12345');

-- Insert staff profiles
INSERT INTO staff (user_id, first_name, middle_name, last_name, phone_number, employee_id, department, job_title, hire_date, salary) VALUES
((SELECT id FROM users WHERE email = 'staff1@medisync.com'), 'Maria', 'Cruz', 'Santos', '+639999999996', 'EMP001', 'Reception', 'Receptionist', '2024-01-15', 25000.00),
((SELECT id FROM users WHERE email = 'staff2@medisync.com'), 'Juan', 'Carlos', 'Cruz', '+639999999995', 'EMP002', 'Administration', 'Administrative Assistant', '2024-02-01', 28000.00),
((SELECT id FROM users WHERE email = 'staff3@medisync.com'), 'Ana', 'Isabel', 'Reyes', '+639999999994', 'EMP003', 'Nursing', 'Nurse Assistant', '2024-03-01', 30000.00);

-- Note: Removed doctor_schedules - all doctors have fixed 9 AM to 12 PM schedule

-- Insert sample doctor exceptions (unavailable days)
INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES
-- Dr. Smith unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-12-26', false, 'Boxing Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2026-01-01', false, 'New Year Day'),

-- Dr. Johnson unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2026-01-01', false, 'New Year Day'),

-- Dr. Wilson unavailable on specific dates
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-12-25', false, 'Christmas Day'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2026-01-01', false, 'New Year Day');

-- Insert sample appointments
INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit) VALUES
-- Today's appointments for Dr. Smith (Updated to current date)
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-10-03', 'PENDING', 'Heart checkup - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-10-03', 'PENDING', 'Blood pressure check - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-10-03', 'APPROVED', 'ECG Test - Today'),

-- Tomorrow's appointments for Dr. Smith (Updated to current date + 1)
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-10-04', 'PENDING', 'Follow-up consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-10-04', 'PENDING', 'Cardiac stress test'),

-- Day after tomorrow for Dr. Smith
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-29', 'PENDING', 'Echocardiogram'),

-- This week appointments for Dr. Johnson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-08-28', 'PENDING', 'Child wellness check'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-08-30', 'PENDING', 'Vaccination appointment'),

-- This week appointments for Dr. Wilson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-08-29', 'PENDING', 'General consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-08-31', 'PENDING', 'Annual physical exam');

-- Insert sample queue entries
INSERT INTO queue (patient_id, doctor_id, appointment_id, queue_type, queue_date, queue_number, status) VALUES
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')) AND appointment_date = '2025-10-03' LIMIT 1), 'appointment', '2025-10-03', 1, 'WAITING'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')) AND appointment_date = '2025-08-28' LIMIT 1), 'appointment', '2025-08-28', 1, 'WAITING'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), (SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')) AND appointment_date = '2025-08-29' LIMIT 1), 'appointment', '2025-08-29', 1, 'WAITING');

-- Insert sample walk-in queue entries with different statuses
INSERT INTO queue (patient_id, doctor_id, queue_type, queue_date, queue_number, status, reason_for_visit) VALUES
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), 'walk-in', '2025-10-03', 4, 'WAITING', 'Walk-in consultation for chest pain'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), 'walk-in', '2025-10-03', 2, 'CALLING', 'Walk-in consultation for fever'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), 'walk-in', '2025-10-03', 2, 'SERVING', 'Walk-in consultation for back pain');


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
-- Email: staff1@medisync.com, Password: password123 (Maria Santos - Receptionist)
-- Email: staff2@medisync.com, Password: password123 (Juan Cruz - Administrative Assistant)  
-- Email: staff3@medisync.com, Password: password123 (Ana Reyes - Nurse Assistant)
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
