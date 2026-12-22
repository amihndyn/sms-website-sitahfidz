import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Plus, Repeat, Award } from 'lucide-react';
import type {
  AppBootstrapPayload,
  MurajaahStatus,
  MurajaahType,
  TasmiStatus,
  TasmiType,
} from '../types';
import { QURAN_SURAHS, getSurahMeta } from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import { computeJuzProgress, formatShortDate } from '../utils/hafalanCalc';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from './ui/Primitives';

export function MurajaahView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canInput = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ';
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().slice(0, 10));
  const [murajaahType, setMurajaahType] = useState<MurajaahType>('HARIAN');
  const [surahNumber, setSurahNumber] = useState(78);
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(40);
  const [method, setMethod] = useState('Simakan Langsung');
  const [status, setStatus] = useState<MurajaahStatus>('LANCAR');
  const [scores, setScores] = useState<Record<string, number>>({
    kelancaran: 3,
    ketepatan_ayat: 3,
    tajwid: 3,
    makhraj: 3,
    kesinambungan: 3,
  });
  const [notes, setNotes] = useState('');

  const studentMap = useMemo(() => new Map(data.students.map((s) => [s.id, s])), [data.students]);
  const surahMeta = getSurahMeta(surahNumber) ?? QURAN_SURAHS[77];
  const indicators = data.assessmentCategories.filter((c) => c.scope === 'MURAJAAH' && c.isActive);

  // Murajaah consistency chart (counts per student)
  const consistencyData = useMemo(() => {
    return data.students
      .filter((s) => !s.isArchived)
      .slice(0, 8)
      .map((s) => ({
        name: s.fullName.split(' ')[0],
        sesi: data.murajaahRecords.filter((m) => m.studentId === s.id).length,
        ayat: data.murajaahRecords
          .filter((m) => m.studentId === s.id)
          .reduce((sum, m) => sum + m.ayahCount, 0),
      }));
  }, [data.students, data.murajaahRecords]);

  // Frequently reviewed vs memorized-but-unreviewed surahs
  const surahInsights = useMemo(() => {
    const freq = new Map<number, number>();
    for (const m of data.murajaahRecords) {
      freq.set(m.surahNumber, (freq.get(m.surahNumber) ?? 0) + 1);
    }
    const memorizedSet = new Set<number>();
    for (const s of data.students) {
      for (const ms of computeJuzProgress(data.memorizationRecords, s.id).memorizedSurahs) {
        memorizedSet.add(ms.surahNumber);
      }
    }
    const unreviewed = Array.from(memorizedSet)
      .filter((sn) => !freq.has(sn))
      .map((sn) => getSurahMeta(sn)?.nameLatin ?? `Surah ${sn}`);
    const topReviewed = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([sn, count]) => ({
        name: getSurahMeta(sn)?.nameLatin ?? `Surah ${sn}`,
        count,
      }));
    return { unreviewed, topReviewed };
  }, [data.murajaahRecords, data.memorizationRecords, data.students]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/murajaah', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          recordDate,
          murajaahType,
          surahNumber,
          startAyah,
          endAyah,
          method,
          scores,
          status,
          notes,
        }),
      });
      onToast('success', 'Kegiatan murajaah berhasil dicatat.');
      setOpen(false);
      setNotes('');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan murajaah.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kegiatan Murajaah"
        subtitle="Pemantauan pengulangan hafalan harian, mingguan, bulanan, juz, dan persiapan ujian"
        actions={
          canInput ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setStudentId(data.students.find((s) => !s.isArchived)?.id ?? '');
                setOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Catat Murajaah</span>
            </Button>
          ) : undefined
        }
      />

      {data.students.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-xl p-5">
            <h2 className="font-heading text-base font-semibold text-[#1E2126]">
              Konsistensi Murajaah Santri
            </h2>
            <p className="text-xs text-[#555B66] mb-3">
              Total ayat yang telah dimurajaah per santri
            </p>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={consistencyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#555B66', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#555B66', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5DFD3', fontSize: 12 }} />
                  <Bar dataKey="ayat" name="Ayat Dimurajaah" fill="#C6A66B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-heading text-sm font-semibold text-[#1E2126] mb-2">
                Surah Paling Sering Dimurajaah
              </h3>
              {surahInsights.topReviewed.length === 0 ? (
                <p className="text-xs text-[#7C838F]">Belum ada data murajaah.</p>
              ) : (
                <div className="space-y-1.5 text-xs">
                  {surahInsights.topReviewed.map((item) => (
                    <div key={item.name} className="flex justify-between py-1 border-b border-[#F2F3F5]">
                      <span className="text-[#1E2126]">{item.name}</span>
                      <span className="font-semibold text-[#243B64] tabular-nums">{item.count}×</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-heading text-sm font-semibold text-[#8A5011] mb-1.5">
                Hafalan Belum Dimurajaah
              </h3>
              <p className="text-xs text-[#555B66] leading-relaxed">
                {surahInsights.unreviewed.length === 0
                  ? 'Seluruh surah hafalan sudah pernah dimurajaah.'
                  : surahInsights.unreviewed.join(', ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {data.murajaahRecords.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-6 h-6" />}
          title="Belum Ada Catatan Murajaah"
          description="Catat kegiatan murajaah rutin untuk menjaga ketahanan dan kualitas hafalan santri."
          action={
            canInput && data.students.length > 0 ? (
              <Button variant="primary" onClick={() => setOpen(true)}>Catat Murajaah Pertama</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs font-medium text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Surah & Ayat</th>
                  <th className="px-4 py-3 text-right">Ayat</th>
                  <th className="px-4 py-3 text-right">Skor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {data.murajaahRecords.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FBF7EE]/55">
                    <td className="px-4 py-3 text-xs text-[#555B66] tabular-nums whitespace-nowrap">{formatShortDate(m.recordDate)}</td>
                    <td className="px-4 py-3 font-medium text-[#1E2126] whitespace-nowrap">{studentMap.get(m.studentId)?.fullName ?? '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#30343B] whitespace-nowrap">{m.murajaahType.replace('_', ' ')}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{getSurahMeta(m.surahNumber)?.nameLatin} : {m.startAyah}–{m.endAyah}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{m.ayahCount}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">{m.averageScore.toFixed(1)}</td>
                    <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                    <td className="px-4 py-3 text-xs text-[#555B66] max-w-[200px] truncate">{m.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={open} title="Input Kegiatan Murajaah" onClose={() => setOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Santri" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">-- Pilih Santri --</option>
              {data.students.filter((s) => !s.isArchived).map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </Select>
            <Input label="Tanggal" type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} required />
            <Select label="Jenis Murajaah" value={murajaahType} onChange={(e) => setMurajaahType(e.target.value as MurajaahType)}>
              <option value="HARIAN">Harian</option>
              <option value="MINGGUAN">Mingguan</option>
              <option value="BULANAN">Bulanan</option>
              <option value="JUZ">Per Juz</option>
              <option value="SELURUH_HAFALAN">Seluruh Hafalan</option>
              <option value="PERSIAPAN_UJIAN">Persiapan Ujian</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Surah"
              value={surahNumber}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSurahNumber(n);
                setStartAyah(1);
                setEndAyah(getSurahMeta(n)?.ayahCount ?? 1);
              }}
            >
              {QURAN_SURAHS.map((s) => (
                <option key={s.surahNumber} value={s.surahNumber}>{s.surahNumber}. {s.nameLatin}</option>
              ))}
            </Select>
            <Input label="Ayat Awal" type="number" min={1} max={surahMeta.ayahCount} value={startAyah} onChange={(e) => setStartAyah(Math.max(1, Number(e.target.value)))} />
            <Input label="Ayat Akhir" type="number" min={startAyah} max={surahMeta.ayahCount} value={endAyah} onChange={(e) => setEndAyah(Math.min(surahMeta.ayahCount, Number(e.target.value)))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Metode Murajaah" value={method} onChange={(e) => setMethod(e.target.value)} />
            <Select label="Status Murajaah" value={status} onChange={(e) => setStatus(e.target.value as MurajaahStatus)}>
              <option value="SANGAT_LANCAR">Sangat Lancar</option>
              <option value="LANCAR">Lancar</option>
              <option value="KURANG_LANCAR">Kurang Lancar</option>
              <option value="PERLU_PENGULANGAN">Perlu Pengulangan</option>
              <option value="BELUM_DISELESAIKAN">Belum Diselesaikan</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {indicators.map((ind) => (
              <div key={ind.id} className="p-2.5 rounded-lg border border-[#E5DFD3]">
                <div className="text-[11px] text-[#30343B] font-medium mb-1.5 flex justify-between">
                  <span>{ind.name}</span>
                  <span className="text-[#243B64] tabular-nums">{scores[ind.code] ?? 3}</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setScores((p) => ({ ...p, [ind.code]: v }))}
                      className={`flex-1 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        (scores[ind.code] ?? 3) === v ? 'bg-[#243B64] text-white' : 'bg-[#F2F3F5] text-[#555B66]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Textarea label="Catatan Pengajar" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TasmiView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canInput = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ';
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [tasmiType, setTasmiType] = useState<TasmiType>('PER_SURAH');
  const [materialLabel, setMaterialLabel] = useState('Surah Al-Mulk (1–30)');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [errorCount, setErrorCount] = useState(0);
  const [resultStatus, setResultStatus] = useState<TasmiStatus>('LULUS');
  const [scores, setScores] = useState<Record<string, number>>({
    kelancaran: 3,
    ketepatan_ayat: 3,
    tajwid: 3,
    makhraj: 3,
    fashahah: 3,
    kemandirian: 3,
  });
  const [examinerNotes, setExaminerNotes] = useState('');

  const studentMap = useMemo(() => new Map(data.students.map((s) => [s.id, s])), [data.students]);
  const teacherMap = useMemo(() => new Map(data.teachers.map((t) => [t.id, t])), [data.teachers]);
  const indicators = data.assessmentCategories.filter((c) => c.scope === 'TASMI' && c.isActive);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/tasmi', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          sessionDate,
          tasmiType,
          materialLabel,
          durationMinutes,
          errorCount,
          scores,
          resultStatus,
          examinerNotes,
        }),
      });
      onToast('success', 'Hasil tasmi\' berhasil disimpan.');
      setOpen(false);
      setExaminerNotes('');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan tasmi\'.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sesi Tasmi' Hafalan"
        subtitle="Dokumentasi ujian simakan hafalan berkesinambungan beserta jumlah kesalahan, durasi, dan penilaian penguji"
        actions={
          canInput ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setStudentId(data.students.find((s) => !s.isArchived)?.id ?? '');
                setOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Catat Tasmi&apos;</span>
            </Button>
          ) : undefined
        }
      />

      {data.tasmiSessions.length === 0 ? (
        <EmptyState
          icon={<Award className="w-6 h-6" />}
          title="Belum Ada Sesi Tasmi'"
          description="Catat hasil tasmi' per surah, per juz, atau target khusus untuk memverifikasi kemantapan hafalan santri."
          action={
            canInput && data.students.length > 0 ? (
              <Button variant="primary" onClick={() => setOpen(true)}>Catat Tasmi&apos; Pertama</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs font-medium text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Materi Tasmi&apos;</th>
                  <th className="px-4 py-3">Penguji</th>
                  <th className="px-4 py-3 text-right">Durasi</th>
                  <th className="px-4 py-3 text-right">Salah</th>
                  <th className="px-4 py-3 text-right">Skor</th>
                  <th className="px-4 py-3">Hasil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {data.tasmiSessions.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FBF7EE]/55">
                    <td className="px-4 py-3 text-xs text-[#555B66] tabular-nums whitespace-nowrap">{formatShortDate(t.sessionDate)}</td>
                    <td className="px-4 py-3 font-medium text-[#1E2126] whitespace-nowrap">{studentMap.get(t.studentId)?.fullName ?? '-'}</td>
                    <td className="px-4 py-3">
                      <div className="text-[#1E2126]">{t.materialLabel}</div>
                      <div className="text-[11px] text-[#7C838F]">{t.tasmiType.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="px-4 py-3 text-[#555B66] whitespace-nowrap">{teacherMap.get(t.examinerId)?.fullName ?? '-'}</td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{t.durationMinutes} mnt</td>
                    <td className="px-4 py-3 text-right tabular-nums">{t.errorCount}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">{t.averageScore.toFixed(1)}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.resultStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={open} title="Catat Penilaian Tasmi'" onClose={() => setOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Santri" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">-- Pilih Santri --</option>
              {data.students.filter((s) => !s.isArchived).map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </Select>
            <Input label="Tanggal Tasmi'" type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} required />
            <Select label="Jenis Tasmi'" value={tasmiType} onChange={(e) => setTasmiType(e.target.value as TasmiType)}>
              <option value="PER_SURAH">Tasmi&apos; per Surah</option>
              <option value="PER_JUZ">Tasmi&apos; per Juz</option>
              <option value="BEBERAPA_JUZ">Tasmi&apos; Beberapa Juz</option>
              <option value="TARGET_TERTENTU">Target Tertentu</option>
            </Select>
          </div>
          <Input label="Materi (Surah / Juz / Rentang Ayat)" value={materialLabel} onChange={(e) => setMaterialLabel(e.target.value)} required />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Durasi (Menit)" type="number" min={1} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} required />
            <Input label="Jumlah Kesalahan" type="number" min={0} value={errorCount} onChange={(e) => setErrorCount(Number(e.target.value))} required />
            <Select label="Hasil Penilaian" value={resultStatus} onChange={(e) => setResultStatus(e.target.value as TasmiStatus)}>
              <option value="LULUS">Lulus</option>
              <option value="LULUS_DENGAN_CATATAN">Lulus dengan Catatan</option>
              <option value="MENGULANG">Mengulang</option>
              <option value="BELUM_MEMENUHI_TARGET">Belum Memenuhi Target</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {indicators.map((ind) => (
              <div key={ind.id} className="p-2.5 rounded-lg border border-[#E5DFD3]">
                <div className="text-[11px] font-medium mb-1.5 flex justify-between">
                  <span>{ind.name}</span>
                  <span className="text-[#243B64] tabular-nums">{scores[ind.code] ?? 3}</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setScores((p) => ({ ...p, [ind.code]: v }))}
                      className={`flex-1 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        (scores[ind.code] ?? 3) === v ? 'bg-[#243B64] text-white' : 'bg-[#F2F3F5] text-[#555B66]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Textarea label="Catatan Penguji" value={examinerNotes} onChange={(e) => setExaminerNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Tasmi\''}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
