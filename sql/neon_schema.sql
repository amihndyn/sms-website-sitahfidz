-- =============================================================================
-- SIMTAHFIDZ — SD ISLAM AL IKHLAS (TAHUN AJARAN 2027/2028)
-- PostgreSQL Schema (Compatible with Neon Serverless PostgreSQL)
-- Run using DIRECT_URL when applying migrations.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE NOT NULL CHECK (code IN ('ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA')),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone VARCHAR(40),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);

-- 3. Academic Years
CREATE TABLE IF NOT EXISTS academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(30) UNIQUE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Semesters
CREATE TABLE IF NOT EXISTS semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  name VARCHAR(40) NOT NULL,
  term_number SMALLINT NOT NULL CHECK (term_number IN (1, 2)),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(academic_year_id, term_number)
);

-- 5. Classes
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  name VARCHAR(60) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(academic_year_id, name)
);

-- 6. Parents
CREATE TABLE IF NOT EXISTS parents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL,
  email VARCHAR(180),
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7. Teachers (Ustadz / Ustadzah)
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  teacher_code VARCHAR(40) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  gender CHAR(1) NOT NULL CHECK (gender IN ('L', 'P')),
  photo_url TEXT,
  whatsapp_number VARCHAR(40) NOT NULL,
  email VARCHAR(180),
  position VARCHAR(100) NOT NULL DEFAULT 'Pengajar Tahfidz',
  specialization TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_teachers_name ON teachers(full_name);

-- 8. Halaqahs
CREATE TABLE IF NOT EXISTS halaqahs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  class_label VARCHAR(80),
  schedule_summary VARCHAR(200),
  target_description TEXT,
  status VARCHAR(25) NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'ARSIP')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_halaqahs_teacher ON halaqahs(teacher_id);

-- 9. Students (Santri)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nis VARCHAR(40) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  photo_url TEXT,
  gender CHAR(1) NOT NULL CHECK (gender IN ('L', 'P')),
  birth_place VARCHAR(100),
  birth_date DATE,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  class_name VARCHAR(60) NOT NULL,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  parent_id UUID REFERENCES parents(id) ON DELETE SET NULL,
  parent_name VARCHAR(150) NOT NULL,
  parent_whatsapp VARCHAR(40) NOT NULL,
  current_halaqah_id UUID REFERENCES halaqahs(id) ON DELETE SET NULL,
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  target_description TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_students_nis ON students(nis);
CREATE INDEX IF NOT EXISTS idx_students_name ON students(full_name);
CREATE INDEX IF NOT EXISTS idx_students_halaqah ON students(current_halaqah_id);

-- 10. Halaqah Membership History (preserves history when student moves halaqah/class)
CREATE TABLE IF NOT EXISTS halaqah_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  halaqah_id UUID NOT NULL REFERENCES halaqahs(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
  left_at DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(halaqah_id, student_id, joined_at)
);

-- 11. Quran Surahs (114 verified metadata rows)
CREATE TABLE IF NOT EXISTS quran_surahs (
  surah_number SMALLINT PRIMARY KEY CHECK (surah_number BETWEEN 1 AND 114),
  name_arabic VARCHAR(100) NOT NULL,
  name_latin VARCHAR(100) NOT NULL,
  translation_id VARCHAR(120) NOT NULL,
  ayah_count SMALLINT NOT NULL CHECK (ayah_count > 0),
  revelation_type VARCHAR(20) NOT NULL CHECK (revelation_type IN ('Makkiyah', 'Madaniyah')),
  juz_start SMALLINT NOT NULL CHECK (juz_start BETWEEN 1 AND 30),
  juz_end SMALLINT NOT NULL CHECK (juz_end BETWEEN 1 AND 30),
  page_start SMALLINT NOT NULL CHECK (page_start BETWEEN 1 AND 604),
  page_end SMALLINT NOT NULL CHECK (page_end BETWEEN 1 AND 604)
);

-- 12. Quran Verses (cached from trusted verified API, never AI-generated)
CREATE TABLE IF NOT EXISTS quran_verses (
  id BIGSERIAL PRIMARY KEY,
  surah_number SMALLINT NOT NULL REFERENCES quran_surahs(surah_number) ON DELETE CASCADE,
  ayah_number SMALLINT NOT NULL,
  text_uthmani TEXT NOT NULL,
  juz_number SMALLINT NOT NULL CHECK (juz_number BETWEEN 1 AND 30),
  page_number SMALLINT NOT NULL CHECK (page_number BETWEEN 1 AND 604),
  source_name VARCHAR(100) NOT NULL,
  UNIQUE(surah_number, ayah_number)
);

