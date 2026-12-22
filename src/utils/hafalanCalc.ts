import {
  QURAN_JUZ_MAPPINGS,
  QURAN_SURAHS,
  countAyahsInJuz,
  countAyahsInRange,
  getSurahMeta,
} from '../data/quranMetadata';
import type { MemorizationRecord, MemorizationTarget } from '../types';

export interface AyahInterval {
  start: number;
  end: number;
}

/**
 * Merges overlapping or adjacent ayah intervals [start, end].
 */
export function mergeIntervals(intervals: AyahInterval[]): AyahInterval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: AyahInterval[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    const last = merged[merged.length - 1];
    if (curr.start <= last.end + 1) {
      last.end = Math.max(last.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

/**
 * Counts how many ayahs inside [start, end] are NOT already in existing intervals.
 * Prevents repeat memorization records from inflating total hafalan.
 */
export function countUncoveredAyahs(
  existing: AyahInterval[],
  start: number,
  end: number
): number {
  if (end < start) return 0;
  const merged = mergeIntervals(existing);
  let covered = 0;
  for (const iv of merged) {
    const overlapStart = Math.max(iv.start, start);
    const overlapEnd = Math.min(iv.end, end);
    if (overlapEnd >= overlapStart) {
      covered += overlapEnd - overlapStart + 1;
    }
  }
  return Math.max(0, end - start + 1 - covered);
}

/**
 * Builds map: surahNumber -> merged memorized ayah intervals (strictly from LULUS records).
 */
export function buildMemorizedMap(
  records: MemorizationRecord[],
  studentId?: string
): Map<number, AyahInterval[]> {
  const raw = new Map<number, AyahInterval[]>();
  for (const rec of records) {
    if (studentId && rec.studentId !== studentId) continue;
    if (rec.status !== 'LULUS') continue;
    const list = raw.get(rec.surahNumber) ?? [];
    list.push({ start: rec.startAyah, end: rec.endAyah });
    raw.set(rec.surahNumber, list);
  }
  const merged = new Map<number, AyahInterval[]>();
  for (const [surah, intervals] of raw.entries()) {
    merged.set(surah, mergeIntervals(intervals));
  }
  return merged;
}

/**
 * Exact unique memorized ayahs for a single student.
 */
export function countUniqueMemorizedAyahs(
  records: MemorizationRecord[],
  studentId: string
): number {
  const map = buildMemorizedMap(records, studentId);
  let total = 0;
  for (const intervals of map.values()) {
    for (const iv of intervals) {
      total += iv.end - iv.start + 1;
    }
  }
  return total;
}

/**
 * Exact count of memorized ayahs inside a coordinate range (cross-surah safe).
 */
export function countMemorizedInRange(
  memorizedMap: Map<number, AyahInterval[]>,
  startSurah: number,
  startAyah: number,
  endSurah: number,
  endAyah: number
): number {
  let covered = 0;
  for (let s = startSurah; s <= endSurah; s++) {
    const meta = getSurahMeta(s);
    if (!meta) continue;
    const rangeStart = s === startSurah ? startAyah : 1;
    const rangeEnd = s === endSurah ? endAyah : meta.ayahCount;
    const intervals = memorizedMap.get(s) ?? [];
    for (const iv of intervals) {
      const ovStart = Math.max(iv.start, rangeStart);
      const ovEnd = Math.min(iv.end, rangeEnd);
      if (ovEnd >= ovStart) {
        covered += ovEnd - ovStart + 1;
      }
    }
  }
  return covered;
}

/**
 * Exact Juz breakdown (1..30) using verified Utsmani juz boundaries.
 */
export function computeJuzProgress(
  records: MemorizationRecord[],
  studentId: string
): {
  totalCompletedJuz: number;
  fractionalJuz: number;
  uniqueAyahs: number;
  memorizedSurahs: Array<{
    surahNumber: number;
    nameLatin: string;
    nameArabic: string;
    memorizedAyahs: number;
    totalAyahs: number;
    percentage: number;
    isComplete: boolean;
  }>;
  juzDetails: Array<{
    juzNumber: number;
    memorizedAyahs: number;
    totalAyahs: number;
    percentage: number;
    isComplete: boolean;
  }>;
} {
  const map = buildMemorizedMap(records, studentId);
  let totalCompletedJuz = 0;
  let fractionalJuz = 0;
  let uniqueAyahs = 0;

  const juzDetails = QURAN_JUZ_MAPPINGS.map((juz) => {
    const totalAyahs = countAyahsInJuz(juz.juzNumber);
    const memorizedAyahs = countMemorizedInRange(
      map,
      juz.startSurah,
      juz.startAyah,
      juz.endSurah,
      juz.endAyah
    );
    const ratio = totalAyahs > 0 ? memorizedAyahs / totalAyahs : 0;
    const isComplete = totalAyahs > 0 && memorizedAyahs >= totalAyahs;
    if (isComplete) totalCompletedJuz += 1;
    fractionalJuz += ratio;
    return {
      juzNumber: juz.juzNumber,
      memorizedAyahs,
      totalAyahs,
      percentage: Math.round(ratio * 100),
      isComplete,
    };
  });

  const memorizedSurahs = QURAN_SURAHS.map((surah) => {
    const intervals = map.get(surah.surahNumber) ?? [];
    const memorizedAyahs = intervals.reduce((acc, iv) => acc + (iv.end - iv.start + 1), 0);
    uniqueAyahs += memorizedAyahs;
    const percentage = surah.ayahCount > 0 ? Math.round((memorizedAyahs / surah.ayahCount) * 100) : 0;
    return {
      surahNumber: surah.surahNumber,
      nameLatin: surah.nameLatin,
      nameArabic: surah.nameArabic,
      memorizedAyahs,
      totalAyahs: surah.ayahCount,
      percentage,
      isComplete: memorizedAyahs >= surah.ayahCount,
    };
  }).filter((s) => s.memorizedAyahs > 0);

  return {
    totalCompletedJuz,
    fractionalJuz: Number(fractionalJuz.toFixed(2)),
    uniqueAyahs,
    memorizedSurahs,
    juzDetails,
  };
}

/**
 * Evaluates a target accurately according to its configured targetMethod.
 */
export function evaluateTargetProgress(
  target: MemorizationTarget,
  records: MemorizationRecord[],
  studentId: string
): {
  realized: number;
  required: number;
  remaining: number;
  percentage: number;
  unitLabel: string;
  status: 'BELUM_DIMULAI' | 'SEDANG_BERJALAN' | 'SESUAI_TARGET' | 'TERLAMBAT' | 'TARGET_TERCAPAI';
} {
  const map = buildMemorizedMap(records, studentId);
  let realized = 0;
  let required = Math.max(1, Number(target.targetValue) || 1);
  let unitLabel = 'ayat';

  if (target.targetMethod === 'JUZ' && target.targetJuzNumber) {
    const juz = QURAN_JUZ_MAPPINGS.find((j) => j.juzNumber === target.targetJuzNumber);
    if (juz) {
      required = countAyahsInJuz(juz.juzNumber);
      realized = countMemorizedInRange(
        map,
        juz.startSurah,
        juz.startAyah,
        juz.endSurah,
        juz.endAyah
      );
      unitLabel = 'ayat';
    }
  } else if (
    target.targetMethod === 'RENTANG_SURAH' &&
    target.startSurah &&
    target.endSurah
  ) {
    const startMeta = getSurahMeta(target.startSurah);
    const endMeta = getSurahMeta(target.endSurah);
    const startAyah = target.startAyah || 1;
    const endAyah = target.endAyah || endMeta?.ayahCount || 1;
    if (startMeta && endMeta) {
      required = Math.max(1, countAyahsInRange(target.startSurah, startAyah, target.endSurah, endAyah));
      realized = countMemorizedInRange(map, target.startSurah, startAyah, target.endSurah, endAyah);
      unitLabel = 'ayat';
    }
  } else if (target.targetMethod === 'HALAMAN') {
    const touchedPages = new Set<number>();
    for (const [surahNo, intervals] of map.entries()) {
      const meta = getSurahMeta(surahNo);
      if (!meta || intervals.length === 0) continue;
      const totalSpan = Math.max(1, meta.pageEnd - meta.pageStart + 1);
      const count = intervals.reduce((s, iv) => s + (iv.end - iv.start + 1), 0);
      const estPages = Math.min(totalSpan, Math.max(1, Math.round((count / meta.ayahCount) * totalSpan)));
      for (let p = meta.pageStart; p < meta.pageStart + estPages; p++) {
        touchedPages.add(p);
      }
    }
    realized = touchedPages.size;
    unitLabel = 'halaman';
  } else {
    realized = countUniqueMemorizedAyahs(records, studentId);
    unitLabel = 'ayat';
  }

  const remaining = Math.max(0, required - realized);
  const percentage = Math.min(100, Math.round((realized / required) * 100));

  let status: 'BELUM_DIMULAI' | 'SEDANG_BERJALAN' | 'SESUAI_TARGET' | 'TERLAMBAT' | 'TARGET_TERCAPAI';
  const isOverdue = Boolean(target.dueDate && new Date(target.dueDate) < new Date() && percentage < 100);
  if (percentage >= 100) {
    status = 'TARGET_TERCAPAI';
  } else if (realized === 0) {
    status = isOverdue ? 'TERLAMBAT' : 'BELUM_DIMULAI';
  } else if (isOverdue) {
    status = 'TERLAMBAT';
  } else if (percentage >= 65) {
    status = 'SESUAI_TARGET';
  } else {
    status = 'SEDANG_BERJALAN';
  }

  return { realized, required, remaining, percentage, unitLabel, status };
}

export function getScoreLabel(score: number): string {
  if (score >= 3.5) return 'Sangat Lancar';
  if (score >= 2.75) return 'Lancar';
  if (score >= 2) return 'Mulai Lancar';
  return 'Belum Lancar';
}

export function formatShortDate(isoDate?: string | null): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function statusBadgeClasses(status: string): string {
  switch (status) {
    case 'LULUS':
    case 'SANGAT_LANCAR':
    case 'TARGET_TERCAPAI':
    case 'DISETUJUI':
    case 'DITERBITKAN':
    case 'HADIR':
    case 'AKTIF':
      return 'bg-[#FBF7EE] text-[#6F5626] border border-[#E0CEAA]';
    case 'LANCAR':
    case 'LULUS_DENGAN_CATATAN':
    case 'LULUS_BERSYARAT':
    case 'SESUAI_TARGET':
    case 'SEDANG_BERJALAN':
      return 'bg-[#F2F5FA] text-[#243B64] border border-[#CBD6E6]';
    case 'PERLU_PERBAIKAN':
    case 'KURANG_LANCAR':
    case 'TERLAMBAT':
    case 'IZIN':
    case 'SAKIT':
    case 'DRAFT':
      return 'bg-[#FDF4E7] text-[#8A5011] border border-[#EAD0AD]';
    case 'MENGULANG':
    case 'PERLU_PENGULANGAN':
    case 'BELUM_MEMENUHI_TARGET':
    case 'ALPA':
    case 'ARSIP':
      return 'bg-[#FCEEEE] text-[#8C2626] border border-[#EBC6C6]';
    default:
      return 'bg-[#F2F3F5] text-[#555B66] border border-[#DCDFE4]';
  }
}

export function humanizeEnum(val?: string | null): string {
  if (!val) return '-';
  return val
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function csvCell(value: unknown): string {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}
