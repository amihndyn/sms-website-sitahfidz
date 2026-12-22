import React, { useMemo, useState } from 'react';
import { Plus, Edit3, Users, Eye } from 'lucide-react';
import type { AppBootstrapPayload, Halaqah, Teacher } from '../types';
import { apiRequest } from '../utils/api';
import { computeJuzProgress } from '../utils/hafalanCalc';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from './ui/Primitives';

export function TeachersView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit = data.user?.role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    teacherCode: '',
    fullName: '',
    gender: 'L' as 'L' | 'P',
    whatsappNumber: '',
    email: '',
    position: 'Pengajar Tahfidz',
    specialization: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      teacherCode: '',
      fullName: '',
      gender: 'L',
      whatsappNumber: '',
      email: '',
      position: 'Pengajar Tahfidz',
      specialization: '',
    });
    setOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setForm({
      teacherCode: t.teacherCode,
      fullName: t.fullName,
      gender: t.gender,
      whatsappNumber: t.whatsappNumber,
      email: t.email ?? '',
      position: t.position,
      specialization: t.specialization ?? '',
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/teachers/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onToast('success', 'Profil pengajar diperbarui.');
      } else {
        await apiRequest('/teachers', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onToast('success', 'Pengajar baru ditambahkan.');
      }
      setOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan data pengajar.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (t: Teacher) => {
    try {
      await apiRequest(`/teachers/${t.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !t.isActive }),
      });
      onToast('info', `Status ${t.fullName} diubah.`);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal mengubah status.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengajar (Ustadz / Ustadzah)"
        subtitle="Daftar pembimbing halaqah, beban binaan, dan rekap aktivitas pencatatan setoran"
        actions={
          canEdit ? (
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              <span>Tambah Pengajar</span>
            </Button>
          ) : undefined
        }
      />

      {data.teachers.length === 0 ? (
        <EmptyState
          title="Belum Ada Data Pengajar"
          description="Tambahkan ustadz dan ustadzah pembimbing tahfidz untuk mengelola halaqah dan pencatatan setoran."
          action={
            canEdit ? <Button variant="primary" onClick={openCreate}>Tambah Pengajar Pertama</Button> : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.teachers.map((t) => {
            const guidedHalaqahs = data.halaqahs.filter((h) => h.teacherId === t.id);
            const hIds = new Set(guidedHalaqahs.map((h) => h.id));
            const guidedStudents = data.students.filter(
              (s) => !s.isArchived && s.currentHalaqahId && hIds.has(s.currentHalaqahId)
            ).length;
            const recordedSetoran = data.memorizationRecords.filter((r) => r.teacherId === t.id).length;

            return (
              <div key={t.id} className="bg-white border border-[#E5DFD3] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-[#8B6D34] tabular-nums">{t.teacherCode}</p>
                      <h3 className="font-heading text-base font-semibold text-[#1E2126] mt-0.5">
                        {t.fullName}
                      </h3>
                      <p className="text-xs text-[#555B66]">{t.position}</p>
                    </div>
                    <StatusBadge status={t.isActive ? 'AKTIF' : 'ARSIP'} label={t.isActive ? 'Aktif' : 'Nonaktif'} />
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#EFE9DC] grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="font-heading text-lg font-semibold text-[#243B64] tabular-nums">{guidedHalaqahs.length}</p>
                      <p className="text-[10px] text-[#555B66]">Halaqah</p>
                    </div>
                    <div>
                      <p className="font-heading text-lg font-semibold text-[#243B64] tabular-nums">{guidedStudents}</p>
                      <p className="text-[10px] text-[#555B66]">Santri</p>
                    </div>
                    <div>
                      <p className="font-heading text-lg font-semibold text-[#8B6D34] tabular-nums">{recordedSetoran}</p>
                      <p className="text-[10px] text-[#555B66]">Setoran</p>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-[#555B66] space-y-1">
                    <p>WhatsApp: <span className="text-[#1E2126] tabular-nums">{t.whatsappNumber}</span></p>
                    {t.specialization && <p>Bidang: <span className="text-[#1E2126]">{t.specialization}</span></p>}
                  </div>
                </div>
                {canEdit && (
                  <div className="mt-4 pt-3 border-t border-[#EFE9DC] flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(t)}>
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(t)}>
                      {t.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? 'Edit Profil Pengajar' : 'Tambah Pengajar Baru'}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="ID / Kode Pengajar" placeholder="UST-001" value={form.teacherCode} onChange={(e) => setForm({ ...form, teacherCode: e.target.value })} required />
            <Input label="Nama Lengkap" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            <Select label="Jenis Kelamin" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </Select>
            <Input label="Nomor WhatsApp" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Jabatan" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} required />
          </div>
          <Input label="Keahlian / Tanggung Jawab" placeholder="Contoh: Tahsin, Tajwid, Juz 29–30" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function HalaqahView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit = data.user?.role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Halaqah | null>(null);
  const [detail, setDetail] = useState<Halaqah | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    teacherId: '',
    classLabel: '',
    scheduleSummary: '',
    targetDescription: '',
  });

  const teacherMap = useMemo(() => new Map(data.teachers.map((t) => [t.id, t])), [data.teachers]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      teacherId: data.teachers[0]?.id ?? '',
      classLabel: 'Kelas 4–5',
      scheduleSummary: 'Senin, Rabu, Jumat · 07.15–08.30',
      targetDescription: 'Juz 30',
    });
    setOpen(true);
  };

  const openEdit = (h: Halaqah) => {
    setEditing(h);
    setForm({
      code: h.code,
      name: h.name,
      teacherId: h.teacherId,
      classLabel: h.classLabel,
      scheduleSummary: h.scheduleSummary,
      targetDescription: h.targetDescription,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/halaqahs/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onToast('success', 'Data halaqah diperbarui.');
      } else {
        await apiRequest('/halaqahs', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onToast('success', 'Halaqah baru ditambahkan.');
      }
      setOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan halaqah.');
    } finally {
      setSaving(false);
    }
  };

  const detailMembers = detail
    ? data.students.filter((s) => !s.isArchived && s.currentHalaqahId === detail.id)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kelompok Halaqah"
        subtitle="Pengaturan pembimbing, jadwal pertemuan, target kelompok, dan ringkasan progres anggota"
        actions={
          canEdit ? (
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              <span>Tambah Halaqah</span>
            </Button>
          ) : undefined
        }
      />

      {data.halaqahs.length === 0 ? (
        <EmptyState
          title="Belum Ada Halaqah"
          description="Buat kelompok halaqah setelah menambahkan pengajar pembimbing."
          action={
            canEdit && data.teachers.length > 0 ? (
              <Button variant="primary" onClick={openCreate}>Tambah Halaqah Pertama</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.halaqahs.map((h) => {
            const members = data.students.filter((s) => !s.isArchived && s.currentHalaqahId === h.id);
            const totalAyahs = members.reduce(
              (acc, s) => acc + computeJuzProgress(data.memorizationRecords, s.id).uniqueAyahs,
              0
            );
            const teacher = teacherMap.get(h.teacherId);
            return (
              <div key={h.id} className="bg-white border border-[#E5DFD3] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#8B6D34]">{h.code} · {h.classLabel}</p>
                      <h3 className="font-heading text-lg font-semibold text-[#1E2126] mt-0.5">{h.name}</h3>
                      <p className="text-xs text-[#555B66] mt-1">Pembimbing: <span className="text-[#1E2126] font-medium">{teacher?.fullName ?? '-'}</span></p>
                    </div>
                    <StatusBadge status={h.status} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#F5F0E6]/65 text-xs">
                    <div>
                      <span className="text-[#555B66]">Anggota Aktif</span>
                      <p className="font-heading text-base font-semibold text-[#243B64] tabular-nums mt-0.5 flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        {members.length} Santri
                      </p>
                    </div>
                    <div>
                      <span className="text-[#555B66]">Total Ayat Unik Kelompok</span>
                      <p className="font-heading text-base font-semibold text-[#8B6D34] tabular-nums mt-0.5">
                        {totalAyahs} ayat
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#555B66] mt-3">Jadwal: {h.scheduleSummary}</p>
                  <p className="text-xs text-[#555B66] mt-1">Target: {h.targetDescription}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#EFE9DC] flex items-center justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setDetail(h)}>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail Anggota</span>
                  </Button>
                  {canEdit && (
                    <Button variant="ghost" size="sm" onClick={() => openEdit(h)}>
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={open} title={editing ? 'Edit Halaqah' : 'Tambah Halaqah'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Kode Halaqah" placeholder="HLQ-A1" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            <Input label="Nama Halaqah" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Select label="Pembimbing" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} required>
              <option value="">-- Pilih Pengajar --</option>
              {data.teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </Select>
            <Input label="Jenjang Kelas" value={form.classLabel} onChange={(e) => setForm({ ...form, classLabel: e.target.value })} required />
          </div>
          <Input label="Jadwal Pertemuan" value={form.scheduleSummary} onChange={(e) => setForm({ ...form, scheduleSummary: e.target.value })} required />
          <Input label="Target Hafalan Kelompok" value={form.targetDescription} onChange={(e) => setForm({ ...form, targetDescription: e.target.value })} required />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        title={detail?.name ?? 'Detail Halaqah'}
        subtitle={detail ? `${detail.code} · Pembimbing: ${teacherMap.get(detail.teacherId)?.fullName ?? '-'}` : ''}
        onClose={() => setDetail(null)}
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-4">
            {detailMembers.length === 0 ? (
              <p className="text-sm text-[#7C838F] py-6 text-center">Belum ada santri yang ditempatkan di halaqah ini.</p>
            ) : (
              <div className="overflow-x-auto border border-[#E5DFD3] rounded-lg">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F0E6]/65 text-xs text-[#555B66]">
                    <tr>
                      <th className="px-4 py-2.5">NIS</th>
                      <th className="px-4 py-2.5">Nama Santri</th>
                      <th className="px-4 py-2.5">Kelas</th>
                      <th className="px-4 py-2.5 text-right">Ayat Unik</th>
                      <th className="px-4 py-2.5 text-right">Juz</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F3F5]">
                    {detailMembers.map((m) => {
                      const p = computeJuzProgress(data.memorizationRecords, m.id);
                      return (
                        <tr key={m.id}>
                          <td className="px-4 py-2.5 text-xs text-[#555B66] tabular-nums">{m.nis}</td>
                          <td className="px-4 py-2.5 font-medium text-[#1E2126]">{m.fullName}</td>
                          <td className="px-4 py-2.5 text-[#555B66]">{m.className}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{p.uniqueAyahs}</td>
                          <td className="px-4 py-2.5 text-right font-semibold text-[#243B64] tabular-nums">{p.fractionalJuz.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
