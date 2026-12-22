import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Trash2, AlertCircle } from 'lucide-react';
import type { AppBootstrapPayload, SetoranStatus, SetoranType } from '../types';
import { QURAN_SURAHS, getSurahMeta, resolveJuzForAyah } from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import {
  buildMemorizedMap,
  countUncoveredAyahs,
  formatShortDate,
} from '../utils/hafalanCalc';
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

export function ZiyadahView({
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
  const [filterStudent, setFilterStudent] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const indicators = useMemo(
    () => data.assessmentCategories.filter((c) => c.scope === 'ZIYADAH' && c.isActive),
    [data.assessmentCategories]
  );

  const [studentId, setStudentId] = useState('');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().slice(0, 10));
  const [setoranType, setSetoranType] = useState<SetoranType>('HAFALAN_BARU');
  const [surahNumber, setSurahNumber] = useState(78);
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(5);
  const [status, setStatus] = useState<SetoranStatus>('LULUS');
  const [scores, setScores] = useState<Record<string, number>>(() => ({
    kelancaran: 3,
    makhraj: 3,
    tajwid: 3,
    fashahah: 3,
    urutan: 3,
    kemandirian: 3,
  }));
  const [notesMistake, setNotesMistake] = useState('');
  const [notesTajwid, setNotesTajwid] = useState('');
  const [notesMakhraj, setNotesMakhraj] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [nextTarget, setNextTarget] = useState('');

  const surahMeta = getSurahMeta(surahNumber) ?? QURAN_SURAHS[0];
  const ayahCount = endAyah >= startAyah ? endAyah - startAyah + 1 : 0;
  const resolvedJuz = resolveJuzForAyah(surahNumber, startAyah);

  const previewNewAyahs = useMemo(() => {
    if (!studentId || setoranType !== 'HAFALAN_BARU' || status !== 'LULUS' || ayahCount <= 0) return 0;
    const map = buildMemorizedMap(data.memorizationRecords, studentId);
    return countUncoveredAyahs(map.get(surahNumber) ?? [], startAyah, endAyah);
  }, [studentId, setoranType, status, data.memorizationRecords, surahNumber, startAyah, endAyah, ayahCount]);

  const studentMap = useMemo(() => new Map(data.students.map((s) => [s.id, s])), [data.students]);
  const teacherMap = useMemo(() => new Map(data.teachers.map((t) => [t.id, t])), [data.teachers]);

  const filtered = useMemo(() => {
    return data.memorizationRecords.filter((r) => {
      if (filterStudent !== 'ALL' && r.studentId !== filterStudent) return false;
      if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
      return true;
    });
  }, [data.memorizationRecords, filterStudent, filterStatus]);

  const openModal = () => {
    const firstActive = data.students.find((s) => !s.isArchived);
    setStudentId(firstActive?.id ?? '');
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rec = await apiRequest<{ uniqueNewAyahs: number }>('/memorization', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          recordDate,
          setoranType,
          surahNumber,
          startAyah,
          endAyah,
          scores,
          status,
          notesMistake,
          notesTajwid,
          notesMakhraj,
          recommendation,
          nextTarget,
        }),
      });
      onToast(
        'success',
        `Setoran tersimpan. Tambahan ayat baru unik: +${rec.uniqueNewAyahs} ayat.`
      );
      setOpen(false);
      setNotesMistake('');
      setNotesTajwid('');
      setNotesMakhraj('');
      setRecommendation('');
      setNextTarget('');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan setoran.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/memorization/${id}`, { method: 'DELETE' });
      onToast('info', 'Catatan setoran dihapus.');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menghapus setoran.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Setoran Hafalan (Ziyadah)"
        subtitle="Pencatatan hafalan baru tervalidasi rentang surah — pengulangan ayat tidak dihitung ganda"
        actions={
          canInput ? (
            <Button variant="primary" size="sm" onClick={openModal}>
              <Plus className="w-4 h-4" />
              <span>Catat Setoran</span>
            </Button>
          ) : undefined
        }
      />

      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <select
          value={filterStudent}
          onChange={(e) => setFilterStudent(e.target.value)}
          className="rounded-lg border border-[#D9D3C7] px-3 py-2 text-sm bg-white min-h-[40px] flex-1"
        >
          <option value="ALL">Semua Santri</option>
          {data.students.map((s) => (
            <option key={s.id} value={s.id}>{s.fullName} ({s.className})</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-[#D9D3C7] px-3 py-2 text-sm bg-white min-h-[40px] sm:w-52"
        >
          <option value="ALL">Semua Status</option>
          <option value="LULUS">Lulus</option>
          <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
          <option value="MENGULANG">Mengulang</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="Belum Ada Catatan Setoran"
          description="Catat setoran ziyadah harian santri menggunakan pemilihan surah dan rentang ayat yang akurat."
          action={
            canInput && data.students.length > 0 ? (
              <Button variant="primary" onClick={openModal}>Input Setoran Pertama</Button>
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
                  <th className="px-4 py-3">Surah & Ayat</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3 text-right">Jml / Unik</th>
                  <th className="px-4 py-3 text-right">Skor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Catatan</th>
                  {data.user?.role === 'ADMIN' && <th className="px-4 py-3 text-right">Hapus</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {filtered.map((r) => {
                  const s = studentMap.get(r.studentId);
                  const t = teacherMap.get(r.teacherId);
                  const meta = getSurahMeta(r.surahNumber);
                  return (
                    <tr key={r.id} className="hover:bg-[#FBF7EE]/55 transition-colors">
                      <td className="px-4 py-3 text-xs text-[#555B66] whitespace-nowrap tabular-nums">
                        {formatShortDate(r.recordDate)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#1E2126]">{s?.fullName ?? '-'}</div>
                        <div className="text-[11px] text-[#7C838F]">{t?.fullName ?? '-'}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-[#1E2126] font-medium">
                          {meta?.nameLatin} : {r.startAyah}–{r.endAyah}
                        </div>
                        <div className="text-[11px] text-[#7C838F]">Juz {r.juzNumber}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#30343B] whitespace-nowrap">
                        {r.setoranType === 'HAFALAN_BARU' ? 'Hafalan Baru' : r.setoranType === 'PENGULANGAN' ? 'Pengulangan' : 'Perbaikan'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        <span className="text-[#30343B]">{r.ayahCount}</span>
                        <span className="text-[#8B6D34] font-semibold ml-1">(+{r.uniqueNewAyahs})</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#243B64] tabular-nums">
                        {r.averageScore.toFixed(1)}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-3 text-xs text-[#555B66] max-w-[220px] truncate">
                        {r.recommendation || r.notesTajwid || r.notesMistake || '-'}
                      </td>
                      {data.user?.role === 'ADMIN' && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(r.id)}
                            className="p-1.5 rounded-lg text-[#9B2C2C] hover:bg-[#FCEEEE] cursor-pointer"
                            title="Hapus setoran"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Input Setoran Modal */}
      <Modal
        open={open}
        title="Input Setoran Hafalan (Ziyadah)"
        subtitle="Untuk setoran lintas surah, simpan setiap rentang surah secara terpisah agar perhitungan ayat tetap presisi."
        onClose={() => setOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select label="Nama Santri" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">-- Pilih Santri --</option>
              {data.students.filter((s) => !s.isArchived).map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.className})</option>
              ))}
            </Select>
            <Input label="Tanggal Setoran" type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} required />
            <Select label="Jenis Setoran" value={setoranType} onChange={(e) => setSetoranType(e.target.value as SetoranType)}>
              <option value="HAFALAN_BARU">Hafalan Baru</option>
              <option value="PENGULANGAN">Pengulangan Setoran</option>
              <option value="PERBAIKAN">Perbaikan Hafalan</option>
            </Select>
          </div>

          {/* Quran Range Picker */}
          <div className="p-4 rounded-xl bg-[#F5F0E6]/65 border border-[#E5DFD3] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Surah"
                value={surahNumber}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSurahNumber(n);
                  setStartAyah(1);
                  const meta = getSurahMeta(n);
                  setEndAyah(Math.min(5, meta?.ayahCount ?? 1));
                }}
              >
                {QURAN_SURAHS.map((s) => (
                  <option key={s.surahNumber} value={s.surahNumber}>
                    {s.surahNumber}. {s.nameLatin} ({s.ayahCount} ayat)
                  </option>
                ))}
              </Select>
              <Input
                label="Ayat Awal"
                type="number"
                min={1}
                max={surahMeta.ayahCount}
                value={startAyah}
                onChange={(e) => setStartAyah(Math.max(1, Number(e.target.value)))}
                required
              />
              <Input
                label="Ayat Akhir"
                type="number"
                min={startAyah}
                max={surahMeta.ayahCount}
                value={endAyah}
                onChange={(e) => setEndAyah(Math.min(surahMeta.ayahCount, Number(e.target.value)))}
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-[#E5DFD3]">
              <div className="text-[#1E2126]">
                Hasil: <strong className="text-[#243B64]">{surahMeta.nameLatin} ayat {startAyah}–{endAyah}</strong>
                <span className="font-arabic text-lg text-[#243B64] ml-2 align-middle">{surahMeta.nameArabic}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-[#555B66]">Jumlah: <strong>{ayahCount} ayat</strong></span>
                <span className="text-[#555B66]">Juz: <strong>{resolvedJuz}</strong></span>
                <span className="text-[#8B6D34] font-semibold">Ayat Baru Unik: +{previewNewAyahs}</span>
              </div>
            </div>

            {setoranType === 'HAFALAN_BARU' && status === 'LULUS' && studentId && previewNewAyahs < ayahCount && (
              <div className="flex items-center gap-2 text-[11px] text-[#8A5011]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Sebagian ayat pada rentang ini sudah pernah lulus sebelumnya dan tidak akan dihitung ganda.</span>
              </div>
            )}
          </div>

          {/* Rubric Indicators */}
          <div>
            <p className="text-xs font-semibold text-[#1E2126] mb-2.5">
              Indikator Penilaian Hafalan (Skala 1–4)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {indicators.map((ind) => (
                <div key={ind.id} className="p-3 rounded-lg border border-[#E5DFD3] bg-white">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#30343B]">{ind.name}</span>
                    <span className="font-semibold text-[#243B64] tabular-nums">{scores[ind.code] ?? 3}/4</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setScores((prev) => ({ ...prev, [ind.code]: val }))}
                        className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          (scores[ind.code] ?? 3) === val
                            ? 'bg-[#243B64] text-white'
                            : 'bg-[#F2F3F5] text-[#555B66] hover:bg-[#E5DFD3]'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Status Kelulusan Setoran" value={status} onChange={(e) => setStatus(e.target.value as SetoranStatus)}>
              <option value="LULUS">Lulus</option>
              <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
              <option value="MENGULANG">Mengulang</option>
            </Select>
            <Input label="Target Setoran Berikutnya" placeholder="Contoh: An-Naba' ayat 6–10" value={nextTarget} onChange={(e) => setNextTarget(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Textarea label="Catatan Tajwid & Makhraj" value={notesTajwid} onChange={(e) => setNotesTajwid(e.target.value)} />
            <Textarea label="Kesalahan & Rekomendasi Pengajar" value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving || ayahCount <= 0}>
              {saving ? 'Menyimpan...' : 'Simpan Setoran'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
