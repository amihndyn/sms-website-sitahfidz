import React, { useMemo, useState } from 'react';
import { Download, BookOpen, Repeat, Award, Bell } from 'lucide-react';
import type { AppBootstrapPayload } from '../types';
import { getSurahMeta } from '../data/quranMetadata';
import {
  computeJuzProgress,
  evaluateTargetProgress,
  formatShortDate,
} from '../utils/hafalanCalc';
import { Button, EmptyState, PageHeader, StatusBadge } from './ui/Primitives';

export function ParentPortalView({
  data,
  onOpenRapor,
}: {
  data: AppBootstrapPayload;
  onOpenRapor: () => void;
}) {
  const [selectedId, setSelectedId] = useState(data.students[0]?.id ?? '');
  const student = data.students.find((s) => s.id === selectedId) ?? data.students[0];

  const progress = useMemo(
    () => (student ? computeJuzProgress(data.memorizationRecords, student.id) : null),
    [student, data.memorizationRecords]
  );

  if (!student || !progress) {
    return (
      <EmptyState
        title="Belum Ada Data Anak Terhubung"
        description="Mohon hubungi Administrator SD Islam Al Ikhlas untuk menautkan akun orang tua Anda dengan data santri."
      />
    );
  }

  const halaqah = data.halaqahs.find((h) => h.id === student.currentHalaqahId);
  const teacher = halaqah ? data.teachers.find((t) => t.id === halaqah.teacherId) : undefined;
  const targets = data.targets.filter((t) => t.studentId === student.id);
  const recentZiyadah = data.memorizationRecords.filter((r) => r.studentId === student.id).slice(0, 6);
  const recentMurajaah = data.murajaahRecords.filter((m) => m.studentId === student.id).slice(0, 6);
  const exams = data.examRecords.filter((e) => e.studentId === student.id);
  const hasPublishedReport = data.reportCards.some(
    (rc) => rc.studentId === student.id && rc.approvalStatus === 'DITERBITKAN'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portal Perkembangan Santri"
        subtitle={`Pantauan hafalan ananda ${student.fullName} · ${student.className}`}
        actions={
          <Button variant="primary" size="sm" onClick={onOpenRapor}>
            <Download className="w-4 h-4" />
            <span>{hasPublishedReport ? 'Unduh Rapor Resmi' : 'Lihat Rapor'}</span>
          </Button>
        }
      />

      {data.students.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {data.students.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(s.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                s.id === student.id
                  ? 'bg-[#243B64] text-white border-[#243B64]'
                  : 'bg-white text-[#30343B] border-[#E5DFD3] hover:bg-[#F5F0E6]'
              }`}
            >
              {s.fullName}
            </button>
          ))}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#243B64] text-white rounded-xl p-5">
          <p className="text-xs text-[#E8D9B8]">Total Hafalan Terverifikasi</p>
          <p className="font-heading text-3xl font-semibold mt-2 tabular-nums">
            {progress.fractionalJuz.toFixed(2)} <span className="text-sm font-normal">Juz</span>
          </p>
          <p className="text-xs text-white/80 mt-2 tabular-nums">
            {progress.uniqueAyahs} ayat unik · {progress.totalCompletedJuz} juz tuntas 100%
          </p>
        </div>
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
          <p className="text-xs text-[#555B66]">Halaqah & Pembimbing</p>
          <p className="font-heading text-lg font-semibold text-[#1E2126] mt-2">
            {halaqah?.name ?? '-'}
          </p>
          <p className="text-xs text-[#555B66] mt-1">{teacher?.fullName ?? '-'}</p>
          <p className="text-[11px] text-[#8B6D34] mt-2">{halaqah?.scheduleSummary ?? ''}</p>
        </div>
        <div className="bg-[#FBF7EE] border border-[#E0CEAA] rounded-xl p-5">
          <p className="text-xs text-[#6F5626]">Target Hafalan</p>
          <p className="font-heading text-base font-semibold text-[#1E2126] mt-2">
            {student.targetDescription || 'Sesuai kurikulum kelas'}
          </p>
          <div className="mt-3 space-y-2">
            {targets.slice(0, 2).map((t) => {
              const ev = evaluateTargetProgress(t, data.memorizationRecords, student.id);
              return (
                <div key={t.id}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#555B66] truncate pr-2">{t.title}</span>
                    <span className="font-semibold text-[#6F5626] tabular-nums">{ev.percentage}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E8D9B8] overflow-hidden">
                    <div className="h-full bg-[#243B64]" style={{ width: `${ev.percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ziyadah & Murajaah */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#243B64] mb-3">
            <BookOpen className="w-4 h-4" />
            <h2 className="font-heading text-sm font-semibold">Riwayat Ziyadah Terbaru</h2>
          </div>
          {recentZiyadah.length === 0 ? (
            <p className="text-xs text-[#7C838F] py-4">Belum ada setoran ziyadah.</p>
          ) : (
            <div className="divide-y divide-[#F2F3F5]">
              {recentZiyadah.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#1E2126]">
                      {getSurahMeta(r.surahNumber)?.nameLatin} : {r.startAyah}–{r.endAyah}
                    </p>
                    <p className="text-[11px] text-[#7C838F]">
                      {formatShortDate(r.recordDate)} · {r.recommendation || 'Lanjutkan murajaah'}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#8B6D34] mb-3">
            <Repeat className="w-4 h-4" />
            <h2 className="font-heading text-sm font-semibold">Riwayat Murajaah Terbaru</h2>
          </div>
          {recentMurajaah.length === 0 ? (
            <p className="text-xs text-[#7C838F] py-4">Belum ada catatan murajaah.</p>
          ) : (
            <div className="divide-y divide-[#F2F3F5]">
              {recentMurajaah.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#1E2126]">
                      {getSurahMeta(m.surahNumber)?.nameLatin} : {m.startAyah}–{m.endAyah}
                    </p>
                    <p className="text-[11px] text-[#7C838F]">
                      {formatShortDate(m.recordDate)} · {m.notes || '-'}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Exams & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#243B64] mb-3">
            <Award className="w-4 h-4" />
            <h2 className="font-heading text-sm font-semibold">Hasil Ujian Hafalan</h2>
          </div>
          {exams.length === 0 ? (
            <p className="text-xs text-[#7C838F] py-4">Belum ada hasil ujian tercatat.</p>
          ) : (
            <div className="divide-y divide-[#F2F3F5]">
              {exams.map((ex) => (
                <div key={ex.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#1E2126]">{ex.materialTested}</p>
                    <p className="text-[11px] text-[#7C838F]">{ex.notes || formatShortDate(ex.gradedAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#243B64] tabular-nums">{ex.finalScore.toFixed(1)}</p>
                    <StatusBadge status={ex.passStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#8B6D34] mb-3">
            <Bell className="w-4 h-4" />
            <h2 className="font-heading text-sm font-semibold">Pemberitahuan Terbaru</h2>
          </div>
          {data.notifications.length === 0 ? (
            <p className="text-xs text-[#7C838F] py-4">Belum ada pemberitahuan baru.</p>
          ) : (
            <div className="divide-y divide-[#F2F3F5]">
              {data.notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="py-2.5 text-xs">
                  <p className="font-medium text-[#1E2126]">{n.title}</p>
                  <p className="text-[#555B66] mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