-- 13. Quran Juz Mappings (30 Juz)
CREATE TABLE IF NOT EXISTS quran_juz_mappings (
  juz_number SMALLINT PRIMARY KEY CHECK (juz_number BETWEEN 1 AND 30),
  start_surah SMALLINT NOT NULL REFERENCES quran_surahs(surah_number),
  start_ayah SMALLINT NOT NULL,
  end_surah SMALLINT NOT NULL REFERENCES quran_surahs(surah_number),
  end_ayah SMALLINT NOT NULL,
  page_start SMALLINT NOT NULL,
  page_end SMALLINT NOT NULL,
  total_ayahs INTEGER NOT NULL
);

-- 14. Configurable Assessment Categories
CREATE TABLE IF NOT EXISTS assessment_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope VARCHAR(30) NOT NULL CHECK (scope IN ('ZIYADAH', 'MURAJAAH', 'TASMI', 'UJIAN')),
  code VARCHAR(40) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 4,
  weight NUMERIC(5,2) NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(scope, code)
);

-- 15. Memorization Targets
CREATE TABLE IF NOT EXISTS memorization_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope VARCHAR(20) NOT NULL CHECK (scope IN ('SANTRI', 'HALAQAH', 'KELAS')),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  halaqah_id UUID REFERENCES halaqahs(id) ON DELETE CASCADE,
  class_name VARCHAR(60),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  semester_id UUID REFERENCES semesters(id) ON DELETE SET NULL,
  period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('HARIAN', 'MINGGUAN', 'BULANAN', 'SEMESTER', 'TAHUNAN', 'JUZ')),
  title VARCHAR(180) NOT NULL,
  target_method VARCHAR(20) NOT NULL CHECK (target_method IN ('RENTANG_SURAH', 'JUZ', 'AYAT', 'HALAMAN')),
  start_surah SMALLINT REFERENCES quran_surahs(surah_number),
  start_ayah SMALLINT,
  end_surah SMALLINT REFERENCES quran_surahs(surah_number),
  end_ayah SMALLINT,
  target_juz_number SMALLINT CHECK (target_juz_number BETWEEN 1 AND 30),
  target_value NUMERIC(8,2) NOT NULL CHECK (target_value > 0),
  due_date DATE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Memorization Records (Ziyadah / Setoran Hafalan)
