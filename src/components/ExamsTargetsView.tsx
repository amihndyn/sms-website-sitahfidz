import React, { useMemo, useState } from 'react';
import { Plus, ClipboardCheck, Target } from 'lucide-react';
import type {
  AppBootstrapPayload,
  ExamType,
  TargetMethod,
  TargetPeriodType,
} from '../types';
import { QURAN_SURAHS } from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import { evaluateTargetProgress, formatShortDate } from '../utils/hafalanCalc';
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

export function ExamsView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canCreatePeriod = data.user?.role === 'ADMIN' || data.user?.role === 'KEPALA_SEKOLAH';
  const canGrade = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ' || data.user?.role === 'KEPALA_SEKOLAH';

  const [periodOpen, setPeriodOpen] = useState(false);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [saving, setSaving] = useState(false);

  const [pForm, setPForm] = useState({
    name: '',
    periodLabel: 'Semester Ganjil 2027/2028',
    examType: 'PER_JUZ' as ExamType,
    gradeLevel: 'Semua Kelas',
    halaqahId: '',
    material: 'Juz 30',
    examDate: new Date().toISOString().slice(0, 10),
  });

  const [gForm, setGForm] = useState({
    studentId: '',
    materialTested: 'Juz 30',
    readingResult: '',
    errorsFound: '',
    notes: '',
    kelancaran: 85,
    tajwid: 85,
    ketepatan: 85,
    passStatus: 'LULUS' as 'LULUS' | 'LULUS_BERSYARAT' | 'MENGULANG',
  });

  const studentMap = useMemo(() => new Map(data.students.map((s) => [s.id, s])), [data.students]);

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/exam-periods', {
        method: 'POST',
        body: JSON.stringify({ ...pForm, halaqahId: pForm.halaqahId || null }),
      });
      onToast('success', 'Jadwal ujian berhasil dibuat & ditambahkan ke kalender.');
      setPeriodOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal membuat ujian.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/exam-records', {
        method: 'POST',
        body: JSON.stringify({
          examPeriodId: selectedPeriodId,
          studentId: gForm.studentId,
          materialTested: gForm.materialTested,
          readingResult: gForm.readingResult,
          errorsFound: gForm.errorsFound,
          notes: gForm.notes,
          scores: {
            kelancaran: Number(gForm.kelancaran),
            tajwid: Number(gForm.tajwid),
            ketepatan: Number(gForm.ketepatan),
          },
          passStatus: gForm.passStatus,
        }),
      });
      onToast('success', 'Nilai ujian lisan berhasil disimpan.');
      setGradeOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan nilai ujian.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ujian Hafalan Lisan"
        subtitle="Pengelolaan periode ujian tahfidz, materi, jadwal, serta input nilai langsung oleh penguji"
        actions={
          canCreatePeriod ? (
            <Button variant="primary" size="sm" onClick={() => setPeriodOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Buat Jadwal Ujian</span>
            </Button>
          ) : undefined
        }
      />

      {data.examPeriods.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="w-6 h-6" />}
          title="Belum Ada Periode Ujian"
          description="Buat jadwal ujian per juz, sambung ayat, tebak nama surah, atau ujian akhir semester."
          action={
            canCreatePeriod ? <Button variant="primary" onClick={() => setPeriodOpen(true)}>Buat Ujian Pertama</Button> : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {data.examPeriods.map((ep) => {
            const recs = data.examRecords.filter((r) => r.examPeriodId === ep.id);
            return (
              <div key={ep.id} className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EFE9DC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-[#8B6D34]">
                      {ep.examType.replace(/_/g, ' ')} · {ep.periodLabel} · {formatShortDate(ep.examDate)}
                    </div>
                    <h3 className="font-heading text-base font-semibold text-[#1E2126] mt-0.5">{ep.name}</h3>
                    <p className="text-xs text-[#555B66]">Materi: {ep.material} · Peserta: {ep.gradeLevel || 'Umum'}</p>
                  </div>
                  {canGrade && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedPeriodId(ep.id);
                        setGForm((prev) => ({
                          ...prev,
                          studentId: data.students.find((s) => !s.isArchived)?.id ?? '',
                          materialTested: ep.material,
                        }));
                        setGradeOpen(true);
                      }}
                    >
                      Input Nilai Santri
                    </Button>
                  )}
                </div>
                {recs.length === 0 ? (
                  <p className="px-5 py-6 text-xs text-[#7C838F]">Belum ada nilai ujian santri yang diinput.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F5F0E6]/55 text-xs text-[#555B66]">
                        <tr>
                          <th className="px-5 py-2.5">Santri</th>
                          <th className="px-5 py-2.5">Materi Diuji</th>
                          <th className="px-5 py-2.5 text-right">Nilai Akhir</th>
                          <th className="px-5 py-2.5">Status</th>
                          <th className="px-5 py-2.5">Catatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2F3F5]">
                        {recs.map((r) => (
                          <tr key={r.id}>
                            <td className="px-5 py-2.5 font-medium text-[#1E2126]">{studentMap.get(r.studentId)?.fullName ?? '-'}</td>
                            <td className="px-5 py-2.5 text-[#555B66]">{r.materialTested}</td>
                            <td className="px-5 py-2.5 text-right font-semibold text-[#243B64] tabular-nums">{r.finalScore.toFixed(1)}</td>
                            <td className="px-5 py-2.5"><StatusBadge status={r.passStatus} /></td>
                            <td className="px-5 py-2.5 text-xs text-[#555B66]">{r.notes || r.errorsFound || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={periodOpen} title="Buat Jadwal Ujian Tahfidz" onClose={() => setPeriodOpen(false)}>
        <form onSubmit={handleSavePeriod} className="space-y-4">
          <Input label="Nama Ujian" placeholder="Contoh: Ujian Akhir Semester Juz 30" value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Jenis Ujian" value={pForm.examType} onChange={(e) => setPForm({ ...pForm, examType: e.target.value as ExamType })}>
              <option value="HAFALAN_BARU">Ujian Hafalan Baru</option>
              <option value="MURAJAAH">Ujian Murajaah</option>
              <option value="PER_JUZ">Ujian per Juz</option>
              <option value="SAMBUNG_AYAT">Ujian Sambung Ayat</option>
              <option value="TEBAK_SURAH">Ujian Tebak Nama Surah</option>
              <option value="KELANCARAN">Ujian Kelancaran</option>
              <option value="AKHIR_SEMESTER">Ujian Akhir Semester</option>
            </Select>
            <Input label="Tanggal Ujian" type="date" value={pForm.examDate} onChange={(e) => setPForm({ ...pForm, examDate: e.target.value })} required />
            <Input label="Jenjang / Kelas" value={pForm.gradeLevel} onChange={(e) => setPForm({ ...pForm, gradeLevel: e.target.value })} />
            <Input label="Periode" value={pForm.periodLabel} onChange={(e) => setPForm({ ...pForm, periodLabel: e.target.value })} required />
          </div>
          <Input label="Materi Ujian" value={pForm.material} onChange={(e) => setPForm({ ...pForm, material: e.target.value })} required />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setPeriodOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Ujian'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={gradeOpen} title="Input Nilai Ujian Lisan" onClose={() => setGradeOpen(false)}>
        <form onSubmit={handleSaveGrade} className="space-y-4">
          <Select label="Santri" value={gForm.studentId} onChange={(e) => setGForm({ ...gForm, studentId: e.target.value })} required>
            <option value="">-- Pilih Santri --</option>
            {data.students.filter((s) => !s.isArchived).map((s) => (
              <option key={s.id} value={s.id}>{s.fullName}</option>
            ))}
          </Select>
          <Input label="Materi yang Diuji" value={gForm.materialTested} onChange={(e) => setGForm({ ...gForm, materialTested: e.target.value })} required />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Kelancaran (0–100)" type="number" min={0} max={100} value={gForm.kelancaran} onChange={(e) => setGForm({ ...gForm, kelancaran: Number(e.target.value) })} />
            <Input label="Tajwid (0–100)" type="number" min={0} max={100} value={gForm.tajwid} onChange={(e) => setGForm({ ...gForm, tajwid: Number(e.target.value) })} />
            <Input label="Ketepatan (0–100)" type="number" min={0} max={100} value={gForm.ketepatan} onChange={(e) => setGForm({ ...gForm, ketepatan: Number(e.target.value) })} />
          </div>
          <Select label="Status Kelulusan" value={gForm.passStatus} onChange={(e) => setGForm({ ...gForm, passStatus: e.target.value as 'LULUS' | 'LULUS_BERSYARAT' | 'MENGULANG' })}>
            <option value="LULUS">Lulus</option>
            <option value="LULUS_BERSYARAT">Lulus Bersyarat</option>
            <option value="MENGULANG">Mengulang</option>
          </Select>
          <Textarea label="Temuan Kesalahan / Catatan Penguji" value={gForm.notes} onChange={(e) => setGForm({ ...gForm, notes: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setGradeOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Nilai'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TargetsView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canCreate = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ';
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    periodType: 'SEMESTER' as TargetPeriodType,
    title: 'Target Juz 30 (An-Naba\' s.d. An-Nas)',
    targetMethod: 'JUZ' as TargetMethod,
    targetJuzNumber: 30,
    startSurah: 78,
    startAyah: 1,
    endSurah: 114,
    endAyah: 6,
    targetValue: 564,
    dueDate: '2027-12-15',
  });

  const studentMap = useMemo(() => new Map(data.students.map((s) => [s.id, s])), [data.students]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/targets', {
        method: 'POST',
        body: JSON.stringify({
          scope: 'SANTRI',
          studentId: form.studentId,
          periodType: form.periodType,
          title: form.title,
          targetMethod: form.targetMethod,
          targetJuzNumber: form.targetMethod === 'JUZ' ? form.targetJuzNumber : null,
          startSurah: form.targetMethod === 'RENTANG_SURAH' ? form.startSurah : null,
          startAyah: form.targetMethod === 'RENTANG_SURAH' ? form.startAyah : null,
          endSurah: form.targetMethod === 'RENTANG_SURAH' ? form.endSurah : null,
          endAyah: form.targetMethod === 'RENTANG_SURAH' ? form.endAyah : null,
          targetValue: Math.max(1, form.targetValue),
          dueDate: form.dueDate || null,
        }),
      });
      onToast('success', 'Target hafalan santri berhasil ditetapkan.');
      setOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menetapkan target.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Target & Pencapaian Hafalan"
        subtitle="Konfigurasi target terukur berdasarkan juz, rentang surah, halaman, atau jumlah ayat"
        actions={
          canCreate ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setForm((p) => ({ ...p, studentId: data.students.find((s) => !s.isArchived)?.id ?? '' }));
                setOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Tetapkan Target</span>
            </Button>
          ) : undefined
        }
      />

      {data.targets.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title="Belum Ada Target Hafalan"
          description="Tetapkan target harian, semester, atau per juz agar sistem dapat menghitung persentase pencapaian secara akurat."
          action={
            canCreate && data.students.length > 0 ? (
              <Button variant="primary" onClick={() => setOpen(true)}>Buat Target Pertama</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.targets.map((tgt) => {
            const s = tgt.studentId ? studentMap.get(tgt.studentId) : undefined;
            const ev = tgt.studentId
              ? evaluateTargetProgress(tgt, data.memorizationRecords, tgt.studentId)
              : null;
            return (
              <div key={tgt.id} className="bg-white border border-[#E5DFD3] rounded-xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#8B6D34] font-medium">
                      {tgt.periodType} · {tgt.targetMethod.replace('_', ' ')}
                    </p>
                    <h3 className="font-heading text-base font-semibold text-[#1E2126] mt-0.5">{tgt.title}</h3>
                    <p className="text-xs text-[#555B66] mt-0.5">Santri: <span className="text-[#1E2126] font-medium">{s?.fullName ?? 'Kelompok'}</span></p>
                  </div>
                  {ev && <StatusBadge status={ev.status} />}
                </div>
                {ev && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                      <span className="text-[#555B66]">Realisasi: <strong className="text-[#1E2126]">{ev.realized} / {ev.required} {ev.unitLabel}</strong></span>
                      <span className="font-semibold text-[#243B64]">{ev.percentage}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFE9DC] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${ev.percentage >= 100 ? 'bg-[#C6A66B]' : 'bg-[#243B64]'}`}
                        style={{ width: `${ev.percentage}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-[#7C838F] tabular-nums">
                      <span>Sisa target: {ev.remaining} {ev.unitLabel}</span>
                      <span>Tenggat: {formatShortDate(tgt.dueDate)}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={open} title="Tetapkan Target Hafalan Santri" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Santri" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required>
            <option value="">-- Pilih Santri --</option>
            {data.students.filter((s) => !s.isArchived).map((s) => (
              <option key={s.id} value={s.id}>{s.fullName}</option>
            ))}
          </Select>
          <Input label="Judul Target" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Periode Target" value={form.periodType} onChange={(e) => setForm({ ...form, periodType: e.target.value as TargetPeriodType })}>
              <option value="HARIAN">Harian</option>
              <option value="MINGGUAN">Mingguan</option>
              <option value="BULANAN">Bulanan</option>
              <option value="SEMESTER">Semester</option>
              <option value="TAHUNAN">Tahunan</option>
              <option value="JUZ">Per Juz</option>
            </Select>
            <Select label="Metode Perhitungan" value={form.targetMethod} onChange={(e) => setForm({ ...form, targetMethod: e.target.value as TargetMethod })}>
              <option value="JUZ">Berdasarkan Juz (1–30)</option>
              <option value="RENTANG_SURAH">Berdasarkan Rentang Surah</option>
              <option value="AYAT">Jumlah Ayat Unik</option>
              <option value="HALAMAN">Jumlah Halaman Mushaf</option>
            </Select>
          </div>
          {form.targetMethod === 'JUZ' && (
            <Select label="Pilih Juz" value={form.targetJuzNumber} onChange={(e) => setForm({ ...form, targetJuzNumber: Number(e.target.value) })}>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                <option key={j} value={j}>Juz {j}</option>
              ))}
            </Select>
          )}
          {form.targetMethod === 'RENTANG_SURAH' && (
            <div className="grid grid-cols-2 gap-3">
              <Select label="Surah Awal" value={form.startSurah} onChange={(e) => setForm({ ...form, startSurah: Number(e.target.value) })}>
                {QURAN_SURAHS.map((s) => <option key={s.surahNumber} value={s.surahNumber}>{s.surahNumber}. {s.nameLatin}</option>)}
              </Select>
              <Input label="Ayat Awal" type="number" min={1} value={form.startAyah} onChange={(e) => setForm({ ...form, startAyah: Number(e.target.value) })} />
              <Select label="Surah Akhir" value={form.endSurah} onChange={(e) => setForm({ ...form, endSurah: Number(e.target.value) })}>
                {QURAN_SURAHS.map((s) => <option key={s.surahNumber} value={s.surahNumber}>{s.surahNumber}. {s.nameLatin}</option>)}
              </Select>
              <Input label="Ayat Akhir" type="number" min={1} value={form.endAyah} onChange={(e) => setForm({ ...form, endAyah: Number(e.target.value) })} />
            </div>
          )}
          {(form.targetMethod === 'AYAT' || form.targetMethod === 'HALAMAN') && (
            <Input label={`Target Jumlah (${form.targetMethod === 'AYAT' ? 'Ayat' : 'Halaman'})`} type="number" min={1} value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })} />
          )}
          <Input label="Batas Waktu (Opsional)" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Target'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
