import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Upload,
  Archive,
  Eye,
  Edit3,
  Download,
} from 'lucide-react';
import type { AppBootstrapPayload, Student } from '../types';
import { getSurahMeta } from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import {
  computeJuzProgress,
  csvCell,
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
} from './ui/Primitives';

export function StudentsView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterHalaqah, setFilterHalaqah] = useState('ALL');
  const [filterTeacher, setFilterTeacher] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    nis: '',
    fullName: '',
    gender: 'L' as 'L' | 'P',
    birthPlace: '',
    birthDate: '',
    className: 'Kelas 4A',
    parentName: '',
    parentWhatsapp: '',
    currentHalaqahId: '',
    targetDescription: 'Juz 30 (An-Naba\' s.d. An-Nas)',
  });

  const canEdit = data.user?.role === 'ADMIN';
  const halaqahMap = useMemo(() => new Map(data.halaqahs.map((h) => [h.id, h])), [data.halaqahs]);
  const teacherMap = useMemo(() => new Map(data.teachers.map((t) => [t.id, t])), [data.teachers]);

  const classOptions = useMemo(
    () => Array.from(new Set(data.students.map((s) => s.className))).sort(),
    [data.students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((s) => {
      if (!showArchived && s.isArchived) return false;
      if (showArchived && !s.isArchived) return false;
      if (q && !s.fullName.toLowerCase().includes(q) && !s.nis.toLowerCase().includes(q)) return false;
      if (filterClass !== 'ALL' && s.className !== filterClass) return false;
      if (filterHalaqah !== 'ALL' && s.currentHalaqahId !== filterHalaqah) return false;
      if (filterTeacher !== 'ALL') {
        const h = s.currentHalaqahId ? halaqahMap.get(s.currentHalaqahId) : undefined;
        if (!h || h.teacherId !== filterTeacher) return false;
      }
      return true;
    });
  }, [data.students, search, filterClass, filterHalaqah, filterTeacher, showArchived, halaqahMap]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nis: '',
      fullName: '',
      gender: 'L',
      birthPlace: '',
      birthDate: '',
      className: 'Kelas 4A',
      parentName: '',
      parentWhatsapp: '',
      currentHalaqahId: data.halaqahs[0]?.id ?? '',
      targetDescription: 'Juz 30 (An-Naba\' s.d. An-Nas)',
    });
    setFormOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      nis: s.nis,
      fullName: s.fullName,
      gender: s.gender,
      birthPlace: s.birthPlace ?? '',
      birthDate: s.birthDate ?? '',
      className: s.className,
      parentName: s.parentName,
      parentWhatsapp: s.parentWhatsapp,
      currentHalaqahId: s.currentHalaqahId ?? '',
      targetDescription: s.targetDescription,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/students/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...form,
            currentHalaqahId: form.currentHalaqahId || null,
          }),
        });
        onToast('success', 'Data santri berhasil diperbarui.');
      } else {
        await apiRequest('/students', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            currentHalaqahId: form.currentHalaqahId || null,
          }),
        });
        onToast('success', 'Santri baru berhasil ditambahkan.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan data santri.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (s: Student) => {
    try {
      await apiRequest(`/students/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isArchived: !s.isArchived }),
      });
      onToast('info', s.isArchived ? 'Santri dipulihkan ke aktif.' : 'Santri diarsipkan. Riwayat hafalan tetap tersimpan.');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal mengubah status arsip.');
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        onToast('error', 'File CSV minimal berisi header dan 1 baris data santri.');
        return;
      }
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        return {
          nis: cols[0] ?? '',
          fullName: cols[1] ?? '',
          gender: (cols[2]?.toUpperCase() === 'P' ? 'P' : 'L') as 'L' | 'P',
          className: cols[3] ?? 'Kelas 1A',
          parentName: cols[4] ?? '-',
          parentWhatsapp: cols[5] ?? '-',
          targetDescription: cols[6] ?? '',
        };
      }).filter((r) => r.nis && r.fullName);

      const res = await apiRequest<{ imported: number; skipped: number }>('/students/import-csv', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      onToast('success', `Import CSV selesai: ${res.imported} santri masuk, ${res.skipped} dilewati (duplikat NIS).`);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal mengimpor CSV.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleExportCsv = () => {
    const header = ['NIS', 'Nama Lengkap', 'L/P', 'Kelas', 'Halaqah', 'Orang Tua', 'WhatsApp', 'Target', 'Ayat Unik Lulus', 'Total Juz'];
    const rows = filtered.map((s) => {
      const hName = s.currentHalaqahId ? halaqahMap.get(s.currentHalaqahId)?.name ?? '-' : '-';
      const prog = computeJuzProgress(data.memorizationRecords, s.id);
      return [
        s.nis,
        s.fullName,
        s.gender,
        s.className,
        hName,
        s.parentName,
        s.parentWhatsapp,
        s.targetDescription,
        prog.uniqueAyahs,
        prog.fractionalJuz,
      ].map(csvCell).join(',');
    });
    const csv = `\uFEFF${header.map(csvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data-santri-simtahfidz-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const detailProgress = detailStudent
    ? computeJuzProgress(data.memorizationRecords, detailStudent.id)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Data Santri"
        subtitle="Pengelolaan identitas santri, penempatan halaqah, dan riwayat perjalanan hafalan yang terjaga permanen"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </Button>
            {canEdit && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleCsvImport}
                />
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="w-4 h-4" />
                  <span>Import CSV</span>
                </Button>
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="w-4 h-4" />
                  <span>Tambah Santri</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[#7C838F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama atau NIS santri..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#D9D3C7] pl-9 pr-3 py-2 text-sm text-[#30343B] focus:border-[#243B64] focus:outline-none min-h-[40px]"
          />
        </div>
        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="rounded-lg border border-[#D9D3C7] px-3 py-2 text-sm bg-white min-h-[40px]"
        >
          <option value="ALL">Semua Kelas</option>
          {classOptions.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={filterHalaqah}
          onChange={(e) => setFilterHalaqah(e.target.value)}
          className="rounded-lg border border-[#D9D3C7] px-3 py-2 text-sm bg-white min-h-[40px]"
        >
          <option value="ALL">Semua Halaqah</option>
          {data.halaqahs.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </select>
        <select
          value={filterTeacher}
          onChange={(e) => setFilterTeacher(e.target.value)}
          className="rounded-lg border border-[#D9D3C7] px-3 py-2 text-sm bg-white min-h-[40px]"
        >
          <option value="ALL">Semua Pengajar</option>
          {data.teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.fullName}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-[#555B66]">
        <span>Menampilkan <strong className="text-[#1E2126] tabular-nums">{filtered.length}</strong> santri</span>
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className="text-[#243B64] font-medium hover:text-[#8B6D34] cursor-pointer"
        >
          {showArchived ? 'Tampilkan Santri Aktif' : 'Lihat Arsip Santri'}
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum Ada Data Santri Ditemukan"
          description="Sesuaikan kata kunci pencarian atau tambahkan data santri baru untuk memulai pencatatan hafalan."
          action={
            canEdit && !showArchived ? (
              <Button variant="primary" onClick={openCreate}>Tambah Santri Pertama</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs font-medium text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Santri</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Halaqah & Pembimbing</th>
                  <th className="px-4 py-3 text-right">Capaian</th>
                  <th className="px-4 py-3">Orang Tua / WA</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {filtered.map((s) => {
                  const halaqah = s.currentHalaqahId ? halaqahMap.get(s.currentHalaqahId) : undefined;
                  const teacher = halaqah ? teacherMap.get(halaqah.teacherId) : undefined;
                  const prog = computeJuzProgress(data.memorizationRecords, s.id);
                  return (
                    <tr key={s.id} className="hover:bg-[#FBF7EE]/55 transition-colors">
                      <td className="px-4 py-3 text-xs text-[#555B66] tabular-nums whitespace-nowrap">{s.nis}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#1E2126]">{s.fullName}</div>
                        <div className="text-[11px] text-[#7C838F]">{s.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</div>
                      </td>
                      <td className="px-4 py-3 text-[#30343B] whitespace-nowrap">{s.className}</td>
                      <td className="px-4 py-3">
                        <div className="text-[#30343B]">{halaqah?.name ?? 'Belum ditempatkan'}</div>
                        <div className="text-[11px] text-[#7C838F]">{teacher?.fullName ?? '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="font-semibold text-[#243B64] tabular-nums">{prog.fractionalJuz.toFixed(2)} Juz</div>
                        <div className="text-[11px] text-[#555B66] tabular-nums">{prog.uniqueAyahs} ayat unik</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[#30343B]">{s.parentName}</div>
                        <div className="text-[11px] text-[#7C838F] tabular-nums">{s.parentWhatsapp}</div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Lihat Profil Hafalan"
                            onClick={() => setDetailStudent(s)}
                            className="p-1.5 rounded-lg text-[#243B64] hover:bg-[#F2F5FA] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                title="Edit Santri"
                                onClick={() => openEdit(s)}
                                className="p-1.5 rounded-lg text-[#8B6D34] hover:bg-[#FBF7EE] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title={s.isArchived ? 'Pulihkan' : 'Arsipkan'}
                                onClick={() => handleArchive(s)}
                                className="p-1.5 rounded-lg text-[#555B66] hover:bg-[#F2F3F5] cursor-pointer"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        title={editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
        subtitle="Format CSV Import: NIS, Nama Lengkap, L/P, Kelas, Nama Orang Tua, WhatsApp, Target"
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="NIS"
              value={form.nis}
              onChange={(e) => setForm({ ...form, nis: e.target.value })}
              required
            />
            <Input
              label="Nama Lengkap"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <Select
              label="Jenis Kelamin"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </Select>
            <Input
              label="Kelas"
              placeholder="Contoh: Kelas 4A"
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              required
            />
            <Input
              label="Tempat Lahir"
              value={form.birthPlace}
              onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
            />
            <Input
              label="Tanggal Lahir"
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            />
            <Input
              label="Nama Orang Tua / Wali"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              required
            />
            <Input
              label="Nomor WhatsApp Orang Tua"
              value={form.parentWhatsapp}
              onChange={(e) => setForm({ ...form, parentWhatsapp: e.target.value })}
              required
            />
            <Select
              label="Halaqah Binaan"
              value={form.currentHalaqahId}
              onChange={(e) => setForm({ ...form, currentHalaqahId: e.target.value })}
            >
              <option value="">-- Belum Ditempatkan --</option>
              {data.halaqahs.filter((h) => h.status === 'AKTIF').map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </Select>
            <Input
              label="Target Hafalan"
              value={form.targetDescription}
              onChange={(e) => setForm({ ...form, targetDescription: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Data'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Student Full Profile Modal */}
      <Modal
        open={Boolean(detailStudent)}
        title={detailStudent?.fullName ?? 'Profil Santri'}
        subtitle={
          detailStudent
            ? `NIS ${detailStudent.nis} · ${detailStudent.className} · Orang Tua: ${detailStudent.parentName}`
            : ''
        }
        onClose={() => setDetailStudent(null)}
        maxWidth="max-w-4xl"
      >
        {detailStudent && detailProgress && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F5F0E6]/65 border border-[#E5DFD3]">
                <p className="text-[11px] text-[#555B66]">Total Hafalan Unik</p>
                <p className="font-heading text-xl font-semibold text-[#243B64] tabular-nums mt-1">
                  {detailProgress.uniqueAyahs} <span className="text-xs font-normal">ayat</span>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FBF7EE] border border-[#E0CEAA]">
                <p className="text-[11px] text-[#6F5626]">Capaian Ekuivalen</p>
                <p className="font-heading text-xl font-semibold text-[#6F5626] tabular-nums mt-1">
                  {detailProgress.fractionalJuz.toFixed(2)} <span className="text-xs font-normal">juz</span>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#E5DFD3]">
                <p className="text-[11px] text-[#555B66]">Juz Tuntas (100%)</p>
                <p className="font-heading text-xl font-semibold text-[#1E2126] tabular-nums mt-1">
                  {detailProgress.totalCompletedJuz}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#E5DFD3]">
                <p className="text-[11px] text-[#555B66]">Surah Dimulai/Tuntas</p>
                <p className="font-heading text-xl font-semibold text-[#1E2126] tabular-nums mt-1">
                  {detailProgress.memorizedSurahs.length}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-[#1E2126] mb-2.5">
                Daftar Surah yang Dihafalkan (Ayat Lulus Unik)
              </h3>
              {detailProgress.memorizedSurahs.length === 0 ? (
                <p className="text-xs text-[#7C838F]">Belum ada setoran hafalan berstatus lulus.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {detailProgress.memorizedSurahs.map((ms) => (
                    <div key={ms.surahNumber} className="p-3 rounded-lg border border-[#E5DFD3] bg-white">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#1E2126]">
                          {ms.surahNumber}. {ms.nameLatin}
                        </span>
                        <span className="font-arabic text-base text-[#243B64]">{ms.nameArabic}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFE9DC] overflow-hidden">
                        <div
                          className="h-full bg-[#243B64] rounded-full"
                          style={{ width: `${ms.percentage}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] text-[#555B66] tabular-nums">
                        <span>{ms.memorizedAyahs} / {ms.totalAyahs} ayat</span>
                        <span>{ms.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-[#1E2126] mb-2.5">
                Riwayat Perpindahan Halaqah
              </h3>
              <div className="space-y-1.5 text-xs text-[#555B66]">
                {(detailStudent.halaqahHistory ?? []).length === 0 ? (
                  <p>Belum ada catatan riwayat halaqah.</p>
                ) : (
                  detailStudent.halaqahHistory!.map((hh, i) => (
                    <div key={`${hh.halaqahId}-${i}`} className="flex justify-between py-1.5 border-b border-[#F2F3F5]">
                      <span className="text-[#1E2126] font-medium">{hh.halaqahName}</span>
                      <span className="tabular-nums">
                        {formatShortDate(hh.joinedAt)} – {hh.leftAt ? formatShortDate(hh.leftAt) : 'Sekarang'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-[#1E2126] mb-2.5">
                Riwayat Setoran Terakhir
              </h3>
              <div className="overflow-x-auto border border-[#E5DFD3] rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F0E6]/65 text-[#555B66]">
                    <tr>
                      <th className="px-3 py-2">Tanggal</th>
                      <th className="px-3 py-2">Surah & Ayat</th>
                      <th className="px-3 py-2">Jenis</th>
                      <th className="px-3 py-2 text-right">Ayat Baru</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F3F5]">
                    {data.memorizationRecords
                      .filter((r) => r.studentId === detailStudent.id)
                      .slice(0, 10)
                      .map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2 tabular-nums">{formatShortDate(r.recordDate)}</td>
                          <td className="px-3 py-2">
                            {getSurahMeta(r.surahNumber)?.nameLatin} : {r.startAyah}–{r.endAyah}
                          </td>
                          <td className="px-3 py-2">{r.setoranType.replace('_', ' ')}</td>
                          <td className="px-3 py-2 text-right tabular-nums">+{r.uniqueNewAyahs}</td>
                          <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
