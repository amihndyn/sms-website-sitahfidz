import express from 'express';
import { z } from 'zod';
import {
  QURAN_JUZ_MAPPINGS,
  QURAN_SURAHS,
  getSurahMeta,
  resolveJuzForAyah,
} from '../src/data/quranMetadata.ts';
import type {
  AppBootstrapPayload,
  RoleCode,
  Student,
  Teacher,
  Halaqah,
} from '../src/types/index.ts';
import {
  buildMemorizedMap,
  countUncoveredAyahs,
  computeJuzProgress,
  evaluateTargetProgress,
} from '../src/utils/hafalanCalc.ts';
import {
  createRateLimiter,
  createSession,
  extractBearerToken,
  getSession,
  hashPassword,
  revokeSession,
  verifyPassword,
} from './auth.ts';
import { isNeonConfigured } from './neon.ts';
import { getSafeIntegrationStatus } from './env.ts';
import { sendOptionalWhatsAppNotification } from './whatsapp.ts';
import {
  addAuditLog,
  getDb,
  getDbEngine,
  newId,
  persistDb,
  pushNotification,
  sanitizeUser,
  type PersistedDatabase,
  type StoredUser,
} from './store.ts';

const authLimiter = createRateLimiter(25, 60_000);
const quranVerseCache = new Map<
  number,
  { source: string; verses: Array<{ ayahNumber: number; textUthmani: string; juzNumber: number; pageNumber: number }> }
>();

function requireRole(allowed: RoleCode[]) {
  return async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      const sess = getSession(token);
      if (!sess) {
        res.status(401).json({ error: 'Sesi telah berakhir atau belum login.' });
        return;
      }
      const db = await getDb();
      const user = db.users.find((u) => u.id === sess.userId && u.isActive);
      if (!user) {
        res.status(401).json({ error: 'Akun tidak ditemukan atau dinonaktifkan.' });
        return;
      }
      if (!allowed.includes(user.role)) {
        res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk tindakan ini.' });
        return;
      }
      (req as express.Request & { authUser: StoredUser }).authUser = user;
      next();
    } catch {
      res.status(500).json({ error: 'Terjadi kesalahan autentikasi pada server.' });
    }
  };
}

function getAuthUser(req: express.Request): StoredUser {
  return (req as express.Request & { authUser: StoredUser }).authUser;
}

