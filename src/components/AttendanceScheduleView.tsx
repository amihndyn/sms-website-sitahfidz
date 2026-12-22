import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckSquare, Plus, Trash2 } from 'lucide-react';
import type {
  AppBootstrapPayload,
  AttendanceStatus,
  ScheduleEventType,
} from '../types';
import { apiRequest } from '../utils/api';
import { formatShortDate } from '../utils/hafalanCalc';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from './ui/Primitives';

export function AttendanceView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ';
  const [halaqahId, setHalaqahId] = useState(data.halaqahs[0]?.id ?? '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [draft, setDraft] = useState<Record<string, { status: AttendanceStatus; notes: string; correctionReason: string }>>({});
  const [saving, setSaving] = useState(false);

  const members = useMemo(
    () => data.students.filter((s) => !s.isArchived && s.currentHalaqahId === halaqahId),
    [data.students, halaqahId]
  );

  const getRow = (studentId: string) => {
    if (draft[studentId]) return draft[studentId];
    const existing = data.attendances.find(
      (a) => a.halaqahId === halaqahId && a.studentId === studentId && a.attendanceDate === date
    );
    return {
      status: existing?.status ?? ('HADIR' as AttendanceStatus),
      notes: existing?.notes ?? '',
      correctionReason: existing?.correctionReason ?? '',
    };
  };

  const handleSave = async () => {
    if (!halaqahId || members.length === 0) return;
    setSaving(true);
    try {
      await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          halaqahId,
          attendanceDate: date,
          entries: members.map((m) => {
            const row = getRow(m.id);
            return {
              studentId: m.id,
              status: row.status,
              notes: row.notes,
              correctionReason: row.correctionReason,
            };
          }),
        }),
      });
      onToast('success', 'Absensi halaqah berhasil disimpan.');
      setDraft({});
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan absensi.');
    } finally {
      setSaving(false);
    }
  };

  const monthPrefix = date.slice(0, 7);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi Halaqah"
        subtitle="Pencatatan kehadiran santri harian serta rekap persentase kehadiran bulanan"
        actions={
          canEdit && members.length > 0 ? (
            <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
              <CheckSquare className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Absensi'}</span>
            </Button>
          ) : undefined
        }
      />

      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Select label="Pilih Halaqah" value={halaqahId} onChange={(e) => { setHalaqahId(e.target.value); setDraft({}); }}>
          <option value="">-- Pilih Halaqah --</option>
          {data.halaqahs.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </Select>
        <Input label="Tanggal Pertemuan" type="date" value={date} onChange={(e) => { setDate(e.target.value); setDraft({}); }} />
      </div>

      {!halaqahId || members.length === 0 ? (
        <EmptyState
          title="Belum Ada Anggota Halaqah"
          description="Pilih halaqah yang memiliki santri aktif untuk mengambil absensi harian."
        />
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs font-medium text-[#555B66] border-b border-[#EFE9DC]">
                <tr>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Status Kehadiran</th>
                  <th className="px-4 py-3">Catatan / Alasan Koreksi</th>
                  <th className="px-4 py-3 text-right">Hadir Bulan Ini</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {members.map((m) => {
                  const row = getRow(m.id);
                  const monthRows = data.attendances.filter(
                    (a) => a.studentId === m.id && a.attendanceDate.startsWith(monthPrefix)
                  );
                  const presentCount = monthRows.filter(
                    (a) => a.status === 'HADIR' || a.status === 'TERLAMBAT'
                  ).length;
                  const pct = monthRows.length > 0 ? Math.round((presentCount / monthRows.length) * 100) : 0;

                  return (
                    <tr key={m.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#1E2126]">{m.fullName}</div>
                        <div className="text-[11px] text-[#7C838F]">{m.nis} · {m.className}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(['HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'ALPA'] as AttendanceStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={!canEdit}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  [m.id]: { ...row, status: st },
                                }))
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                row.status === st
                                  ? st === 'HADIR'
                                    ? 'bg-[#243B64] text-white'
                                    : st === 'ALPA'
                                      ? 'bg-[#9B2C2C] text-white'
                                      : 'bg-[#C6A66B] text-[#1E2126]'
                                  : 'bg-[#F2F3F5] text-[#555B66] hover:bg-[#E5DFD3]'
                              }`}
                            >
                              {st.charAt(0) + st.slice(1).toLowerCase()}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          disabled={!canEdit}
                          placeholder="Catatan opsional..."
                          value={row.notes}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              [m.id]: { ...row, notes: e.target.value },
                            }))
                          }
                          className="w-full min-w-[180px] rounded-md border border-[#D9D3C7] px-2.5 py-1.5 text-xs focus:border-[#243B64] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#243B64]">{monthRows.length > 0 ? `${pct}%` : '-'}</span>
                        <span className="text-[11px] text-[#7C838F] ml-1">({presentCount}/{monthRows.length})</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScheduleView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit = data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ' || data.user?.role === 'KEPALA_SEKOLAH';
  const [open, setOpen] = useState(false);
  const [filterType, setFilterType] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    eventType: 'HALAQAH' as ScheduleEventType,
    eventDate: new Date().toISOString().slice(0, 10),
    startTime: '07:15',
    endTime: '08:30',
    halaqahId: '',
    description: '',
  });

  const sorted = useMemo(() => {
    return data.schedules
      .filter((s) => filterType === 'ALL' || s.eventType === filterType)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }, [data.schedules, filterType]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/schedules', {
        method: 'POST',
        body: JSON.stringify({ ...form, halaqahId: form.halaqahId || null }),
      });
      onToast('success', 'Jadwal kegiatan berhasil ditambahkan.');
      setOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menambah jadwal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/schedules/${id}`, { method: 'DELETE' });
      onToast('info', 'Jadwal dihapus.');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menghapus jadwal.');
    }
  };

  const halaqahMap = useMemo(() => new Map(data.halaqahs.map((h) => [h.id, h.name])), [data.halaqahs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal & Kalender Tahfidz"
        subtitle="Agenda kegiatan halaqah, ziyadah, murajaah, tasmi', ujian, evaluasi, dan hari libur"
        actions={
          canEdit ? (
            <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Tambah Jadwal</span>
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white border border-[#E5DFD3] rounded-xl p-2">
        {['ALL', 'HALAQAH', 'ZIYADAH', 'MURAJAAH', 'TASMI', 'UJIAN', 'EVALUASI', 'LIBUR'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              filterType === t
                ? 'bg-[#243B64] text-white'
                : 'text-[#555B66] hover:bg-[#F5F0E6]'
            }`}
          >
            {t === 'ALL' ? 'Semua' : t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-6 h-6" />}
          title="Belum Ada Agenda Terjadwal"
          description="Tambahkan jadwal pertemuan halaqah, evaluasi, atau ujian tahfidz."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((ev) => (
            <div key={ev.id} className="bg-white border border-[#E5DFD3] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <StatusBadge status={ev.eventType === 'LIBUR' ? 'ARSIP' : ev.eventType === 'UJIAN' ? 'MENGULANG' : 'AKTIF'} label={ev.eventType} />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleDelete(ev.id)}
                      className="text-[#7C838F] hover:text-[#9B2C2C] cursor-pointer"
                      aria-label="Hapus jadwal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <h3 className="font-heading text-base font-semibold text-[#1E2126] mt-3">{ev.title}</h3>
                <p className="text-xs text-[#8B6D34] font-medium mt-1 tabular-nums">
                  {formatShortDate(ev.eventDate)}
                  {ev.startTime ? ` · ${ev.startTime}` : ''}
                  {ev.endTime ? `–${ev.endTime}` : ''}
                </p>
                {ev.halaqahId && (
                  <p className="text-xs text-[#555B66] mt-1">{halaqahMap.get(ev.halaqahId) ?? '-'}</p>
                )}
                {ev.description && (
                  <p className="text-xs text-[#555B66] mt-2 leading-relaxed">{ev.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title="Tambah Agenda Kalender Tahfidz" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Judul Kegiatan" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Jenis Kegiatan" value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value as ScheduleEventType })}>
              <option value="HALAQAH">Halaqah</option>
              <option value="ZIYADAH">Ziyadah</option>
              <option value="MURAJAAH">Murajaah</option>
              <option value="TASMI">Tasmi&apos;</option>
              <option value="UJIAN">Ujian</option>
              <option value="EVALUASI">Evaluasi</option>
              <option value="LIBUR">Libur</option>
            </Select>
            <Input label="Tanggal" type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required />
            <Input label="Jam Mulai" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            <Input label="Jam Selesai" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <Select label="Halaqah (Opsional)" value={form.halaqahId} onChange={(e) => setForm({ ...form, halaqahId: e.target.value })}>
            <option value="">-- Semua Halaqah --</option>
            {data.halaqahs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </Select>
          <Input label="Keterangan" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Agenda'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