CREATE TABLE IF NOT EXISTS memorization_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  halaqah_id UUID REFERENCES halaqahs(id) ON DELETE SET NULL,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  setoran_type VARCHAR(30) NOT NULL CHECK (setoran_type IN ('HAFALAN_BARU', 'PENGULANGAN', 'PERBAIKAN')),
  surah_number SMALLINT NOT NULL REFERENCES quran_surahs(surah_number),
  start_ayah SMALLINT NOT NULL CHECK (start_ayah >= 1),
  end_ayah SMALLINT NOT NULL CHECK (end_ayah >= start_ayah),
  ayah_count SMALLINT NOT NULL CHECK (ayah_count > 0),
  unique_new_ayahs SMALLINT NOT NULL DEFAULT 0,
  juz_number SMALLINT NOT NULL CHECK (juz_number BETWEEN 1 AND 30),
  scores_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  average_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  status VARCHAR(25) NOT NULL CHECK (status IN ('LULUS', 'MENGULANG', 'PERLU_PERBAIKAN')),
  notes_mistake TEXT,
  notes_tajwid TEXT,
  notes_makhraj TEXT,
  notes_order TEXT,
  recommendation TEXT,
  next_target TEXT,
  general_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_mem_student_date ON memorization_records(student_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_mem_halaqah ON memorization_records(halaqah_id);
CREATE INDEX IF NOT EXISTS idx_mem_surah ON memorization_records(surah_number);

-- 17. Murajaah Records
CREATE TABLE IF NOT EXISTS murajaah_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  halaqah_id UUID REFERENCES halaqahs(id) ON DELETE SET NULL,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  murajaah_type VARCHAR(30) NOT NULL CHECK (murajaah_type IN ('HARIAN', 'MINGGUAN', 'BULANAN', 'JUZ', 'SELURUH_HAFALAN', 'PERSIAPAN_UJIAN')),
  surah_number SMALLINT NOT NULL REFERENCES quran_surahs(surah_number),
  start_ayah SMALLINT NOT NULL CHECK (start_ayah >= 1),
  end_ayah SMALLINT NOT NULL CHECK (end_ayah >= start_ayah),
  ayah_count SMALLINT NOT NULL CHECK (ayah_count > 0),
  juz_number SMALLINT NOT NULL CHECK (juz_number BETWEEN 1 AND 30),
  method VARCHAR(80),
  scores_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  average_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL CHECK (status IN ('SANGAT_LANCAR', 'LANCAR', 'KURANG_LANCAR', 'PERLU_PENGULANGAN', 'BELUM_DISELESAIKAN')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_murajaah_student_date ON murajaah_records(student_id, record_date DESC);

-- 18. Tasmi' Sessions
CREATE TABLE IF NOT EXISTS tasmi_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  examiner_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tasmi_type VARCHAR(30) NOT NULL CHECK (tasmi_type IN ('PER_SURAH', 'PER_JUZ', 'BEBERAPA_JUZ', 'TARGET_TERTENTU')),
  material_label VARCHAR(180) NOT NULL,
  surah_number SMALLINT REFERENCES quran_surahs(surah_number),
  start_ayah SMALLINT,
  end_ayah SMALLINT,
  juz_number SMALLINT CHECK (juz_number BETWEEN 1 AND 30),
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  average_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  result_status VARCHAR(35) NOT NULL CHECK (result_status IN ('LULUS', 'LULUS_DENGAN_CATATAN', 'MENGULANG', 'BELUM_MEMENUHI_TARGET')),
  examiner_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Tasmi' Assessments (indicator breakdown)
CREATE TABLE IF NOT EXISTS tasmi_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tasmi_session_id UUID NOT NULL REFERENCES tasmi_sessions(id) ON DELETE CASCADE,
  indicator_code VARCHAR(40) NOT NULL,
  indicator_name VARCHAR(100) NOT NULL,
  score NUMERIC(5,2) NOT NULL,
  notes TEXT
);

-- 20. Exam Periods
CREATE TABLE IF NOT EXISTS exam_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL,
  period_label VARCHAR(60) NOT NULL,
  exam_type VARCHAR(40) NOT NULL CHECK (exam_type IN ('HAFALAN_BARU', 'MURAJAAH', 'PER_JUZ', 'SAMBUNG_AYAT', 'TEBAK_SURAH', 'KELANCARAN', 'AKHIR_SEMESTER')),
  grade_level VARCHAR(40),
  halaqah_id UUID REFERENCES halaqahs(id) ON DELETE SET NULL,
  material TEXT NOT NULL,
  target_description TEXT,
  exam_date DATE NOT NULL,
  examiner_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Exam Records
CREATE TABLE IF NOT EXISTS exam_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_period_id UUID NOT NULL REFERENCES exam_periods(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  examiner_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  material_tested TEXT NOT NULL,
  reading_result TEXT,
  errors_found TEXT,
  notes TEXT,
  final_score NUMERIC(5,2) NOT NULL,
  pass_status VARCHAR(30) NOT NULL CHECK (pass_status IN ('LULUS', 'LULUS_BERSYARAT', 'MENGULANG')),
  graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(exam_period_id, student_id)
);

-- 22. Exam Scores (per-indicator)
CREATE TABLE IF NOT EXISTS exam_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_record_id UUID NOT NULL REFERENCES exam_records(id) ON DELETE CASCADE,
  indicator_code VARCHAR(40) NOT NULL,
  indicator_name VARCHAR(100) NOT NULL,
  score NUMERIC(5,2) NOT NULL
);

-- 23. Halaqah Attendances
CREATE TABLE IF NOT EXISTS halaqah_attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  halaqah_id UUID NOT NULL REFERENCES halaqahs(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  attendance_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'ALPA')),
  notes TEXT,
  correction_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(halaqah_id, student_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_date ON halaqah_attendances(attendance_date);

-- 24. Schedules / Calendar Events
CREATE TABLE IF NOT EXISTS schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  title VARCHAR(180) NOT NULL,
  event_type VARCHAR(30) NOT NULL CHECK (event_type IN ('HALAQAH', 'ZIYADAH', 'MURAJAAH', 'TASMI', 'UJIAN', 'EVALUASI', 'LIBUR')),
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  halaqah_id UUID REFERENCES halaqahs(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  class_name VARCHAR(60),
  description TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(event_date);

-- 25. Report Cards (Rapor Tahfidz)
CREATE TABLE IF NOT EXISTS report_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  semester_label VARCHAR(40) NOT NULL,
  total_new_ayahs INTEGER NOT NULL DEFAULT 0,
  completed_juz_count NUMERIC(4,2) NOT NULL DEFAULT 0,
  ziyadah_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  murajaah_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  tasmi_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  exam_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  strengths TEXT,
  improvements TEXT,
  next_target TEXT,
  teacher_recommendation TEXT,
  approval_status VARCHAR(25) NOT NULL DEFAULT 'DRAFT' CHECK (approval_status IN ('DRAFT', 'DISETUJUI', 'DITERBITKAN')),
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, academic_year_id, semester_label)
);

-- 26. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  target_role VARCHAR(40),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  notif_type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name VARCHAR(150),
  user_role VARCHAR(40),
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(80),
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

-- 28. System Settings
CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
