import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AppBootstrapPayload } from '../types';
import {
  computeJuzProgress,
  csvCell,
  evaluateTargetProgress,
} from '../utils/hafalanCalc';
import { Button, PageHeader } from './ui/Primitives';

export function ReportsView({ data }: { data: AppBootstrapPayload }) {
  const [tab, setTab] = useState<'SEKOLAH' | 'HALAQAH' | 'PENGAJAR' | 'INDIVIDU'>('SEKOLAH');

  const activeStudents = useMemo(
    () => data.students.filter((s) => !s.isArchived),
    [data.students]
  );

  const halaqahRows = useMemo(() => {
    return data.halaqahs.map((h) => {
      const members = activeStudents.filter((s) => s.currentHalaqahId === h.id);
      const memberIds = new Set(members.map((m) => m.id));
      const totalUnique = members.reduce(
        (sum, m) => sum + computeJuzProgress(data.memorizationRecords, m.id).uniqueAyahs,
        0
      );
      const setoranCount = data.memorizationRecords.filter((r) => r.halaqahId === h.id).length;
      const murajaahCount = data.murajaahRecords.filter((m) => m.halaqahId === h.id).length;
      const att = data.attendances.filter((a) => a.halaqahId === h.id && memberIds.has(a.studentId));
      const present = att.filter((a) => a.status === 'HADIR' || a.status === 'TERLAMBAT').length;
      const attPct = att.length > 0 ? Math.round((present / att.length) * 100) : 0;
      return {
        code: h.code,
        name: h.name,
        members: members.length,
        totalUnique,
        avgUnique: members.length ? Math.round(totalUnique / members.length) : 0,
        setoranCount,
        murajaahCount,
        attPct,
      };
    });
  }, [activeStudents, data.halaqahs, data.memorizationRecords, data.murajaahRecords, data.attendances]);

  const teacherRows = useMemo(() => {
    return data.teachers.map((t) => {
      const guidedHalaqahs = data.halaqahs.filter((h) => h.teacherId === t.id);
      const hIds = new Set(guidedHalaqahs.map((h) => h.id));
      const guidedStudents = activeStudents.filter(
        (s) => s.currentHalaqahId && hIds.has(s.currentHalaqahId)
      ).length;
      const setoran = data.memorizationRecords.filter((r) => r.teacherId === t.id).length;
      const murajaah = data.murajaahRecords.filter((m) => m.teacherId === t.id).length;
      return {
        code: t.teacherCode,
        name: t.fullName,
        position: t.position,
        halaqahs: guidedHalaqahs.length,
        students: guidedStudents,
        setoran,
        murajaah,
      };
    });
  }, [activeStudents, data.teachers, data.halaqahs, data.memorizationRecords, data.murajaahRecords]);

  const individualRows = useMemo(() => {
    return activeStudents.map((s) => {
      const prog = computeJuzProgress(data.memorizationRecords, s.id);
      const sTargets = data.targets.filter((t) => t.studentId === s.id);
      const metCount = sTargets.filter(
        (t) => evaluateTargetProgress(t, data.memorizationRecords, s.id).percentage >= 100
      ).length;
      return {
        nis: s.nis,
        name: s.fullName,
        className: s.className,
        uniqueAyahs: prog.uniqueAyahs,
        juz: prog.fractionalJuz,
        completedJuz: prog.totalCompletedJuz,
        murajaahCount: data.murajaahRecords.filter((m) => m.studentId === s.id).length,
        tasmiCount: data.tasmiSessions.filter((t) => t.studentId === s.id).length,
        targetsMet: `${metCount}/${sTargets.length}`,
      };
    });
  }, [activeStudents, data.memorizationRecords, data.murajaahRecords, data.tasmiSessions, data.targets]);

  const totalUniqueSchool = individualRows.reduce((sum, r) => sum + r.uniqueAyahs, 0);
  const avgJuzSchool = individualRows.length
    ? (individualRows.reduce((sum, r) => sum + r.juz, 0) / individualRows.length).toFixed(2)
    : '0.00';

  const exportCsv = () => {
    let header: string[] = [];
    let body: string[] = [];
    if (tab === 'HALAQAH') {
      header = ['Kode', 'Nama Halaqah', 'Santri', 'Total Ayat Unik', 'Rata-rata Ayat', 'Setoran', 'Murajaah', 'Kehadiran (%)'];
      body = halaqahRows.map((r) => [r.code, r.name, r.members, r.totalUnique, r.avgUnique, r.setoranCount, r.murajaahCount, r.attPct].map(csvCell).join(','));
    } else if (tab === 'PENGAJAR') {
      header = ['Kode', 'Pengajar', 'Jabatan', 'Halaqah', 'Santri', 'Setoran Dicatat', 'Murajaah Dicatat'];
      body = teacherRows.map((r) => [r.code, r.name, r.position, r.halaqahs, r.students, r.setoran, r.murajaah].map(csvCell).join(','));
    } else {
      header = ['NIS', 'Nama Santri', 'Kelas', 'Ayat Unik', 'Total Juz', 'Juz Tuntas', 'Frekuensi Murajaah', 'Tasmi', 'Target Tercapai'];
      body = individualRows.map((r) => [r.nis, r.name, r.className, r.uniqueAyahs, r.juz, r.completedJuz, r.murajaahCount, r.tasmiCount, r.targetsMet].map(csvCell).join(','));
    }
    const csv = `\uFEFF${header.map(csvCell).join(',')}\n${body.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-${tab.toLowerCase()}-simtahfidz.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Laporan & Statistik Terpadu"
          subtitle={`Rekap resmi ${data.settings.schoolName} Tahun Ajaran ${data.settings.academicYearLabel}`}
          actions={
            <>
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <Download className="w-4 h-4" />
                <span>Ekspor CSV / Excel</span>
              </Button>
              <Button variant="primary" size="sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4" />
                <span>Cetak / PDF</span>
              </Button>
            </>
          }
        />

        <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-[#E5DFD3] rounded-xl">
          {(
            [
              { id: 'SEKOLAH', label: 'Keseluruhan Sekolah' },
              { id: 'HALAQAH', label: 'Laporan Halaqah' },
              { id: 'PENGAJAR', label: 'Laporan Pengajar' },
              { id: 'INDIVIDU', label: 'Laporan Individu' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id ? 'bg-[#243B64] text-white' : 'text-[#555B66] hover:bg-[#F5F0E6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="print-sheet space-y-5">
        {tab === 'SEKOLAH' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryTile label="Total Santri Aktif" value={String(activeStudents.length)} />
            <SummaryTile label="Total Ayat Baru Terverifikasi" value={totalUniqueSchool.toLocaleString('id-ID')} />
            <SummaryTile label="Rata-rata Capaian Santri" value={`${avgJuzSchool} Juz`} />
            <SummaryTile label="Total Sesi Setoran & Murajaah" value={String(data.memorizationRecords.length + data.murajaahRecords.length)} />
          </div>
        )}

        {tab === 'HALAQAH' && (
          <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Halaqah</th>
                  <th className="px-4 py-3 text-right">Anggota</th>
                  <th className="px-4 py-3 text-right">Total Ayat Unik</th>
                  <th className="px-4 py-3 text-right">Rata-rata Ayat</th>
                  <th className="px-4 py-3 text-right">Setoran</th>
                  <th className="px-4 py-3 text-right">Murajaah</th>
                  <th className="px-4 py-3 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {halaqahRows.map((r) => (
                  <tr key={r.code}>
                    <td className="px-4 py-3 text-xs text-[#8B6D34] font-medium">{r.code}</td>
                    <td className="px-4 py-3 font-medium text-[#1E2126]">{r.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.members}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.totalUnique}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.avgUnique}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.setoranCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.murajaahCount}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">{r.attPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'PENGAJAR' && (
          <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nama Pengajar</th>
                  <th className="px-4 py-3">Jabatan</th>
                  <th className="px-4 py-3 text-right">Halaqah</th>
                  <th className="px-4 py-3 text-right">Santri</th>
                  <th className="px-4 py-3 text-right">Setoran</th>
                  <th className="px-4 py-3 text-right">Murajaah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {teacherRows.map((r) => (
                  <tr key={r.code}>
                    <td className="px-4 py-3 text-xs text-[#8B6D34]">{r.code}</td>
                    <td className="px-4 py-3 font-medium text-[#1E2126]">{r.name}</td>
                    <td className="px-4 py-3 text-[#555B66]">{r.position}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.halaqahs}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.students}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">{r.setoran}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.murajaah}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(tab === 'INDIVIDU' || tab === 'SEKOLAH') && (
          <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Santri</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3 text-right">Ayat Unik</th>
                  <th className="px-4 py-3 text-right">Capaian Juz</th>
                  <th className="px-4 py-3 text-right">Murajaah</th>
                  <th className="px-4 py-3 text-right">Tasmi&apos;</th>
                  <th className="px-4 py-3 text-right">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {individualRows.map((r) => (
                  <tr key={r.nis}>
                    <td className="px-4 py-3 text-xs text-[#555B66] tabular-nums">{r.nis}</td>
                    <td className="px-4 py-3 font-medium text-[#1E2126]">{r.name}</td>
                    <td className="px-4 py-3 text-[#555B66]">{r.className}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.uniqueAyahs}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">{r.juz.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.murajaahCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.tasmiCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.targetsMet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
      <p className="text-xs text-[#555B66]">{label}</p>
      <p className="font-heading text-2xl font-semibold text-[#243B64] mt-2 tabular-nums">{value}</p>
    </div>
  );
}