function getAccessibleStudentIds(db: PersistedDatabase, user: StoredUser): Set<string> | null {
  if (user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH') return null; // unrestricted
  if (user.role === 'USTADZ') {
    const ownedHalaqahIds = new Set(
      db.halaqahs.filter((h) => h.teacherId === user.teacherId).map((h) => h.id)
    );
    return new Set(
      db.students
        .filter((s) => s.currentHalaqahId && ownedHalaqahIds.has(s.currentHalaqahId))
        .map((s) => s.id)
    );
  }
  return new Set(user.linkedStudentIds ?? []);
}

function buildScopedPayload(db: PersistedDatabase, user: StoredUser): AppBootstrapPayload {
  const safeUser = sanitizeUser(user);
  const accessIds = getAccessibleStudentIds(db, user);

  const students = accessIds
    ? db.students.filter((s) => accessIds.has(s.id))
    : db.students;
  const studentIdSet = new Set(students.map((s) => s.id));

  const halaqahs =
    user.role === 'USTADZ'
      ? db.halaqahs.filter((h) => h.teacherId === user.teacherId)
      : user.role === 'ORANG_TUA'
        ? db.halaqahs.filter((h) => students.some((s) => s.currentHalaqahId === h.id))
        : db.halaqahs;
  const halaqahIdSet = new Set(halaqahs.map((h) => h.id));

  const teachers =
    user.role === 'ORANG_TUA'
      ? db.teachers.filter((t) => halaqahs.some((h) => h.teacherId === t.id))
      : db.teachers;

  const memorizationRecords = db.memorizationRecords.filter((r) => studentIdSet.has(r.studentId));
  const murajaahRecords = db.murajaahRecords.filter((r) => studentIdSet.has(r.studentId));
  const tasmiSessions = db.tasmiSessions.filter((r) => studentIdSet.has(r.studentId));
  const examRecords = db.examRecords.filter((r) => studentIdSet.has(r.studentId));
  const examPeriods =
    user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH'
      ? db.examPeriods
      : db.examPeriods.filter((p) => !p.halaqahId || halaqahIdSet.has(p.halaqahId));

  const targets = db.targets.filter((t) => {
    if (user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH') return true;
    if (t.scope === 'SANTRI') return Boolean(t.studentId && studentIdSet.has(t.studentId));
    if (t.scope === 'HALAQAH') return Boolean(t.halaqahId && halaqahIdSet.has(t.halaqahId));
    return true;
  });

  const attendances = db.attendances.filter((a) => studentIdSet.has(a.studentId));
  const schedules =
    user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH'
      ? db.schedules
      : db.schedules.filter((sc) => !sc.halaqahId || halaqahIdSet.has(sc.halaqahId));

  const reportCards = db.reportCards.filter((rc) => {
    if (!studentIdSet.has(rc.studentId)) return false;
    if (user.role === 'ORANG_TUA') return rc.approvalStatus === 'DITERBITKAN';
    return true;
  });

  const notifications = db.notifications.filter((n) => {
    if (n.userId && n.userId === user.id) return true;
    if (n.targetRole && n.targetRole === user.role) return true;
    if (n.studentId && studentIdSet.has(n.studentId)) return true;
    return user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH';
  });

  return {
    needsAdminSetup: db.users.length === 0,
    dbEngine: getDbEngine(),
    neonConfigured: isNeonConfigured(),
    integrationStatus: user.role === 'ADMIN' ? getSafeIntegrationStatus() : undefined,
    user: safeUser,
    academicYears: db.academicYears,
    teachers,
    halaqahs,
    students,
    assessmentCategories: db.assessmentCategories,
    memorizationRecords,
    murajaahRecords,
    tasmiSessions,
    examPeriods,
    examRecords,
    targets,
    attendances,
    schedules,
    reportCards,
    notifications,
    auditLogs:
      user.role === 'ADMIN' || user.role === 'KEPALA_SEKOLAH'
        ? db.auditLogs.slice(0, 150)
        : [],
    settings: db.settings,
    users: user.role === 'ADMIN' ? db.users.map(sanitizeUser) : undefined,
  };
}

function getActiveAcademicYearId(db: PersistedDatabase): string {
  return db.academicYears.find((a) => a.isActive)?.id ?? db.academicYears[0]?.id ?? 'ay-2027-2028-g1';
}

function computeAvgScore(scores: Record<string, number>): number {
  const vals = Object.values(scores).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (vals.length === 0) return 0;
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // Public bootstrap status (never leaks data)
  router.get('/auth/status', async (_req, res) => {
    const db = await getDb();
    res.json({
      needsAdminSetup: db.users.length === 0,
      schoolName: db.settings.schoolName,
      academicYearLabel: db.settings.academicYearLabel,
      dbEngine: getDbEngine(),
      neonConfigured: isNeonConfigured(),
    });
  });

  // One-time first-run Admin claim/setup (locks itself permanently once first user exists)
  router.post('/auth/setup-admin', async (req, res) => {
    const ip = req.ip || 'local';
    if (!authLimiter(ip)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Silakan tunggu sebentar.' });
      return;
    }
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      password: z.string().min(6).max(128),
      phone: z.string().trim().max(40).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Mohon lengkapi nama, email valid, dan kata sandi minimal 6 karakter.' });
      return;
    }
    const db = await getDb();
    if (db.users.length > 0) {
      res.status(409).json({ error: 'Akun Administrator utama sudah terdaftar. Silakan masuk.' });
      return;
    }
    const adminUser: StoredUser = {
      id: newId(),
      role: 'ADMIN',
      fullName: parsed.data.fullName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone ?? '',
      passwordHash: hashPassword(parsed.data.password),
      isActive: true,
      lastLoginAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    addAuditLog(db, sanitizeUser(adminUser), 'ADMIN_SETUP', 'USER', adminUser.id, 'Aktivasi akun Administrator utama SIMTAHFIDZ.');
    await persistDb();
    const token = createSession(adminUser.id, adminUser.role);
    res.status(201).json({ token, payload: buildScopedPayload(db, adminUser) });
  });

  // Login
  router.post('/auth/login', async (req, res) => {
    const ip = req.ip || 'local';
    if (!authLimiter(ip)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan masuk. Tunggu 1 menit.' });
      return;
    }
    const schema = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Format email atau kata sandi tidak valid.' });
      return;
    }
    const db = await getDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
    );
    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }
    user.lastLoginAt = new Date().toISOString();
    addAuditLog(db, sanitizeUser(user), 'LOGIN', 'AUTH', user.id, `Pengguna ${user.email} masuk ke sistem.`);
    await persistDb();
    const token = createSession(user.id, user.role);
    res.json({ token, payload: buildScopedPayload(db, user) });
  });

  router.post('/auth/logout', async (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    revokeSession(token);
    res.json({ ok: true });
  });

  // Full role-scoped bootstrap state
  router.get('/bootstrap', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA']), async (req, res) => {
    const db = await getDb();
    const user = getAuthUser(req);
    res.json(buildScopedPayload(db, user));
  });

  // Verified Quran Surahs & Juz reference
  router.get('/quran/reference', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA']), (_req, res) => {
    res.json({ surahs: QURAN_SURAHS, juzMappings: QURAN_JUZ_MAPPINGS });
  });

  // Proxy & cache verified Uthmani Quran Arabic verses from trusted public source (NO AI generation)
  router.get('/quran/surahs/:number/verses', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA']), async (req, res) => {
    const surahNum = Number(req.params.number);
    if (!Number.isInteger(surahNum) || surahNum < 1 || surahNum > 114) {
      res.status(400).json({ error: 'Nomor surah harus berupa bilangan bulat 1 hingga 114.' });
      return;
    }
    const cached = quranVerseCache.get(surahNum);
    if (cached) {
      res.json({ surah: getSurahMeta(surahNum), ...cached });
      return;
    }
    try {
      // Strictly allowlisted HTTPS endpoint
      const url = `https://api.alquran.cloud/v1/surah/${surahNum}/quran-uthmani`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as {
        data?: {
          ayahs?: Array<{
            numberInSurah: number;
            text: string;
            juz: number;
            page: number;
          }>;
        };
      };
      const ayahs = json?.data?.ayahs ?? [];
      if (ayahs.length === 0) {
        throw new Error('Data ayat kosong');
      }
      const normalized = {
        source: 'Al-Qur\'an Cloud (Rasm Utsmani)',
        verses: ayahs.map((a) => ({
          ayahNumber: a.numberInSurah,
          textUthmani: a.text,
          juzNumber: a.juz,
          pageNumber: a.page,
        })),
      };
      quranVerseCache.set(surahNum, normalized);
      res.json({ surah: getSurahMeta(surahNum), ...normalized });
    } catch {
      res.status(503).json({
        error:
          'Teks Arab Rasm Utsmani belum dapat dimuat dari sumber terverifikasi (api.alquran.cloud). Metadata surah dan pencatatan ayat tetap berjalan akurat.',
        surah: getSurahMeta(surahNum),
        verses: [],
      });
    }
  });

  // =========================================================================
  // ADMIN: Optional labeled Sample Operational Dataset Loader (so school can test immediately)
  // =========================================================================
  router.post('/admin/load-sample-data', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    if (db.sampleDataLoaded || db.students.length > 0) {
      res.status(409).json({ error: 'Data operasional sudah ada. Fitur contoh hanya tersedia saat database masih kosong.' });
      return;
    }
    const ayId = getActiveAcademicYearId(db);
    const t1: Teacher = {
      id: newId(),
      teacherCode: 'UST-001',
      fullName: 'Ustadz Ahmad Fauzan',
      gender: 'L',
      whatsappNumber: '081234567801',
      email: 'fauzan@alikhlas.sch.id',
      position: 'Koordinator Tahfidz',
      specialization: 'Juz 29–30 & Tajwid',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    const t2: Teacher = {
      id: newId(),
      teacherCode: 'UST-002',
      fullName: 'Ustadzah Maryam Shalihah',
      gender: 'P',
      whatsappNumber: '081234567802',
      email: 'maryam@alikhlas.sch.id',
      position: 'Pengajar Tahfidz',
      specialization: 'Tahsin & Juz 30',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.teachers.push(t1, t2);

    const h1: Halaqah = {
      id: newId(),
      code: 'HLQ-A1',
      name: 'Halaqah Abu Bakar Ash-Shiddiq',
      teacherId: t1.id,
      academicYearId: ayId,
      classLabel: 'Kelas 4–5',
      scheduleSummary: 'Senin, Rabu, Jumat · 07.15–08.30',
      targetDescription: 'Menuntaskan Juz 30 & awal Juz 29',
      status: 'AKTIF',
      createdAt: new Date().toISOString(),
    };
    const h2: Halaqah = {
      id: newId(),
      code: 'HLQ-B1',
      name: 'Halaqah Khadijah Al-Kubra',
      teacherId: t2.id,
      academicYearId: ayId,
      classLabel: 'Kelas 2–3',
      scheduleSummary: 'Selasa, Kamis, Sabtu · 07.15–08.30',
      targetDescription: 'An-Naba\' s.d. An-Nas',
      status: 'AKTIF',
      createdAt: new Date().toISOString(),
    };
    db.halaqahs.push(h1, h2);

    const sampleStudents: Student[] = [
      {
        id: newId(),
        nis: '27280101',
        fullName: 'Muhammad Al-Fatih',
        gender: 'L',
        className: 'Kelas 5A',
        academicYearId: ayId,
        parentName: 'Bapak Hendra Wijaya',
        parentWhatsapp: '081299001101',
        currentHalaqahId: h1.id,
        joinDate: '2027-07-12',
        targetDescription: 'Juz 30 Tuntas & Al-Mulk',
        isArchived: false,
        createdAt: new Date().toISOString(),
        halaqahHistory: [{ halaqahId: h1.id, halaqahName: h1.name, joinedAt: '2027-07-12' }],
      },
      {
        id: newId(),
        nis: '27280102',
        fullName: 'Aisyah Humaira Putri',
        gender: 'P',
        className: 'Kelas 4B',
        academicYearId: ayId,
        parentName: 'Ibu Rahmawati',
        parentWhatsapp: '081299001102',
        currentHalaqahId: h1.id,
        joinDate: '2027-07-12',
        targetDescription: 'Surah An-Naba\' s.d. Al-Infithar',
        isArchived: false,
        createdAt: new Date().toISOString(),
        halaqahHistory: [{ halaqahId: h1.id, halaqahName: h1.name, joinedAt: '2027-07-12' }],
      },
      {
        id: newId(),
        nis: '27280103',
        fullName: 'Zayd Abdurrahman',
        gender: 'L',
        className: 'Kelas 3A',
        academicYearId: ayId,
        parentName: 'Bapak Ridwan Hakim',
        parentWhatsapp: '081299001103',
        currentHalaqahId: h2.id,
        joinDate: '2027-07-12',
        targetDescription: 'Ad-Duha s.d. An-Nas',
        isArchived: false,
        createdAt: new Date().toISOString(),
        halaqahHistory: [{ halaqahId: h2.id, halaqahName: h2.name, joinedAt: '2027-07-12' }],
      },
      {
        id: newId(),
        nis: '27280104',
        fullName: 'Hafshah Nur Azizah',
        gender: 'P',
        className: 'Kelas 2A',
        academicYearId: ayId,
        parentName: 'Ibu Siti Aminah',
        parentWhatsapp: '081299001104',
        currentHalaqahId: h2.id,
        joinDate: '2027-07-12',
        targetDescription: 'Al-Kafirun s.d. An-Nas & Al-Fatihah',
        isArchived: false,
        createdAt: new Date().toISOString(),
        halaqahHistory: [{ halaqahId: h2.id, halaqahName: h2.name, joinedAt: '2027-07-12' }],
      },
    ];
    db.students.push(...sampleStudents);

    const today = new Date().toISOString().slice(0, 10);
    const seedMem = [
      { s: sampleStudents[0], t: t1.id, h: h1.id, surah: 78, a1: 1, a2: 40, date: '2026-10-12', score: 3.8, status: 'LULUS' as const },
      { s: sampleStudents[0], t: t1.id, h: h1.id, surah: 79, a1: 1, a2: 46, date: '2026-11-05', score: 3.6, status: 'LULUS' as const },
      { s: sampleStudents[0], t: t1.id, h: h1.id, surah: 67, a1: 1, a2: 15, date: today, score: 3.5, status: 'LULUS' as const },
      { s: sampleStudents[1], t: t1.id, h: h1.id, surah: 78, a1: 1, a2: 20, date: '2026-11-02', score: 3.3, status: 'LULUS' as const },
      { s: sampleStudents[1], t: t1.id, h: h1.id, surah: 78, a1: 21, a2: 40, date: today, score: 3.2, status: 'LULUS' as const },
      { s: sampleStudents[2], t: t2.id, h: h2.id, surah: 112, a1: 1, a2: 4, date: '2026-10-20', score: 4.0, status: 'LULUS' as const },
      { s: sampleStudents[2], t: t2.id, h: h2.id, surah: 113, a1: 1, a2: 5, date: '2026-11-10', score: 3.8, status: 'LULUS' as const },
      { s: sampleStudents[2], t: t2.id, h: h2.id, surah: 114, a1: 1, a2: 6, date: '2026-11-28', score: 3.7, status: 'LULUS' as const },
      { s: sampleStudents[3], t: t2.id, h: h2.id, surah: 1, a1: 1, a2: 7, date: '2026-11-15', score: 3.5, status: 'LULUS' as const },
      { s: sampleStudents[3], t: t2.id, h: h2.id, surah: 108, a1: 1, a2: 3, date: today, score: 2.8, status: 'PERLU_PERBAIKAN' as const },
    ];
    for (const item of seedMem) {
      const count = item.a2 - item.a1 + 1;
      db.memorizationRecords.push({
        id: newId(),
        studentId: item.s.id,
        halaqahId: item.h,
        teacherId: item.t,
        academicYearId: ayId,
        recordDate: item.date,
        setoranType: 'HAFALAN_BARU',
        surahNumber: item.surah,
        startAyah: item.a1,
        endAyah: item.a2,
        ayahCount: count,
        uniqueNewAyahs: item.status === 'LULUS' ? count : 0,
        juzNumber: resolveJuzForAyah(item.surah, item.a1),
        scores: { kelancaran: item.score, makhraj: item.score, tajwid: item.score, fashahah: item.score, urutan: item.score, kemandirian: item.score },
        averageScore: item.score,
        status: item.status,
        recommendation: 'Pertahankan murajaah harian sebelum subuh.',
        createdAt: new Date().toISOString(),
      });
    }

    db.murajaahRecords.push(
      {
        id: newId(),
        studentId: sampleStudents[0].id,
        halaqahId: h1.id,
        teacherId: t1.id,
        academicYearId: ayId,
        recordDate: today,
        murajaahType: 'HARIAN',
        surahNumber: 78,
        startAyah: 1,
        endAyah: 40,
        ayahCount: 40,
        juzNumber: 30,
        method: 'Talaqqi Berpasangan',
        scores: { kelancaran: 4, ketepatan_ayat: 4, tajwid: 3.5, makhraj: 3.5, kesinambungan: 4 },
        averageScore: 3.8,
        status: 'SANGAT_LANCAR',
        notes: 'Bacaan stabil dan tertib.',
        createdAt: new Date().toISOString(),
      },
      {
        id: newId(),
        studentId: sampleStudents[2].id,
        halaqahId: h2.id,
        teacherId: t2.id,
        academicYearId: ayId,
        recordDate: today,
        murajaahType: 'MINGGUAN',
        surahNumber: 112,
        startAyah: 1,
        endAyah: 4,
        ayahCount: 4,
        juzNumber: 30,
        method: 'Simakan Mandiri',
        scores: { kelancaran: 4, ketepatan_ayat: 4, tajwid: 4, makhraj: 3.5, kesinambungan: 4 },
        averageScore: 3.9,
        status: 'SANGAT_LANCAR',
        notes: 'Siap lanjut ke surah Al-Kafirun.',
        createdAt: new Date().toISOString(),
      }
    );

    db.targets.push(
      {
        id: newId(),
        scope: 'SANTRI',
        studentId: sampleStudents[0].id,
        academicYearId: ayId,
        periodType: 'SEMESTER',
        title: 'Target Juz 30 (An-Naba\' s.d. An-Nas)',
        targetMethod: 'JUZ',
        targetJuzNumber: 30,
        targetValue: 564,
        dueDate: '2027-12-15',
        createdAt: new Date().toISOString(),
      },
      {
        id: newId(),
        scope: 'SANTRI',
        studentId: sampleStudents[1].id,
        academicYearId: ayId,
        periodType: 'SEMESTER',
        title: 'Tuntas Surah An-Naba\'',
        targetMethod: 'RENTANG_SURAH',
        startSurah: 78,
        startAyah: 1,
        endSurah: 78,
        endAyah: 40,
        targetValue: 40,
        dueDate: '2027-12-15',
        createdAt: new Date().toISOString(),
      },
      {
        id: newId(),
        scope: 'SANTRI',
        studentId: sampleStudents[2].id,
        academicYearId: ayId,
        periodType: 'SEMESTER',
        title: 'Tuntas Al-Ikhlas s.d. An-Nas',
        targetMethod: 'RENTANG_SURAH',
        startSurah: 112,
        startAyah: 1,
        endSurah: 114,
        endAyah: 6,
        targetValue: 15,
        dueDate: '2027-12-15',
        createdAt: new Date().toISOString(),
      }
    );

    db.schedules.push(
      {
        id: newId(),
        academicYearId: ayId,
        title: 'Setoran Ziyadah Halaqah Abu Bakar',
        eventType: 'ZIYADAH',
        eventDate: today,
        startTime: '07:15',
        endTime: '08:30',
        halaqahId: h1.id,
        teacherId: t1.id,
        className: 'Kelas 4–5',
        description: 'Setoran hafalan baru pagi hari.',
        createdAt: new Date().toISOString(),
      },
      {
        id: newId(),
        academicYearId: ayId,
        title: 'Evaluasi & Tasmi\' Akhir Pekan',
        eventType: 'TASMI',
        eventDate: today,
        startTime: '09:00',
        endTime: '10:30',
        halaqahId: h2.id,
        teacherId: t2.id,
        description: 'Simakan surah-surah pendek pilihan.',
        createdAt: new Date().toISOString(),
      }
    );

    db.sampleDataLoaded = true;
    addAuditLog(db, sanitizeUser(actor), 'LOAD_SAMPLE_DATA', 'SYSTEM', undefined, 'Memuat data contoh operasional untuk simulasi fitur.');
    await persistDb();
    res.json(buildScopedPayload(db, actor));
  });

  // =========================================================================
  // ADMIN: Users Management
  // =========================================================================
  router.post('/users', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(150),
      email: z.string().trim().email(),
      password: z.string().min(6).max(128),
      role: z.enum(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA']),
      phone: z.string().trim().max(40).optional(),
      teacherId: z.string().optional().nullable(),
      linkedStudentIds: z.array(z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data akun pengguna tidak lengkap atau format salah.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    if (db.users.some((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase())) {
      res.status(409).json({ error: 'Email sudah terdaftar.' });
      return;
    }
    const newUser: StoredUser = {
      id: newId(),
      role: parsed.data.role,
      fullName: parsed.data.fullName,
      email: parsed.data.email.toLowerCase(),
      passwordHash: hashPassword(parsed.data.password),
      phone: parsed.data.phone ?? '',
      teacherId: parsed.data.teacherId ?? null,
      linkedStudentIds: parsed.data.linkedStudentIds ?? [],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_USER', 'USER', newUser.id, `Membuat akun ${newUser.role} untuk ${newUser.email}`);
    await persistDb();
    res.status(201).json(sanitizeUser(newUser));
  });

  router.patch('/users/:id/toggle', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    if (target.id === actor.id) {
      res.status(400).json({ error: 'Tidak dapat menonaktifkan akun sendiri.' });
      return;
    }
    target.isActive = !target.isActive;
    addAuditLog(db, sanitizeUser(actor), 'TOGGLE_USER', 'USER', target.id, `Mengubah status aktif ${target.email} menjadi ${target.isActive}`);
    await persistDb();
    res.json(sanitizeUser(target));
  });

  // =========================================================================
  // TEACHERS (Pengajar)
  // =========================================================================
  router.post('/teachers', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      teacherCode: z.string().trim().min(2).max(40),
      fullName: z.string().trim().min(2).max(150),
      gender: z.enum(['L', 'P']),
      whatsappNumber: z.string().trim().min(6).max(40),
      email: z.string().trim().email().optional().or(z.literal('')),
      position: z.string().trim().min(2).max(100),
      specialization: z.string().trim().max(200).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Mohon lengkapi data pengajar dengan benar.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const teacher: Teacher = {
      id: newId(),
      ...parsed.data,
      email: parsed.data.email || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.teachers.push(teacher);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_TEACHER', 'TEACHER', teacher.id, `Menambahkan pengajar ${teacher.fullName}`);
    await persistDb();
    res.status(201).json(teacher);
  });

  router.put('/teachers/:id', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    const idx = db.teachers.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pengajar tidak ditemukan.' });
      return;
    }
    const allowed = z.object({
      teacherCode: z.string().trim().min(2).max(40).optional(),
      fullName: z.string().trim().min(2).max(150).optional(),
      gender: z.enum(['L', 'P']).optional(),
      whatsappNumber: z.string().trim().min(6).max(40).optional(),
      email: z.string().trim().max(180).optional(),
      position: z.string().trim().max(100).optional(),
      specialization: z.string().trim().max(200).optional(),
      isActive: z.boolean().optional(),
    }).safeParse(req.body);
    if (!allowed.success) {
      res.status(400).json({ error: 'Data pembaruan pengajar tidak valid.' });
      return;
    }
    db.teachers[idx] = { ...db.teachers[idx], ...allowed.data };
    addAuditLog(db, sanitizeUser(actor), 'UPDATE_TEACHER', 'TEACHER', req.params.id, `Memperbarui pengajar ${db.teachers[idx].fullName}`);
    await persistDb();
    res.json(db.teachers[idx]);
  });

  // =========================================================================
  // HALAQAH
  // =========================================================================
  router.post('/halaqahs', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      code: z.string().trim().min(2).max(40),
      name: z.string().trim().min(2).max(120),
      teacherId: z.string().min(1),
      classLabel: z.string().trim().max(80),
      scheduleSummary: z.string().trim().max(200),
      targetDescription: z.string().trim().max(240),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Mohon lengkapi data halaqah.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const h: Halaqah = {
      id: newId(),
      ...parsed.data,
      academicYearId: getActiveAcademicYearId(db),
      status: 'AKTIF',
      createdAt: new Date().toISOString(),
    };
    db.halaqahs.push(h);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_HALAQAH', 'HALAQAH', h.id, `Menambahkan halaqah ${h.name}`);
    await persistDb();
    res.status(201).json(h);
  });

  router.put('/halaqahs/:id', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    const h = db.halaqahs.find((x) => x.id === req.params.id);
    if (!h) {
      res.status(404).json({ error: 'Halaqah tidak ditemukan.' });
      return;
    }
    const parsed = z.object({
      code: z.string().trim().min(2).max(40).optional(),
      name: z.string().trim().min(2).max(120).optional(),
      teacherId: z.string().optional(),
      classLabel: z.string().trim().max(80).optional(),
      scheduleSummary: z.string().trim().max(200).optional(),
      targetDescription: z.string().trim().max(240).optional(),
      status: z.enum(['AKTIF', 'ARSIP']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data halaqah tidak valid.' });
      return;
    }
    Object.assign(h, parsed.data);
    addAuditLog(db, sanitizeUser(actor), 'UPDATE_HALAQAH', 'HALAQAH', h.id, `Memperbarui halaqah ${h.name}`);
    await persistDb();
    res.json(h);
  });

  // =========================================================================
  // STUDENTS (Santri) — History preserved across halaqah/class transfers
  // =========================================================================
  router.post('/students', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      nis: z.string().trim().min(2).max(40),
      fullName: z.string().trim().min(2).max(150),
      gender: z.enum(['L', 'P']),
      birthPlace: z.string().trim().max(100).optional(),
      birthDate: z.string().trim().max(20).optional(),
      className: z.string().trim().min(1).max(60),
      parentName: z.string().trim().min(2).max(150),
      parentWhatsapp: z.string().trim().min(6).max(40),
      currentHalaqahId: z.string().nullable().optional(),
      joinDate: z.string().trim().optional(),
      targetDescription: z.string().trim().max(240).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data santri belum lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    if (db.students.some((s) => s.nis === parsed.data.nis)) {
      res.status(409).json({ error: 'NIS santri sudah terdaftar.' });
      return;
    }
    const halaqah = db.halaqahs.find((h) => h.id === parsed.data.currentHalaqahId);
    const joinDate = parsed.data.joinDate || new Date().toISOString().slice(0, 10);
    const student: Student = {
      id: newId(),
      nis: parsed.data.nis,
      fullName: parsed.data.fullName,
      gender: parsed.data.gender,
      birthPlace: parsed.data.birthPlace,
      birthDate: parsed.data.birthDate,
      className: parsed.data.className,
      academicYearId: getActiveAcademicYearId(db),
      parentName: parsed.data.parentName,
      parentWhatsapp: parsed.data.parentWhatsapp,
      currentHalaqahId: halaqah?.id ?? null,
      joinDate,
      targetDescription: parsed.data.targetDescription ?? '',
      isArchived: false,
      createdAt: new Date().toISOString(),
      halaqahHistory: halaqah
        ? [{ halaqahId: halaqah.id, halaqahName: halaqah.name, joinedAt: joinDate }]
        : [],
    };
    db.students.push(student);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_STUDENT', 'STUDENT', student.id, `Menambahkan santri ${student.fullName} (${student.nis})`);
    await persistDb();
    res.status(201).json(student);
  });

  router.put('/students/:id', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    const student = db.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    const parsed = z.object({
      nis: z.string().trim().min(2).max(40).optional(),
      fullName: z.string().trim().min(2).max(150).optional(),
      gender: z.enum(['L', 'P']).optional(),
      birthPlace: z.string().trim().max(100).optional(),
      birthDate: z.string().trim().max(20).optional(),
      className: z.string().trim().max(60).optional(),
      parentName: z.string().trim().max(150).optional(),
      parentWhatsapp: z.string().trim().max(40).optional(),
      currentHalaqahId: z.string().nullable().optional(),
      targetDescription: z.string().trim().max(240).optional(),
      isArchived: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data pembaruan santri tidak valid.' });
      return;
    }
    // Track halaqah transfer history without deleting memorization records
    if (
      parsed.data.currentHalaqahId !== undefined &&
      parsed.data.currentHalaqahId !== student.currentHalaqahId
    ) {
      const today = new Date().toISOString().slice(0, 10);
      student.halaqahHistory = student.halaqahHistory ?? [];
      for (const hItem of student.halaqahHistory) {
        if (!hItem.leftAt) hItem.leftAt = today;
      }
      if (parsed.data.currentHalaqahId) {
        const nextH = db.halaqahs.find((h) => h.id === parsed.data.currentHalaqahId);
        if (nextH) {
          student.halaqahHistory.push({
            halaqahId: nextH.id,
            halaqahName: nextH.name,
            joinedAt: today,
          });
        }
      }
    }
    Object.assign(student, parsed.data);
    addAuditLog(db, sanitizeUser(actor), 'UPDATE_STUDENT', 'STUDENT', student.id, `Memperbarui data santri ${student.fullName}`);
    await persistDb();
    res.json(student);
  });

  // Import students via CSV payload
  router.post('/students/import-csv', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      rows: z.array(
        z.object({
          nis: z.string().trim().min(1),
          fullName: z.string().trim().min(1),
          gender: z.enum(['L', 'P']).default('L'),
          className: z.string().trim().min(1),
          parentName: z.string().trim().min(1),
          parentWhatsapp: z.string().trim().default('-'),
          targetDescription: z.string().trim().optional(),
        })
      ).max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Format baris CSV tidak valid.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const ayId = getActiveAcademicYearId(db);
    let imported = 0;
    let skipped = 0;
    for (const row of parsed.data.rows) {
      if (db.students.some((s) => s.nis === row.nis)) {
        skipped += 1;
        continue;
      }
      db.students.push({
        id: newId(),
        nis: row.nis,
        fullName: row.fullName,
        gender: row.gender,
        className: row.className,
        academicYearId: ayId,
        parentName: row.parentName,
        parentWhatsapp: row.parentWhatsapp,
        currentHalaqahId: null,
        joinDate: new Date().toISOString().slice(0, 10),
        targetDescription: row.targetDescription ?? '',
        isArchived: false,
        createdAt: new Date().toISOString(),
        halaqahHistory: [],
      });
      imported += 1;
    }
    addAuditLog(db, sanitizeUser(actor), 'IMPORT_STUDENTS', 'STUDENT', undefined, `Import CSV: ${imported} berhasil, ${skipped} dilewati (duplikat NIS).`);
    await persistDb();
    res.json({ imported, skipped });
  });

  // =========================================================================
  // ZIYADAH / SETORAN HAFALAN (Prevents double-counting repeat ayahs!)
  // =========================================================================
  router.post('/memorization', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const schema = z.object({
      studentId: z.string().min(1),
      teacherId: z.string().optional(),
      recordDate: z.string().trim().min(8),
      setoranType: z.enum(['HAFALAN_BARU', 'PENGULANGAN', 'PERBAIKAN']),
      surahNumber: z.number().int().min(1).max(114),
      startAyah: z.number().int().min(1),
      endAyah: z.number().int().min(1),
      scores: z.record(z.string(), z.number().min(1).max(4)),
      status: z.enum(['LULUS', 'MENGULANG', 'PERLU_PERBAIKAN']),
      notesMistake: z.string().trim().max(500).optional(),
      notesTajwid: z.string().trim().max(500).optional(),
      notesMakhraj: z.string().trim().max(500).optional(),
      notesOrder: z.string().trim().max(500).optional(),
      recommendation: z.string().trim().max(500).optional(),
      nextTarget: z.string().trim().max(240).optional(),
      generalNotes: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Input setoran tidak lengkap atau di luar batas yang valid.' });
      return;
    }
    const surahMeta = getSurahMeta(parsed.data.surahNumber);
    if (!surahMeta || parsed.data.endAyah < parsed.data.startAyah || parsed.data.endAyah > surahMeta.ayahCount) {
      res.status(400).json({ error: `Rentang ayat harus valid untuk Surah ${surahMeta?.nameLatin ?? parsed.data.surahNumber} (1–${surahMeta?.ayahCount ?? '?'}).` });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const student = db.students.find((s) => s.id === parsed.data.studentId);
    if (!student) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    if (actor.role === 'USTADZ') {
      const access = getAccessibleStudentIds(db, actor);
      if (access && !access.has(student.id)) {
        res.status(403).json({ error: 'Santri tidak berada dalam halaqah binaan Anda.' });
        return;
      }
    }

    const teacherId = parsed.data.teacherId || actor.teacherId || db.teachers[0]?.id || 'system-teacher';
    const existingMap = buildMemorizedMap(db.memorizationRecords, student.id);
    const existingIntervals = existingMap.get(parsed.data.surahNumber) ?? [];
    const ayahCount = parsed.data.endAyah - parsed.data.startAyah + 1;

    // Crucial: Only count genuinely uncovered new ayahs when HAFALAN_BARU + LULUS
    const uniqueNewAyahs =
      parsed.data.setoranType === 'HAFALAN_BARU' && parsed.data.status === 'LULUS'
        ? countUncoveredAyahs(existingIntervals, parsed.data.startAyah, parsed.data.endAyah)
        : 0;

    const record = {
      id: newId(),
      studentId: student.id,
      halaqahId: student.currentHalaqahId,
      teacherId,
      academicYearId: getActiveAcademicYearId(db),
      recordDate: parsed.data.recordDate,
      setoranType: parsed.data.setoranType,
      surahNumber: parsed.data.surahNumber,
      startAyah: parsed.data.startAyah,
      endAyah: parsed.data.endAyah,
      ayahCount,
      uniqueNewAyahs,
      juzNumber: resolveJuzForAyah(parsed.data.surahNumber, parsed.data.startAyah),
      scores: parsed.data.scores,
      averageScore: computeAvgScore(parsed.data.scores),
      status: parsed.data.status,
      notesMistake: parsed.data.notesMistake,
      notesTajwid: parsed.data.notesTajwid,
      notesMakhraj: parsed.data.notesMakhraj,
      notesOrder: parsed.data.notesOrder,
      recommendation: parsed.data.recommendation,
      nextTarget: parsed.data.nextTarget,
      generalNotes: parsed.data.generalNotes,
      createdAt: new Date().toISOString(),
    };

    db.memorizationRecords.unshift(record);
    const setoranTitle = `Setoran ${student.fullName}`;
    const setoranMsg = `${surahMeta.nameLatin} ayat ${record.startAyah}–${record.endAyah} (${record.status.replace('_', ' ')}).`;
    pushNotification(db, {
      studentId: student.id,
      notifType: 'SETORAN',
      title: setoranTitle,
      message: setoranMsg,
    });
    void sendOptionalWhatsAppNotification({
      recipientPhone: student.parentWhatsapp,
      title: setoranTitle,
      message: setoranMsg,
      settingsEnabled: db.settings.whatsappEnabled,
    });

    // Check target achievements
    const studentTargets = db.targets.filter((t) => t.studentId === student.id);
    for (const tgt of studentTargets) {
      const ev = evaluateTargetProgress(tgt, db.memorizationRecords, student.id);
      if (ev.percentage >= 100) {
        const exists = db.notifications.some(
          (n) => n.notifType === 'TARGET_TERCAPAI' && n.studentId === student.id && n.message.includes(tgt.title)
        );
        if (!exists) {
          pushNotification(db, {
            studentId: student.id,
            notifType: 'TARGET_TERCAPAI',
            title: `Target Hafalan Tercapai`,
            message: `${student.fullName} telah menuntaskan target: ${tgt.title}.`,
          });
        }
      }
    }

    addAuditLog(
      db,
      sanitizeUser(actor),
      'CREATE_SETORAN',
      'MEMORIZATION',
      record.id,
      `${student.fullName}: ${surahMeta.nameLatin} ${record.startAyah}-${record.endAyah} (+${uniqueNewAyahs} ayat baru unik)`
    );
    await persistDb();
    res.status(201).json(record);
  });

  router.delete('/memorization/:id', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const actor = getAuthUser(req);
    const before = db.memorizationRecords.length;
    db.memorizationRecords = db.memorizationRecords.filter((r) => r.id !== req.params.id);
    if (db.memorizationRecords.length === before) {
      res.status(404).json({ error: 'Catatan setoran tidak ditemukan.' });
      return;
    }
    addAuditLog(db, sanitizeUser(actor), 'DELETE_SETORAN', 'MEMORIZATION', req.params.id, 'Menghapus catatan setoran hafalan.');
    await persistDb();
    res.json({ ok: true });
  });

  // =========================================================================
  // MURAJAAH
  // =========================================================================
  router.post('/murajaah', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const schema = z.object({
      studentId: z.string().min(1),
      teacherId: z.string().optional(),
      recordDate: z.string().trim().min(8),
      murajaahType: z.enum(['HARIAN', 'MINGGUAN', 'BULANAN', 'JUZ', 'SELURUH_HAFALAN', 'PERSIAPAN_UJIAN']),
      surahNumber: z.number().int().min(1).max(114),
      startAyah: z.number().int().min(1),
      endAyah: z.number().int().min(1),
      method: z.string().trim().max(100).optional(),
      scores: z.record(z.string(), z.number().min(1).max(4)),
      status: z.enum(['SANGAT_LANCAR', 'LANCAR', 'KURANG_LANCAR', 'PERLU_PENGULANGAN', 'BELUM_DISELESAIKAN']),
      notes: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data murajaah tidak valid.' });
      return;
    }
    const surahMeta = getSurahMeta(parsed.data.surahNumber);
    if (!surahMeta || parsed.data.endAyah < parsed.data.startAyah || parsed.data.endAyah > surahMeta.ayahCount) {
      res.status(400).json({ error: 'Rentang ayat murajaah tidak sesuai dengan jumlah ayat surah.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const student = db.students.find((s) => s.id === parsed.data.studentId);
    if (!student) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    if (actor.role === 'USTADZ') {
      const access = getAccessibleStudentIds(db, actor);
      if (access && !access.has(student.id)) {
        res.status(403).json({ error: 'Santri tidak berada dalam halaqah binaan Anda.' });
        return;
      }
    }
    const rec = {
      id: newId(),
      studentId: student.id,
      halaqahId: student.currentHalaqahId,
      teacherId: parsed.data.teacherId || actor.teacherId || db.teachers[0]?.id || 'system-teacher',
      academicYearId: getActiveAcademicYearId(db),
      recordDate: parsed.data.recordDate,
      murajaahType: parsed.data.murajaahType,
      surahNumber: parsed.data.surahNumber,
      startAyah: parsed.data.startAyah,
      endAyah: parsed.data.endAyah,
      ayahCount: parsed.data.endAyah - parsed.data.startAyah + 1,
      juzNumber: resolveJuzForAyah(parsed.data.surahNumber, parsed.data.startAyah),
      method: parsed.data.method,
      scores: parsed.data.scores,
      averageScore: computeAvgScore(parsed.data.scores),
      status: parsed.data.status,
      notes: parsed.data.notes,
      createdAt: new Date().toISOString(),
    };
    db.murajaahRecords.unshift(rec);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_MURAJAAH', 'MURAJAAH', rec.id, `${student.fullName}: ${surahMeta.nameLatin} ${rec.startAyah}-${rec.endAyah}`);
    await persistDb();
    res.status(201).json(rec);
  });

  // =========================================================================
  // TASMI'
  // =========================================================================
  router.post('/tasmi', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const schema = z.object({
      studentId: z.string().min(1),
      examinerId: z.string().optional(),
      sessionDate: z.string().trim().min(8),
      tasmiType: z.enum(['PER_SURAH', 'PER_JUZ', 'BEBERAPA_JUZ', 'TARGET_TERTENTU']),
      materialLabel: z.string().trim().min(2).max(180),
      surahNumber: z.number().int().min(1).max(114).nullable().optional(),
      startAyah: z.number().int().min(1).nullable().optional(),
      endAyah: z.number().int().min(1).nullable().optional(),
      juzNumber: z.number().int().min(1).max(30).nullable().optional(),
      durationMinutes: z.number().int().min(1).max(600),
      errorCount: z.number().int().min(0).max(500),
      scores: z.record(z.string(), z.number().min(1).max(4)),
      resultStatus: z.enum(['LULUS', 'LULUS_DENGAN_CATATAN', 'MENGULANG', 'BELUM_MEMENUHI_TARGET']),
      examinerNotes: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data sesi tasmi\' belum lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const student = db.students.find((s) => s.id === parsed.data.studentId);
    if (!student) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    const item = {
      id: newId(),
      ...parsed.data,
      examinerId: parsed.data.examinerId || actor.teacherId || db.teachers[0]?.id || 'system-teacher',
      academicYearId: getActiveAcademicYearId(db),
      averageScore: computeAvgScore(parsed.data.scores),
      createdAt: new Date().toISOString(),
    };
    db.tasmiSessions.unshift(item);
    pushNotification(db, {
      studentId: student.id,
      notifType: 'TASMI',
      title: `Hasil Tasmi' ${student.fullName}`,
      message: `${item.materialLabel} — ${item.resultStatus.replace(/_/g, ' ')}.`,
    });
    addAuditLog(db, sanitizeUser(actor), 'CREATE_TASMI', 'TASMI', item.id, `${student.fullName}: ${item.materialLabel}`);
    await persistDb();
    res.status(201).json(item);
  });

  // =========================================================================
  // EXAMS (Ujian Hafalan)
  // =========================================================================
  router.post('/exam-periods', requireRole(['ADMIN', 'KEPALA_SEKOLAH']), async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(160),
      periodLabel: z.string().trim().min(2).max(60),
      examType: z.enum(['HAFALAN_BARU', 'MURAJAAH', 'PER_JUZ', 'SAMBUNG_AYAT', 'TEBAK_SURAH', 'KELANCARAN', 'AKHIR_SEMESTER']),
      gradeLevel: z.string().trim().max(40).optional(),
      halaqahId: z.string().nullable().optional(),
      material: z.string().trim().min(2).max(240),
      targetDescription: z.string().trim().max(240).optional(),
      examDate: z.string().trim().min(8),
      examinerId: z.string().nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data jadwal ujian belum lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const ep = {
      id: newId(),
      academicYearId: getActiveAcademicYearId(db),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    db.examPeriods.unshift(ep);
    db.schedules.unshift({
      id: newId(),
      academicYearId: ep.academicYearId,
      title: `Ujian: ${ep.name}`,
      eventType: 'UJIAN',
      eventDate: ep.examDate,
      halaqahId: ep.halaqahId ?? null,
      teacherId: ep.examinerId ?? null,
      className: ep.gradeLevel,
      description: ep.material,
      createdAt: new Date().toISOString(),
    });
    pushNotification(db, {
      targetRole: 'ORANG_TUA',
      notifType: 'JADWAL_UJIAN',
      title: `Jadwal Ujian Tahfidz`,
      message: `${ep.name} dijadwalkan pada ${ep.examDate}.`,
    });
    addAuditLog(db, sanitizeUser(actor), 'CREATE_EXAM_PERIOD', 'EXAM', ep.id, `Membuat ujian ${ep.name}`);
    await persistDb();
    res.status(201).json(ep);
  });

  router.post('/exam-records', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH']), async (req, res) => {
    const schema = z.object({
      examPeriodId: z.string().min(1),
      studentId: z.string().min(1),
      examinerId: z.string().optional(),
      materialTested: z.string().trim().min(2).max(240),
      readingResult: z.string().trim().max(500).optional(),
      errorsFound: z.string().trim().max(500).optional(),
      notes: z.string().trim().max(500).optional(),
      scores: z.record(z.string(), z.number().min(0).max(100)),
      passStatus: z.enum(['LULUS', 'LULUS_BERSYARAT', 'MENGULANG']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data penilaian ujian belum lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const finalScore = computeAvgScore(parsed.data.scores);
    const existingIdx = db.examRecords.findIndex(
      (r) => r.examPeriodId === parsed.data.examPeriodId && r.studentId === parsed.data.studentId
    );
    const rec = {
      id: existingIdx >= 0 ? db.examRecords[existingIdx].id : newId(),
      examPeriodId: parsed.data.examPeriodId,
      studentId: parsed.data.studentId,
      examinerId: parsed.data.examinerId || actor.teacherId || db.teachers[0]?.id || 'system-teacher',
      materialTested: parsed.data.materialTested,
      readingResult: parsed.data.readingResult,
      errorsFound: parsed.data.errorsFound,
      notes: parsed.data.notes,
      scores: parsed.data.scores,
      finalScore,
      passStatus: parsed.data.passStatus,
      gradedAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) db.examRecords[existingIdx] = rec;
    else db.examRecords.unshift(rec);
    addAuditLog(db, sanitizeUser(actor), 'GRADE_EXAM', 'EXAM_RECORD', rec.id, `Menilai ujian santri skor ${finalScore}`);
    await persistDb();
    res.status(201).json(rec);
  });

  // =========================================================================
  // TARGETS
  // =========================================================================
  router.post('/targets', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const schema = z.object({
      scope: z.enum(['SANTRI', 'HALAQAH', 'KELAS']),
      studentId: z.string().nullable().optional(),
      halaqahId: z.string().nullable().optional(),
      className: z.string().nullable().optional(),
      periodType: z.enum(['HARIAN', 'MINGGUAN', 'BULANAN', 'SEMESTER', 'TAHUNAN', 'JUZ']),
      title: z.string().trim().min(2).max(180),
      targetMethod: z.enum(['RENTANG_SURAH', 'JUZ', 'AYAT', 'HALAMAN']),
      startSurah: z.number().int().min(1).max(114).nullable().optional(),
      startAyah: z.number().int().min(1).nullable().optional(),
      endSurah: z.number().int().min(1).max(114).nullable().optional(),
      endAyah: z.number().int().min(1).nullable().optional(),
      targetJuzNumber: z.number().int().min(1).max(30).nullable().optional(),
      targetValue: z.number().positive(),
      dueDate: z.string().nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Konfigurasi target hafalan tidak valid.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const tgt = {
      id: newId(),
      academicYearId: getActiveAcademicYearId(db),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    db.targets.unshift(tgt);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_TARGET', 'TARGET', tgt.id, `Menetapkan target: ${tgt.title}`);
    await persistDb();
    res.status(201).json(tgt);
  });

  // =========================================================================
  // ATTENDANCE (Absensi Halaqah)
  // =========================================================================
  router.post('/attendance', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const schema = z.object({
      halaqahId: z.string().min(1),
      attendanceDate: z.string().trim().min(8),
      entries: z.array(
        z.object({
          studentId: z.string().min(1),
          status: z.enum(['HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'ALPA']),
          notes: z.string().trim().max(240).optional(),
          correctionReason: z.string().trim().max(240).optional(),
        })
      ),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Format data absensi tidak valid.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const halaqah = db.halaqahs.find((h) => h.id === parsed.data.halaqahId);
    if (!halaqah) {
      res.status(404).json({ error: 'Halaqah tidak ditemukan.' });
      return;
    }
    if (actor.role === 'USTADZ' && halaqah.teacherId !== actor.teacherId) {
      res.status(403).json({ error: 'Anda hanya dapat mengabsen halaqah binaan Anda.' });
      return;
    }
    for (const entry of parsed.data.entries) {
      const idx = db.attendances.findIndex(
        (a) =>
          a.halaqahId === halaqah.id &&
          a.studentId === entry.studentId &&
          a.attendanceDate === parsed.data.attendanceDate
      );
      const record = {
        id: idx >= 0 ? db.attendances[idx].id : newId(),
        halaqahId: halaqah.id,
        studentId: entry.studentId,
        teacherId: halaqah.teacherId,
        attendanceDate: parsed.data.attendanceDate,
        status: entry.status,
        notes: entry.notes,
        correctionReason: entry.correctionReason,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) db.attendances[idx] = record;
      else db.attendances.unshift(record);
    }
    addAuditLog(db, sanitizeUser(actor), 'SAVE_ATTENDANCE', 'ATTENDANCE', halaqah.id, `Absensi ${halaqah.name} tanggal ${parsed.data.attendanceDate}`);
    await persistDb();
    res.json({ ok: true, count: parsed.data.entries.length });
  });

  // =========================================================================
  // SCHEDULES
  // =========================================================================
  router.post('/schedules', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH']), async (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(180),
      eventType: z.enum(['HALAQAH', 'ZIYADAH', 'MURAJAAH', 'TASMI', 'UJIAN', 'EVALUASI', 'LIBUR']),
      eventDate: z.string().trim().min(8),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
      halaqahId: z.string().nullable().optional(),
      teacherId: z.string().nullable().optional(),
      className: z.string().optional(),
      description: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data jadwal belum lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const ev = {
      id: newId(),
      academicYearId: getActiveAcademicYearId(db),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    db.schedules.unshift(ev);
    addAuditLog(db, sanitizeUser(actor), 'CREATE_SCHEDULE', 'SCHEDULE', ev.id, `Menambahkan jadwal ${ev.title} (${ev.eventDate})`);
    await persistDb();
    res.status(201).json(ev);
  });

  router.delete('/schedules/:id', requireRole(['ADMIN', 'USTADZ']), async (req, res) => {
    const db = await getDb();
    db.schedules = db.schedules.filter((s) => s.id !== req.params.id);
    await persistDb();
    res.json({ ok: true });
  });

  // =========================================================================
  // REPORT CARDS (Rapor Tahfidz)
  // =========================================================================
  router.post('/report-cards/generate', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH']), async (req, res) => {
    const schema = z.object({
      studentId: z.string().min(1),
      semesterLabel: z.string().trim().min(2).max(40),
      strengths: z.string().trim().max(500).optional(),
      improvements: z.string().trim().max(500).optional(),
      nextTarget: z.string().trim().max(300).optional(),
      teacherRecommendation: z.string().trim().max(500).optional(),
      approvalStatus: z.enum(['DRAFT', 'DISETUJUI', 'DITERBITKAN']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data rapor tidak valid.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    const student = db.students.find((s) => s.id === parsed.data.studentId);
    if (!student) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    const progress = computeJuzProgress(db.memorizationRecords, student.id);
    const sMem = db.memorizationRecords.filter((r) => r.studentId === student.id);
    const sMur = db.murajaahRecords.filter((r) => r.studentId === student.id);
    const sTas = db.tasmiSessions.filter((r) => r.studentId === student.id);
    const sExm = db.examRecords.filter((r) => r.studentId === student.id);
    const avg = (arr: number[]) =>
      arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : 0;

    let nextApproval = parsed.data.approvalStatus ?? 'DRAFT';
    if (actor.role === 'USTADZ' && nextApproval !== 'DRAFT') {
      nextApproval = 'DRAFT'; // Only Admin / Kepala Sekolah approves & publishes
    }

    const ayId = getActiveAcademicYearId(db);
    const existingIdx = db.reportCards.findIndex(
      (rc) =>
        rc.studentId === student.id &&
        rc.academicYearId === ayId &&
        rc.semesterLabel === parsed.data.semesterLabel
    );

    const report = {
      id: existingIdx >= 0 ? db.reportCards[existingIdx].id : newId(),
      studentId: student.id,
      academicYearId: ayId,
      semesterLabel: parsed.data.semesterLabel,
      totalNewAyahs: progress.uniqueAyahs,
      completedJuzCount: progress.fractionalJuz,
      ziyadahScore: avg(sMem.map((r) => r.averageScore)),
      murajaahScore: avg(sMur.map((r) => r.averageScore)),
      tasmiScore: avg(sTas.map((r) => r.averageScore)),
      examScore: avg(sExm.map((r) => r.finalScore)),
      strengths: parsed.data.strengths,
      improvements: parsed.data.improvements,
      nextTarget: parsed.data.nextTarget,
      teacherRecommendation: parsed.data.teacherRecommendation,
      approvalStatus: nextApproval,
      approvedBy: nextApproval !== 'DRAFT' ? actor.id : null,
      publishedAt: nextApproval === 'DITERBITKAN' ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) db.reportCards[existingIdx] = report;
    else db.reportCards.unshift(report);

    if (nextApproval === 'DITERBITKAN') {
      const raporTitle = `Rapor Tahfidz Diterbitkan`;
      const raporMsg = `Rapor ${student.fullName} (${report.semesterLabel}) telah terbit dan siap diunduh.`;
      pushNotification(db, {
        studentId: student.id,
        notifType: 'RAPOR_TERBIT',
        title: raporTitle,
        message: raporMsg,
      });
      void sendOptionalWhatsAppNotification({
        recipientPhone: student.parentWhatsapp,
        title: raporTitle,
        message: raporMsg,
        settingsEnabled: db.settings.whatsappEnabled,
      });
    }
    addAuditLog(db, sanitizeUser(actor), 'SAVE_REPORT', 'REPORT_CARD', report.id, `Rapor ${student.fullName} status ${report.approvalStatus}`);
    await persistDb();
    res.json(report);
  });

  // =========================================================================
  // NOTIFICATIONS, ACADEMIC YEARS & SYSTEM SETTINGS
  // =========================================================================
  router.post('/notifications/read-all', requireRole(['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA']), async (_req, res) => {
    const db = await getDb();
    for (const n of db.notifications) n.isRead = true;
    await persistDb();
    res.json({ ok: true });
  });

  router.post('/academic-years', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(4).max(30),
      semesterName: z.string().trim().min(3).max(40),
      termNumber: z.union([z.literal(1), z.literal(2)]),
      startDate: z.string().trim().min(8),
      endDate: z.string().trim().min(8),
      setActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data tahun ajaran tidak lengkap.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    if (parsed.data.setActive) {
      for (const a of db.academicYears) a.isActive = false;
    }
    const ay = {
      id: newId(),
      name: parsed.data.name,
      semesterName: parsed.data.semesterName,
      termNumber: parsed.data.termNumber,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      isActive: Boolean(parsed.data.setActive),
      isArchived: false,
    };
    db.academicYears.unshift(ay);
    if (ay.isActive) db.settings.academicYearLabel = ay.name;
    addAuditLog(db, sanitizeUser(actor), 'CREATE_ACADEMIC_YEAR', 'ACADEMIC_YEAR', ay.id, `Tahun Ajaran ${ay.name} ${ay.semesterName}`);
    await persistDb();
    res.status(201).json(ay);
  });

  router.put('/settings', requireRole(['ADMIN']), async (req, res) => {
    const schema = z.object({
      schoolName: z.string().trim().min(2).max(150).optional(),
      academicYearLabel: z.string().trim().min(4).max(30).optional(),
      principalName: z.string().trim().max(150).optional(),
      coordinatorName: z.string().trim().max(150).optional(),
      passingScoreZiyadah: z.number().min(1).max(4).optional(),
      passingScoreTasmi: z.number().min(1).max(4).optional(),
      passingScoreExam: z.number().min(0).max(100).optional(),
      whatsappEnabled: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Pengaturan sistem tidak valid.' });
      return;
    }
    const db = await getDb();
    const actor = getAuthUser(req);
    db.settings = { ...db.settings, ...parsed.data };
    addAuditLog(db, sanitizeUser(actor), 'UPDATE_SETTINGS', 'SETTINGS', 'system', 'Memperbarui konfigurasi sistem SIMTAHFIDZ.');
    await persistDb();
    res.json(db.settings);
  });

  // Safe Admin readiness check for optional WhatsApp integration (never crashes when unset)
  router.post('/admin/whatsapp/test', requireRole(['ADMIN']), async (req, res) => {
    const db = await getDb();
    const status = getSafeIntegrationStatus();
    if (!db.settings.whatsappEnabled) {
      res.json({
        channel: 'INTERNAL',
        sent: false,
        reason: 'Toggle integrasi WhatsApp sedang nonaktif. Seluruh pemberitahuan menggunakan notifikasi internal aplikasi.',
        status,
      });
      return;
    }
    if (!status.whatsappConfigured) {
      res.json({
        channel: 'INTERNAL',
        sent: false,
        reason:
          'WHATSAPP_API_URL dan/atau WHATSAPP_API_TOKEN belum dikonfigurasi pada server. Sistem tetap berjalan normal menggunakan notifikasi internal aplikasi.',
        status,
      });
      return;
    }
    const actor = getAuthUser(req);
    const result = await sendOptionalWhatsAppNotification({
      recipientPhone: actor.phone || '',
      title: 'Uji Kesiapan Notifikasi SIMTAHFIDZ',
      message: `Konfigurasi integrasi WhatsApp ${db.settings.schoolName} siap digunakan.`,
      settingsEnabled: true,
    });
    res.json({ ...result, status });
  });

  return router;
}
