import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AcademicYear,
  AssessmentCategory,
  AuditLog,
  AuthUser,
  ExamPeriod,
  ExamRecord,
  Halaqah,
  HalaqahAttendance,
  MemorizationRecord,
  MemorizationTarget,
  MurajaahRecord,
  NotificationItem,
  ReportCard,
  ScheduleEvent,
  Student,
  SystemSettings,
  TasmiSession,
  Teacher,
} from '../src/types/index.ts';
import {
  ensureNeonTables,
  isNeonConfigured,
  loadNeonSnapshot,
  saveNeonSnapshot,
} from './neon.ts';

export interface StoredUser extends AuthUser {
  passwordHash: string;
}

export interface PersistedDatabase {
  users: StoredUser[];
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
  sampleDataLoaded: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'simtahfidz-state.json');

export function newId(): string {
  return crypto.randomUUID();
}

function createReferenceSeed(): PersistedDatabase {
  const ayId = 'ay-2027-2028-g1';
  return {
    users: [],
    academicYears: [
      {
        id: ayId,
        name: '2027/2028',
        semesterName: 'Semester Ganjil',
        termNumber: 1,
        startDate: '2027-07-12',
        endDate: '2027-12-18',
        isActive: true,
        isArchived: false,
      },
      {
        id: 'ay-2027-2028-g2',
        name: '2027/2028',
        semesterName: 'Semester Genap',
        termNumber: 2,
        startDate: '2028-01-03',
        endDate: '2028-06-24',
        isActive: false,
        isArchived: false,
      },
    ],
    teachers: [],
    halaqahs: [],
    students: [],
    assessmentCategories: [
      { id: 'cat-z-1', scope: 'ZIYADAH', code: 'kelancaran', name: 'Kelancaran Hafalan', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-z-2', scope: 'ZIYADAH', code: 'makhraj', name: 'Ketepatan Makharijul Huruf', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-z-3', scope: 'ZIYADAH', code: 'tajwid', name: 'Penerapan Tajwid', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-z-4', scope: 'ZIYADAH', code: 'fashahah', name: 'Fashahah', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-z-5', scope: 'ZIYADAH', code: 'urutan', name: 'Ketepatan Urutan Ayat', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-z-6', scope: 'ZIYADAH', code: 'kemandirian', name: 'Kemandirian Hafalan', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-m-1', scope: 'MURAJAAH', code: 'kelancaran', name: 'Kelancaran', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-m-2', scope: 'MURAJAAH', code: 'ketepatan_ayat', name: 'Ketepatan Ayat', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-m-3', scope: 'MURAJAAH', code: 'tajwid', name: 'Tajwid', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-m-4', scope: 'MURAJAAH', code: 'makhraj', name: 'Makhraj', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-m-5', scope: 'MURAJAAH', code: 'kesinambungan', name: 'Kesinambungan Hafalan', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-1', scope: 'TASMI', code: 'kelancaran', name: 'Kelancaran', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-2', scope: 'TASMI', code: 'ketepatan_ayat', name: 'Ketepatan Ayat', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-3', scope: 'TASMI', code: 'tajwid', name: 'Tajwid', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-4', scope: 'TASMI', code: 'makhraj', name: 'Makhraj', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-5', scope: 'TASMI', code: 'fashahah', name: 'Fashahah', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-t-6', scope: 'TASMI', code: 'kemandirian', name: 'Kemandirian', maxScore: 4, weight: 1, isActive: true },
      { id: 'cat-u-1', scope: 'UJIAN', code: 'kelancaran', name: 'Kelancaran Bacaan', maxScore: 100, weight: 1, isActive: true },
      { id: 'cat-u-2', scope: 'UJIAN', code: 'tajwid', name: 'Tajwid & Makhraj', maxScore: 100, weight: 1, isActive: true },
      { id: 'cat-u-3', scope: 'UJIAN', code: 'ketepatan', name: 'Ketepatan Sambung Ayat', maxScore: 100, weight: 1, isActive: true },
    ],
    memorizationRecords: [],
    murajaahRecords: [],
    tasmiSessions: [],
    examPeriods: [],
    examRecords: [],
    targets: [],
    attendances: [],
    schedules: [],
    reportCards: [],
    notifications: [],
    auditLogs: [],
    settings: {
      schoolName: 'SD Islam Al Ikhlas',
      academicYearLabel: '2027/2028',
      principalName: '',
      coordinatorName: '',
      passingScoreZiyadah: 3.0,
      passingScoreTasmi: 3.0,
      passingScoreExam: 75,
      whatsappEnabled: false,
      scoreScaleLabels: [
        { score: 1, label: 'Belum Lancar' },
        { score: 2, label: 'Mulai Lancar' },
        { score: 3, label: 'Lancar dengan sedikit kesalahan' },
        { score: 4, label: 'Sangat Lancar' },
      ],
    },
    sampleDataLoaded: false,
  };
}

let dbInstance: PersistedDatabase | null = null;
let neonReady = false;
let initPromise: Promise<PersistedDatabase> | null = null;

export async function getDb(): Promise<PersistedDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (isNeonConfigured()) {
      neonReady = await ensureNeonTables();
      if (neonReady) {
        const remote = await loadNeonSnapshot<PersistedDatabase>('primary');
        if (remote && Array.isArray(remote.users)) {
          dbInstance = remote;
          return dbInstance;
        }
      }
    }

    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedDatabase;
        if (parsed && Array.isArray(parsed.users)) {
          dbInstance = parsed;
          return dbInstance;
        }
      }
    } catch {
      // fall through to clean reference seed
    }

    dbInstance = createReferenceSeed();
    await persistDb();
    return dbInstance;
  })();

  return initPromise;
}

export function getDbEngine(): 'neon-postgresql' | 'local-persistent' {
  return neonReady ? 'neon-postgresql' : 'local-persistent';
}

export async function persistDb(): Promise<void> {
  if (!dbInstance) return;
  if (neonReady) {
    await saveNeonSnapshot('primary', dbInstance);
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(dbInstance), 'utf-8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('[SIMTAHFIDZ] Failed to write local state file:', (err as Error).message);
  }
}

export function sanitizeUser(u: StoredUser): AuthUser {
  const { passwordHash: _omit, ...safe } = u;
  return safe;
}

export function addAuditLog(
  db: PersistedDatabase,
  actor: AuthUser | null,
  action: string,
  entityType: string,
  entityId: string | undefined,
  details: string
): void {
  db.auditLogs.unshift({
    id: newId(),
    userId: actor?.id ?? null,
    userName: actor?.fullName ?? 'Sistem',
    userRole: actor?.role ?? 'SYSTEM',
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs.length = 500;
  }
}

export function pushNotification(
  db: PersistedDatabase,
  item: Omit<NotificationItem, 'id' | 'isRead' | 'createdAt'>
): void {
  db.notifications.unshift({
    ...item,
    id: newId(),
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 250) {
    db.notifications.length = 250;
  }
}
