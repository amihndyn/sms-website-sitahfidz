export type RoleCode = 'ADMIN' | 'USTADZ' | 'KEPALA_SEKOLAH' | 'ORANG_TUA';

export interface AuthUser {
  id: string;
  role: RoleCode;
  fullName: string;
  email: string;
  phone?: string;
  teacherId?: string | null;
  parentId?: string | null;
  linkedStudentIds?: string[];
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AcademicYear {
  id: string;
  name: string;
  semesterName: string;
  termNumber: 1 | 2;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isArchived: boolean;
}

export interface Teacher {
  id: string;
  userId?: string | null;
  teacherCode: string;
  fullName: string;
  gender: 'L' | 'P';
  whatsappNumber: string;
  email?: string;
  position: string;
  specialization?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Halaqah {
  id: string;
  code: string;
  name: string;
  teacherId: string;
  academicYearId: string;
  classLabel: string;
  scheduleSummary: string;
  targetDescription: string;
  status: 'AKTIF' | 'ARSIP';
  createdAt: string;
}

export interface Student {
  id: string;
  nis: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  className: string;
  academicYearId: string;
  parentId?: string | null;
  parentName: string;
  parentWhatsapp: string;
  currentHalaqahId: string | null;
  joinDate: string;
  targetDescription: string;
  isArchived: boolean;
  createdAt: string;
  halaqahHistory?: Array<{
    halaqahId: string;
    halaqahName: string;
    joinedAt: string;
    leftAt?: string | null;
  }>;
}

export interface AssessmentCategory {
  id: string;
  scope: 'ZIYADAH' | 'MURAJAAH' | 'TASMI' | 'UJIAN';
  code: string;
  name: string;
  description?: string;
  maxScore: number;
  weight: number;
  isActive: boolean;
}

export type SetoranType = 'HAFALAN_BARU' | 'PENGULANGAN' | 'PERBAIKAN';
export type SetoranStatus = 'LULUS' | 'MENGULANG' | 'PERLU_PERBAIKAN';

export interface MemorizationRecord {
  id: string;
  studentId: string;
  halaqahId: string | null;
  teacherId: string;
  academicYearId: string;
  recordDate: string;
  setoranType: SetoranType;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  ayahCount: number;
  uniqueNewAyahs: number;
  juzNumber: number;
  scores: Record<string, number>;
  averageScore: number;
  status: SetoranStatus;
  notesMistake?: string;
  notesTajwid?: string;
  notesMakhraj?: string;
  notesOrder?: string;
  recommendation?: string;
  nextTarget?: string;
  generalNotes?: string;
  createdAt: string;
}

export type MurajaahType =
  | 'HARIAN'
  | 'MINGGUAN'
  | 'BULANAN'
  | 'JUZ'
  | 'SELURUH_HAFALAN'
  | 'PERSIAPAN_UJIAN';

export type MurajaahStatus =
  | 'SANGAT_LANCAR'
  | 'LANCAR'
  | 'KURANG_LANCAR'
  | 'PERLU_PENGULANGAN'
  | 'BELUM_DISELESAIKAN';

export interface MurajaahRecord {
  id: string;
  studentId: string;
  halaqahId: string | null;
  teacherId: string;
  academicYearId: string;
  recordDate: string;
  murajaahType: MurajaahType;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  ayahCount: number;
  juzNumber: number;
  method?: string;
  scores: Record<string, number>;
  averageScore: number;
  status: MurajaahStatus;
  notes?: string;
  createdAt: string;
}

export type TasmiType = 'PER_SURAH' | 'PER_JUZ' | 'BEBERAPA_JUZ' | 'TARGET_TERTENTU';
export type TasmiStatus =
  | 'LULUS'
  | 'LULUS_DENGAN_CATATAN'
  | 'MENGULANG'
  | 'BELUM_MEMENUHI_TARGET';

export interface TasmiSession {
  id: string;
  studentId: string;
  examinerId: string;
  academicYearId: string;
  sessionDate: string;
  tasmiType: TasmiType;
  materialLabel: string;
  surahNumber?: number | null;
  startAyah?: number | null;
  endAyah?: number | null;
  juzNumber?: number | null;
  durationMinutes: number;
  errorCount: number;
  scores: Record<string, number>;
  averageScore: number;
  resultStatus: TasmiStatus;
  examinerNotes?: string;
  createdAt: string;
}

export type ExamType =
  | 'HAFALAN_BARU'
  | 'MURAJAAH'
  | 'PER_JUZ'
  | 'SAMBUNG_AYAT'
  | 'TEBAK_SURAH'
  | 'KELANCARAN'
  | 'AKHIR_SEMESTER';

export interface ExamPeriod {
  id: string;
  academicYearId: string;
  name: string;
  periodLabel: string;
  examType: ExamType;
  gradeLevel?: string;
  halaqahId?: string | null;
  material: string;
  targetDescription?: string;
  examDate: string;
  examinerId?: string | null;
  createdAt: string;
}

export interface ExamRecord {
  id: string;
  examPeriodId: string;
  studentId: string;
  examinerId: string;
  materialTested: string;
  readingResult?: string;
  errorsFound?: string;
  notes?: string;
  scores: Record<string, number>;
  finalScore: number;
  passStatus: 'LULUS' | 'LULUS_BERSYARAT' | 'MENGULANG';
  gradedAt: string;
}

export type TargetMethod = 'RENTANG_SURAH' | 'JUZ' | 'AYAT' | 'HALAMAN';
export type TargetPeriodType =
  | 'HARIAN'
  | 'MINGGUAN'
  | 'BULANAN'
  | 'SEMESTER'
  | 'TAHUNAN'
  | 'JUZ';

export interface MemorizationTarget {
  id: string;
  scope: 'SANTRI' | 'HALAQAH' | 'KELAS';
  studentId?: string | null;
  halaqahId?: string | null;
  className?: string | null;
  academicYearId: string;
  periodType: TargetPeriodType;
  title: string;
  targetMethod: TargetMethod;
  startSurah?: number | null;
  startAyah?: number | null;
  endSurah?: number | null;
  endAyah?: number | null;
  targetJuzNumber?: number | null;
  targetValue: number;
  dueDate?: string | null;
  createdAt: string;
}

export type AttendanceStatus = 'HADIR' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALPA';

export interface HalaqahAttendance {
  id: string;
  halaqahId: string;
  studentId: string;
  teacherId: string;
  attendanceDate: string;
  status: AttendanceStatus;
  notes?: string;
  correctionReason?: string;
  updatedAt: string;
}

export type ScheduleEventType =
  | 'HALAQAH'
  | 'ZIYADAH'
  | 'MURAJAAH'
  | 'TASMI'
  | 'UJIAN'
  | 'EVALUASI'
  | 'LIBUR';

export interface ScheduleEvent {
  id: string;
  academicYearId: string;
  title: string;
  eventType: ScheduleEventType;
  eventDate: string;
  startTime?: string;
  endTime?: string;
  halaqahId?: string | null;
  teacherId?: string | null;
  className?: string;
  description?: string;
  createdAt: string;
}

export interface ReportCard {
  id: string;
  studentId: string;
  academicYearId: string;
  semesterLabel: string;
  totalNewAyahs: number;
  completedJuzCount: number;
  ziyadahScore: number;
  murajaahScore: number;
  tasmiScore: number;
  examScore: number;
  strengths?: string;
  improvements?: string;
  nextTarget?: string;
  teacherRecommendation?: string;
  approvalStatus: 'DRAFT' | 'DISETUJUI' | 'DITERBITKAN';
  approvedBy?: string | null;
  publishedAt?: string | null;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId?: string | null;
  targetRole?: RoleCode | null;
  studentId?: string | null;
  notifType: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string | null;
  userName?: string;
  userRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt: string;
}

export interface SystemSettings {
  schoolName: string;
  academicYearLabel: string;
  principalName: string;
  coordinatorName: string;
  passingScoreZiyadah: number;
  passingScoreTasmi: number;
  passingScoreExam: number;
  whatsappEnabled: boolean;
  scoreScaleLabels: Array<{ score: number; label: string }>;
}

export interface IntegrationStatus {
  databaseUrlConfigured: boolean;
  directUrlConfigured: boolean;
  sessionSecretConfigured: boolean;
  whatsappUrlConfigured: boolean;
  whatsappTokenConfigured: boolean;
  whatsappConfigured: boolean;
  whatsappUrlValid: boolean;
}

export interface AppBootstrapPayload {
  needsAdminSetup: boolean;
  dbEngine: 'neon-postgresql' | 'local-persistent';
  neonConfigured: boolean;
  integrationStatus?: IntegrationStatus;
  user: AuthUser | null;
  academicYears: AcademicYear[];
  teachers: Teacher[];
  halaqahs: Halaqah[];
  students: Student[];
  assessmentCategories: AssessmentCategory[];
  memorizationRecords: MemorizationRecord[];
  murajaahRecords: MurajaahRecord[];
  tasmiSessions: TasmiSession[];
  examPeriods: ExamPeriod[];
  examRecords: ExamRecord[];
  targets: MemorizationTarget[];
  attendances: HalaqahAttendance[];
  schedules: ScheduleEvent[];
  reportCards: ReportCard[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  users?: AuthUser[];
}
