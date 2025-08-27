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

CREATE TYPE user_role AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN');
CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');
CREATE TYPE appointment_status AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'IN_PROGRESS');
CREATE TYPE queue_status AS ENUM ('WAITING', 'IN_CONSULTATION', 'FINISHED');
CREATE TYPE notification_type AS ENUM ('APPOINTMENT_REMINDER', 'QUEUE_UPDATE', 'CHAT_MESSAGE', 'ANNOUNCEMENT');
CREATE TYPE invoice_status AS ENUM ('UNPAID', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED');
CREATE TYPE payment_method AS ENUM ('CASH', 'G-CASH', 'MAYA');


-- -------------------------------------------
-- CORE TABLES
-- -------------------------------------------

-- Table: users
-- Stores login and basic profile information for all individuals.
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) UNIQUE,
    role user_role NOT NULL,
    profile_picture_url TEXT,
    is_active BOOLEAN DEFAULT true,
    is_email_verified BOOLEAN DEFAULT false,
    email_verification_token VARCHAR(255),
    email_verification_expires TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    reset_password_token VARCHAR(255),
    reset_password_expires TIMESTAMPTZ
);
-- Index for faster email lookups during login
CREATE INDEX idx_users_email ON users(email);


-- Table: specializations
-- Stores the different medical specializations available (e.g., Cardiology, Pediatrics).
CREATE TABLE specializations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- Table: doctors
-- Extends the 'users' table with doctor-specific information.
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    specialization_id UUID NOT NULL REFERENCES specializations(id) ON DELETE RESTRICT,
    license_number VARCHAR(50) UNIQUE NOT NULL,
    bio TEXT,
    consultation_fee NUMERIC(10, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Index for quick lookup of doctors by specialization
CREATE INDEX idx_doctors_specialization_id ON doctors(specialization_id);


-- Table: patients
-- Extends the 'users' table with patient-specific information.
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date_of_birth DATE NOT NULL,
    gender gender_type,
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- Table: schedules
-- Defines the availability of doctors on specific days.
CREATE TABLE schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL, -- 0=Sunday, 1=Monday, ..., 6=Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_doctor_day UNIQUE (doctor_id, day_of_week)
);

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
    schedule_id UUID REFERENCES schedules(id) ON DELETE SET NULL, -- Can be null if it's a special appointment
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status appointment_status DEFAULT 'SCHEDULED',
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
-- Manages the real-time patient queue for a doctor on a given day.
CREATE TABLE queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID UNIQUE NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    queue_number INT NOT NULL,
    status queue_status DEFAULT 'WAITING',
    check_in_time TIMESTAMPTZ DEFAULT NOW(),
    consultation_start_time TIMESTAMPTZ,
    consultation_end_time TIMESTAMPTZ,
    CONSTRAINT unique_queue_doctor_date_number UNIQUE (doctor_id, queue_date, queue_number)
);
-- Index for fetching the queue for a specific doctor on a specific day
CREATE INDEX idx_queue_doctor_date ON queue(doctor_id, queue_date);


