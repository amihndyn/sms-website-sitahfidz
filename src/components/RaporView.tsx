import React, { useMemo, useState } from 'react';
import { Printer, FileText, CheckCircle2 } from 'lucide-react';
import type { AppBootstrapPayload } from '../types';
import { getSurahMeta } from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import {
  computeJuzProgress,
  formatShortDate,
  getScoreLabel,
} from '../utils/hafalanCalc';
import {
  Button,
  EmptyState,
  PageHeader,
  SCHOOL_EMBLEM_URL,
  Select,
  StatusBadge,
  Textarea,
  Input,
} from './ui/Primitives';

export function RaporView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit =
    data.user?.role === 'ADMIN' ||
    data.user?.role === 'USTADZ' ||
    data.user?.role === 'KEPALA_SEKOLAH';
  const canPublish =
    data.user?.role === 'ADMIN' || data.user?.role === 'KEPALA_SEKOLAH';

  const [studentId, setStudentId] = useState(
    data.students.find((s) => !s.isArchived)?.id ?? ''
  );
  const [semesterLabel, setSemesterLabel] = useState('Semester Ganjil 2027/2028');
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [nextTarget, setNextTarget] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [saving, setSaving] = useState(false);

  const student = data.students.find((s) => s.id === studentId);
  const halaqah = student?.currentHalaqahId
    ? data.halaqahs.find((h) => h.id === student.currentHalaqahId)
    : undefined;
  const teacher = halaqah
    ? data.teachers.find((t) => t.id === halaqah.teacherId)
    : undefined;

  const existingReport = data.reportCards.find(
    (rc) => rc.studentId === studentId && rc.semesterLabel === semesterLabel
  );

  const progress = useMemo(
    () => (student ? computeJuzProgress(data.memorizationRecords, student.id) : null),
    [student, data.memorizationRecords]
  );

  const summaryScores = useMemo(() => {
    if (!student) return { ziyadah: 0, murajaah: 0, tasmi: 0, exam: 0 };
    const avg = (nums: number[]) =>
      nums.length ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)) : 0;
    return {
      ziyadah: avg(data.memorizationRecords.filter((r) => r.studentId === student.id).map((r) => r.averageScore)),
      murajaah: avg(data.murajaahRecords.filter((r) => r.studentId === student.id).map((r) => r.averageScore)),
      tasmi: avg(data.tasmiSessions.filter((r) => r.studentId === student.id).map((r) => r.averageScore)),
      exam: avg(data.examRecords.filter((r) => r.studentId === student.id).map((r) => r.finalScore)),
    };
  }, [student, data.memorizationRecords, data.murajaahRecords, data.tasmiSessions, data.examRecords]);

  const lastSetoran = useMemo(() => {
    if (!student) return null;
    return [...data.memorizationRecords]
      .filter((r) => r.studentId === student.id)
      .sort((a, b) => b.recordDate.localeCompare(a.recordDate))[0] ?? null;
  }, [student, data.memorizationRecords]);

  const handleSaveReport = async (approvalStatus: 'DRAFT' | 'DISETUJUI' | 'DITERBITKAN') => {
    if (!studentId) return;
    setSaving(true);
    try {
      await apiRequest('/report-cards/generate', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          semesterLabel,
          strengths: strengths || existingReport?.strengths || 'Konsisten dalam kehadiran halaqah.',
          improvements: improvements || existingReport?.improvements || 'Tingkatkan ketelitian tajwid dan panjang pendek.',
          nextTarget: nextTarget || existingReport?.nextTarget || student?.targetDescription || 'Lanjutkan juz berikutnya.',
          teacherRecommendation: recommendation || existingReport?.teacherRecommendation || 'Bimbingan murajaah harian bersama orang tua.',
          approvalStatus,
        }),
      });
      onToast(
        'success',
        approvalStatus === 'DITERBITKAN'
          ? 'Rapor Tahfidz resmi diterbitkan dan dapat diunduh orang tua.'
          : 'Rapor Tahfidz berhasil disimpan.'
      );
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan rapor.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Rapor Tahfidz Digital"
          subtitle="Laporan capaian resmi individu yang siap dicetak atau diunduh sebagai PDF"
          actions={
            student ? (
              <Button variant="gold" size="sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4" />
                <span>Cetak / Unduh PDF</span>
              </Button>
            ) : undefined
          }
        />

        <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <Select label="Pilih Santri" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">-- Pilih Santri --</option>
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName} ({s.className})</option>
            ))}
          </Select>
          <Input label="Periode / Semester" value={semesterLabel} onChange={(e) => setSemesterLabel(e.target.value)} />
        </div>
      </div>

      {!student || !progress ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="Pilih Santri untuk Menampilkan Rapor"
          description="Rapor tahfidz disusun otomatis dari data ziyadah, murajaah, tasmi', dan nilai ujian aktual."
        />
      ) : (
        <>
          {canEdit && (
            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 space-y-4 no-print">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-semibold text-[#1E2126]">
                  Catatan & Persetujuan Rapor
                </h2>
                {existingReport && <StatusBadge status={existingReport.approvalStatus} />}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Textarea
                  label="Kelebihan Santri"
                  placeholder={existingReport?.strengths || 'Tuliskan kelebihan hafalan santri...'}
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                />
                <Textarea
                  label="Bagian yang Perlu Diperbaiki"
                  placeholder={existingReport?.improvements || 'Tuliskan fokus perbaikan bacaan/tajwid...'}
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                />
                <Input
                  label="Target Semester Berikutnya"
                  placeholder={existingReport?.nextTarget || student.targetDescription}
                  value={nextTarget}
                  onChange={(e) => setNextTarget(e.target.value)}
                />
                <Input
                  label="Rekomendasi Pengajar"
                  placeholder={existingReport?.teacherRecommendation || 'Saran pendampingan di rumah...'}
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => handleSaveReport('DRAFT')} disabled={saving}>
                  Simpan Draft
                </Button>
                {canPublish && (
                  <Button variant="primary" size="sm" onClick={() => handleSaveReport('DITERBITKAN')} disabled={saving}>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Setujui & Terbitkan Rapor</span>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Printable Institutional Rapor Sheet */}
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 sm:p-10 print-sheet space-y-7 max-w-4xl mx-auto">
            {/* Kop Rapor */}
            <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-[#243B64]">
              <div className="flex items-center gap-4">
                <img
                  src={SCHOOL_EMBLEM_URL}
                  alt="Lambang SD Islam Al Ikhlas"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain shrink-0"
                />
                <div>
                  <p className="text-[11px] font-medium text-[#8B6D34]">
                    LAPORAN PERKEMBANGAN HAFALAN AL-QUR&apos;AN
                  </p>
                  <h2 className="font-heading text-xl font-bold text-[#243B64]">
                    {data.settings.schoolName}
                  </h2>
                  <p className="text-xs text-[#555B66]">
                    {semesterLabel} · Tahun Ajaran {data.settings.academicYearLabel}
                  </p>
                </div>
              </div>
              <div className="text-right hidden sm:block">
                <p className="font-arabic text-2xl text-[#243B64]">تقرير تحفيظ القرآن</p>
                {existingReport && <StatusBadge status={existingReport.approvalStatus} />}
              </div>
            </div>

            {/* Identitas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs bg-[#F5F0E6]/55 p-4 rounded-xl border border-[#EFE9DC]">
              <Row label="Nama Santri" value={student.fullName} bold />
              <Row label="NIS" value={student.nis} />
              <Row label="Kelas" value={student.className} />
              <Row label="Halaqah" value={halaqah?.name ?? '-'} />
              <Row label="Pengajar / Pembimbing" value={teacher?.fullName ?? '-'} />
              <Row label="Orang Tua / Wali" value={student.parentName} />
            </div>

            {/* Capaian Hafalan */}
            <div>
              <h3 className="font-heading text-sm font-semibold text-[#243B64] mb-3">
                I. Capaian Hafalan
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <MetricBox label="Total Ayat Unik Lulus" value={`${progress.uniqueAyahs} ayat`} />
                <MetricBox label="Capaian Ekuivalen" value={`${progress.fractionalJuz.toFixed(2)} Juz`} />
                <MetricBox label="Juz Selesai (100%)" value={`${progress.totalCompletedJuz} Juz`} />
                <MetricBox
                  label="Setoran Terakhir"
                  value={
                    lastSetoran
                      ? `${getSurahMeta(lastSetoran.surahNumber)?.nameLatin ?? ''} : ${lastSetoran.startAyah}–${lastSetoran.endAyah}`
                      : '-'
                  }
                />
              </div>
              {progress.memorizedSurahs.length > 0 && (
                <div className="overflow-x-auto border border-[#E5DFD3] rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F5F0E6]/65 text-[#555B66]">
                      <tr>
                        <th className="px-3 py-2">No</th>
                        <th className="px-3 py-2">Surah</th>
                        <th className="px-3 py-2 text-right">Ayat Lulus</th>
                        <th className="px-3 py-2 text-right">Persentase</th>
                        <th className="px-3 py-2">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F3F5]">
                      {progress.memorizedSurahs.map((ms) => (
                        <tr key={ms.surahNumber}>
                          <td className="px-3 py-2 tabular-nums">{ms.surahNumber}</td>
                          <td className="px-3 py-2 font-medium text-[#1E2126]">
                            {ms.nameLatin}{' '}
                            <span className="font-arabic text-sm text-[#243B64] ml-1">{ms.nameArabic}</span>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{ms.memorizedAyahs} / {ms.totalAyahs}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{ms.percentage}%</td>
                          <td className="px-3 py-2">{ms.isComplete ? 'Tuntas' : 'Sedang Berjalan'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Evaluasi Nilai */}
            <div>
              <h3 className="font-heading text-sm font-semibold text-[#243B64] mb-3">
                II. Evaluasi Kualitas Hafalan
              </h3>
              <div className="overflow-x-auto border border-[#E5DFD3] rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F0E6]/65 text-[#555B66]">
                    <tr>
                      <th className="px-4 py-2.5">Aspek Penilaian</th>
                      <th className="px-4 py-2.5 text-right">Skala</th>
                      <th className="px-4 py-2.5 text-right">Rata-rata</th>
                      <th className="px-4 py-2.5">Predikat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F3F5]">
                    <tr>
                      <td className="px-4 py-2.5 font-medium">Setoran Ziyadah</td>
                      <td className="px-4 py-2.5 text-right">1–4</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{summaryScores.ziyadah.toFixed(2)}</td>
                      <td className="px-4 py-2.5">{summaryScores.ziyadah > 0 ? getScoreLabel(summaryScores.ziyadah) : '-'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-medium">Kegiatan Murajaah</td>
                      <td className="px-4 py-2.5 text-right">1–4</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{summaryScores.murajaah.toFixed(2)}</td>
                      <td className="px-4 py-2.5">{summaryScores.murajaah > 0 ? getScoreLabel(summaryScores.murajaah) : '-'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-medium">Tasmi&apos; Hafalan</td>
                      <td className="px-4 py-2.5 text-right">1–4</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{summaryScores.tasmi.toFixed(2)}</td>
                      <td className="px-4 py-2.5">{summaryScores.tasmi > 0 ? getScoreLabel(summaryScores.tasmi) : '-'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-medium">Ujian Hafalan Lisan</td>
                      <td className="px-4 py-2.5 text-right">0–100</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{summaryScores.exam.toFixed(1)}</td>
                      <td className="px-4 py-2.5">
                        {summaryScores.exam === 0
                          ? '-'
                          : summaryScores.exam >= data.settings.passingScoreExam
                            ? 'Lulus'
                            : 'Perlu Pembinaan'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Catatan & Rekomendasi */}
            <div className="space-y-3 text-xs">
              <h3 className="font-heading text-sm font-semibold text-[#243B64]">
                III. Catatan & Rekomendasi Pengajar
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NoteBox title="Kelebihan Santri" body={existingReport?.strengths || strengths || 'Belum ada catatan.'} />
                <NoteBox title="Perlu Diperbaiki" body={existingReport?.improvements || improvements || 'Belum ada catatan.'} />
                <NoteBox title="Target Semester Berikutnya" body={existingReport?.nextTarget || nextTarget || student.targetDescription || '-'} />
                <NoteBox title="Rekomendasi" body={existingReport?.teacherRecommendation || recommendation || 'Pendampingan murajaah harian bersama keluarga.'} />
              </div>
            </div>

            {/* Tanda Tangan */}
            <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs text-[#30343B]">
              <div>
                <p>Orang Tua / Wali</p>
                <div className="h-16" />
                <p className="font-semibold underline underline-offset-4">{student.parentName}</p>
              </div>
              <div>
                <p>Pembimbing Halaqah</p>
                <div className="h-16" />
                <p className="font-semibold underline underline-offset-4">{teacher?.fullName ?? '________________'}</p>
              </div>
              <div>
                <p>Kepala Sekolah / Koordinator</p>
                <div className="h-16" />
                <p className="font-semibold underline underline-offset-4">
                  {data.settings.principalName || data.settings.coordinatorName || '________________'}
                </p>
              </div>
            </div>
            <p className="text-[10px] text-[#7C838F] text-right pt-2 tabular-nums">
              Dicetak melalui SIMTAHFIDZ pada {formatShortDate(new Date().toISOString())}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-[#555B66]">{label}</span>
      <span className={bold ? 'font-semibold text-[#1E2126]' : 'text-[#30343B]'}>{value}</span>
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg border border-[#E5DFD3] bg-white">
      <p className="text-[10px] text-[#555B66]">{label}</p>
      <p className="font-heading text-sm font-semibold text-[#243B64] mt-1 tabular-nums">{value}</p>
    </div>
  );
}

function NoteBox({ title, body }: { title: string; body: string }) {
  return (
    <div className="p-3 rounded-lg border border-[#EFE9DC] bg-[#F5F0E6]/40">
      <p className="font-medium text-[#243B64] mb-1">{title}</p>
      <p className="text-[#30343B] leading-relaxed">{body}</p>
    </div>
  );
}