-- Table: medical_records
-- Stores patient medical history and documents.
CREATE TABLE medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    record_date TIMESTAMPTZ DEFAULT NOW(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    document_url TEXT, -- URL to a stored document (e.g., in S3)
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Index for fetching a patient's medical records
CREATE INDEX idx_medical_records_patient_id ON medical_records(patient_id);


-- Table: prescriptions
-- Stores prescriptions issued by doctors for a specific appointment.
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID UNIQUE NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    issue_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Indexes for common prescription queries
CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_doctor_id ON prescriptions(doctor_id);


-- Table: prescription_items
-- Line items for each prescription, detailing medications and instructions.
CREATE TABLE prescription_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
    medication_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_prescription_items_prescription_id ON prescription_items(prescription_id);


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

-- Table: notifications
-- Stores push notifications for users.
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    related_entity_id UUID, -- e.g., an appointment_id or chat_message_id
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Index for fetching a user's notifications
CREATE INDEX idx_notifications_user_id ON notifications(user_id);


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
-- SAMPLE DATA FOR TESTING
-- -------------------------------------------

-- Insert sample specializations
INSERT INTO specializations (name, description) VALUES
('Cardiology', 'Heart and cardiovascular system specialist'),
('Pediatrics', 'Children and adolescent medicine'),
('General Medicine', 'General practitioner and family medicine'),
('Dermatology', 'Skin, hair, and nail conditions'),
('Orthopedics', 'Bones, joints, and musculoskeletal system');

-- Insert sample users (password: 'password123' - hashed with bcrypt)
-- Admin user
INSERT INTO users (email, password_hash, first_name, last_name, phone_number, role, is_email_verified) VALUES
('admin@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Admin', 'User', '+1234567890', 'ADMIN', true);

-- Doctor users
INSERT INTO users (email, password_hash, first_name, last_name, phone_number, role, is_email_verified) VALUES
('dr.smith@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'John', 'Smith', '+1234567891', 'DOCTOR', true),
('dr.johnson@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Sarah', 'Johnson', '+1234567892', 'DOCTOR', true),
('dr.wilson@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Michael', 'Wilson', '+1234567893', 'DOCTOR', true);

-- Patient users
INSERT INTO users (email, password_hash, first_name, last_name, phone_number, role, is_email_verified) VALUES
('patient1@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Alice', 'Brown', '+1234567894', 'PATIENT', true),
('patient2@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Bob', 'Davis', '+1234567895', 'PATIENT', true),
('patient3@medisync.com', '$2a$10$zslm8qmw9BKJ0X/cypLPdenKj03/htkvhdamK7hRkNE2rokpZE8Em', 'Carol', 'Miller', '+1234567896', 'PATIENT', true);

-- Insert doctor profiles
INSERT INTO doctors (user_id, specialization_id, license_number, bio, consultation_fee) VALUES
((SELECT id FROM users WHERE email = 'dr.smith@medisync.com'), (SELECT id FROM specializations WHERE name = 'Cardiology'), 'MD12345', 'Experienced cardiologist with 15+ years of practice', 150.00),
((SELECT id FROM users WHERE email = 'dr.johnson@medisync.com'), (SELECT id FROM specializations WHERE name = 'Pediatrics'), 'MD12346', 'Pediatrician specializing in child development', 120.00),
((SELECT id FROM users WHERE email = 'dr.wilson@medisync.com'), (SELECT id FROM specializations WHERE name = 'General Medicine'), 'MD12347', 'Family medicine practitioner with holistic approach', 100.00);

-- Insert patient profiles
INSERT INTO patients (user_id, date_of_birth, gender, address) VALUES
((SELECT id FROM users WHERE email = 'patient1@medisync.com'), '1990-05-15', 'FEMALE', '123 Main St, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient2@medisync.com'), '1985-08-22', 'MALE', '456 Oak Ave, City, State 12345'),
((SELECT id FROM users WHERE email = 'patient3@medisync.com'), '1992-12-10', 'FEMALE', '789 Pine Rd, City, State 12345');

-- Insert sample schedules for doctors
INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time) VALUES
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), 1, '09:00:00', '17:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), 2, '09:00:00', '17:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), 3, '09:00:00', '17:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), 1, '08:00:00', '16:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), 2, '08:00:00', '16:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), 1, '10:00:00', '18:00:00'),
((SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), 4, '10:00:00', '18:00:00');

-- Insert sample appointments
INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason_for_visit) VALUES
-- Today's appointments for Dr. Smith
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-27', '09:00:00', 'SCHEDULED', 'Heart checkup - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-27', '14:00:00', 'SCHEDULED', 'Blood pressure check - Today'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-27', '16:00:00', 'IN_PROGRESS', 'ECG Test - Today'),

-- Tomorrow's appointments for Dr. Smith
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-28', '10:00:00', 'SCHEDULED', 'Follow-up consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-28', '15:00:00', 'SCHEDULED', 'Cardiac stress test'),

-- Day after tomorrow for Dr. Smith
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-29', '11:00:00', 'SCHEDULED', 'Echocardiogram'),

-- This week appointments for Dr. Johnson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-08-28', '14:00:00', 'SCHEDULED', 'Child wellness check'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient2@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-08-30', '09:00:00', 'SCHEDULED', 'Vaccination appointment'),

-- This week appointments for Dr. Wilson
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-08-29', '11:00:00', 'SCHEDULED', 'General consultation'),
((SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-08-31', '13:00:00', 'SCHEDULED', 'Annual physical exam');

-- Insert sample queue entries
INSERT INTO queue (appointment_id, doctor_id, queue_date, queue_number, status) VALUES
((SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')) AND appointment_date = '2025-08-27' LIMIT 1), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.smith@medisync.com')), '2025-08-27', 1, 'WAITING'),
((SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient1@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')) AND appointment_date = '2025-08-28' LIMIT 1), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.johnson@medisync.com')), '2025-08-28', 1, 'WAITING'),
((SELECT id FROM appointments WHERE patient_id = (SELECT id FROM patients WHERE user_id = (SELECT id FROM users WHERE email = 'patient3@medisync.com')) AND doctor_id = (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')) AND appointment_date = '2025-08-29' LIMIT 1), (SELECT id FROM doctors WHERE user_id = (SELECT id FROM users WHERE email = 'dr.wilson@medisync.com')), '2025-08-29', 1, 'WAITING');



-- Sample chat messages removed - chat will start empty for real conversations
