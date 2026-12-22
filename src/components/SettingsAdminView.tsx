import React, { useState } from 'react';
import { Plus, Shield, Database, Users, Settings, FileCode, MessageSquare } from 'lucide-react';
import type { AppBootstrapPayload, RoleCode } from '../types';
import { apiRequest } from '../utils/api';
import { formatShortDate } from '../utils/hafalanCalc';
import {
  Button,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from './ui/Primitives';

export function SettingsAdminView({
  data,
  onRefresh,
  onToast,
}: {
  data: AppBootstrapPayload;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const isAdmin = data.user?.role === 'ADMIN';
  const [tab, setTab] = useState<'USERS' | 'SETTINGS' | 'ARSITEKTUR' | 'AUDIT'>(
    isAdmin ? 'USERS' : 'ARSITEKTUR'
  );
  const [userModal, setUserModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [uForm, setUForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'USTADZ' as RoleCode,
    phone: '',
    teacherId: '',
    linkedStudentIds: [] as string[],
  });

  const [sForm, setSForm] = useState({
    schoolName: data.settings.schoolName,
    academicYearLabel: data.settings.academicYearLabel,
    principalName: data.settings.principalName,
    coordinatorName: data.settings.coordinatorName,
    passingScoreZiyadah: data.settings.passingScoreZiyadah,
    passingScoreTasmi: data.settings.passingScoreTasmi,
    passingScoreExam: data.settings.passingScoreExam,
    whatsappEnabled: data.settings.whatsappEnabled,
  });
  const [testingWa, setTestingWa] = useState(false);
  const [waTestResult, setWaTestResult] = useState<string | null>(null);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          ...uForm,
          teacherId: uForm.role === 'USTADZ' ? uForm.teacherId || null : null,
          linkedStudentIds: uForm.role === 'ORANG_TUA' ? uForm.linkedStudentIds : [],
        }),
      });
      onToast('success', 'Akun pengguna baru berhasil dibuat.');
      setUserModal(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal membuat akun.');
    } finally {
      setSaving(false);
    }
  };

  const toggleUser = async (id: string) => {
    try {
      await apiRequest(`/users/${id}/toggle`, { method: 'PATCH' });
      onToast('info', 'Status akun diperbarui.');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal mengubah status akun.');
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/settings', { method: 'PUT', body: JSON.stringify(sForm) });
      onToast('success', 'Konfigurasi sistem berhasil disimpan.');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestWhatsApp = async () => {
    setTestingWa(true);
    setWaTestResult(null);
    try {
      const res = await apiRequest<{ channel: string; sent: boolean; reason: string }>(
        '/admin/whatsapp/test',
        { method: 'POST' }
      );
      setWaTestResult(res.reason);
      onToast(res.sent ? 'success' : 'info', res.reason);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal memeriksa kesiapan notifikasi.');
    } finally {
      setTestingWa(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan & Arsitektur Sistem"
        subtitle="Manajemen pengguna RBAC, standar kelulusan, dokumentasi skema Neon PostgreSQL, dan log audit"
      />

      <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-[#E5DFD3] rounded-xl">
        {isAdmin && (
          <button
            type="button"
            onClick={() => setTab('USERS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'USERS' ? 'bg-[#243B64] text-white' : 'text-[#555B66] hover:bg-[#F5F0E6]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Akun Pengguna</span>
          </button>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setTab('SETTINGS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'SETTINGS' ? 'bg-[#243B64] text-white' : 'text-[#555B66] hover:bg-[#F5F0E6]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Konfigurasi</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('ARSITEKTUR')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'ARSITEKTUR' ? 'bg-[#243B64] text-white' : 'text-[#555B66] hover:bg-[#F5F0E6]'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Arsitektur & ERD</span>
        </button>
        {(isAdmin || data.user?.role === 'KEPALA_SEKOLAH') && (
          <button
            type="button"
            onClick={() => setTab('AUDIT')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'AUDIT' ? 'bg-[#243B64] text-white' : 'text-[#555B66] hover:bg-[#F5F0E6]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Log Audit</span>
          </button>
        )}
      </div>

      {tab === 'USERS' && isAdmin && (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE9DC] flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-semibold text-[#1E2126]">Daftar Akun Pengguna</h2>
              <p className="text-xs text-[#555B66]">Kata sandi di-hash aman dengan algoritma scrypt pada server.</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setUserModal(true)}>
              <Plus className="w-4 h-4" />
              <span>Tambah Akun</span>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F0E6]/65 text-xs text-[#555B66]">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Peran</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F3F5]">
                {(data.users ?? []).map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-[#1E2126]">{u.fullName}</td>
                    <td className="px-4 py-3 text-[#555B66]">{u.email}</td>
                    <td className="px-4 py-3 text-xs font-medium text-[#243B64]">{u.role.replace('_', ' ')}</td>
                    <td className="px-4 py-3"><StatusBadge status={u.isActive ? 'AKTIF' : 'ARSIP'} label={u.isActive ? 'Aktif' : 'Nonaktif'} /></td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== data.user?.id && (
                        <Button variant="ghost" size="sm" onClick={() => toggleUser(u.id)}>
                          {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'SETTINGS' && isAdmin && (
        <div className="space-y-5 max-w-3xl">
          <form onSubmit={saveSettings} className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-5">
            <h2 className="font-heading text-base font-semibold text-[#1E2126]">Konfigurasi Sekolah & Standar Kelulusan</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Nama Sekolah" value={sForm.schoolName} onChange={(e) => setSForm({ ...sForm, schoolName: e.target.value })} />
              <Input label="Tahun Ajaran Aktif" value={sForm.academicYearLabel} onChange={(e) => setSForm({ ...sForm, academicYearLabel: e.target.value })} />
              <Input label="Nama Kepala Sekolah" value={sForm.principalName} onChange={(e) => setSForm({ ...sForm, principalName: e.target.value })} />
              <Input label="Koordinator Tahfidz" value={sForm.coordinatorName} onChange={(e) => setSForm({ ...sForm, coordinatorName: e.target.value })} />
              <Input label="Batas Lulus Ziyadah (1–4)" type="number" step="0.1" min={1} max={4} value={sForm.passingScoreZiyadah} onChange={(e) => setSForm({ ...sForm, passingScoreZiyadah: Number(e.target.value) })} />
              <Input label="Batas Lulus Tasmi' (1–4)" type="number" step="0.1" min={1} max={4} value={sForm.passingScoreTasmi} onChange={(e) => setSForm({ ...sForm, passingScoreTasmi: Number(e.target.value) })} />
              <Input label="Batas Lulus Ujian (0–100)" type="number" min={0} max={100} value={sForm.passingScoreExam} onChange={(e) => setSForm({ ...sForm, passingScoreExam: Number(e.target.value) })} />
            </div>

            {/* Optional WhatsApp Integration Settings */}
            <div className="pt-5 border-t border-[#EFE9DC] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <MessageSquare className="w-5 h-5 text-[#243B64] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[#1E2126]">
                      Integrasi Notifikasi WhatsApp (Opsional)
                    </h3>
                    <p className="text-xs text-[#555B66] mt-0.5 leading-relaxed">
                      Aplikasi tetap berjalan normal tanpa WhatsApp. Jika belum dikonfigurasi, sistem otomatis memakai notifikasi internal aplikasi.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1E2126] shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sForm.whatsappEnabled}
                    onChange={(e) => setSForm({ ...sForm, whatsappEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#243B64]"
                  />
                  <span>{sForm.whatsappEnabled ? 'Diaktifkan' : 'Nonaktif'}</span>
                </label>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F0E6]/65 border border-[#EFE9DC] text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#555B66]">Saluran Aktif Saat Ini</span>
                  <span className="font-semibold text-[#243B64]">
                    {sForm.whatsappEnabled && data.integrationStatus?.whatsappConfigured
                      ? 'WhatsApp + Notifikasi Internal'
                      : 'Notifikasi Internal Aplikasi'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#555B66]">WHATSAPP_API_URL (HTTPS)</span>
                  <StatusBadge
                    status={data.integrationStatus?.whatsappUrlConfigured && data.integrationStatus?.whatsappUrlValid ? 'AKTIF' : 'DRAFT'}
                    label={
                      !data.integrationStatus?.whatsappUrlConfigured
                        ? 'Belum Diisi (Opsional)'
                        : data.integrationStatus?.whatsappUrlValid
                          ? 'Tersedia'
                          : 'Format URL Harus HTTPS'
                    }
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#555B66]">WHATSAPP_API_TOKEN</span>
                  <StatusBadge
                    status={data.integrationStatus?.whatsappTokenConfigured ? 'AKTIF' : 'DRAFT'}
                    label={data.integrationStatus?.whatsappTokenConfigured ? 'Tersedia' : 'Belum Diisi (Opsional)'}
                  />
                </div>
                {waTestResult && (
                  <p className="pt-2 border-t border-[#E5DFD3] text-[#30343B] leading-relaxed">
                    {waTestResult}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button type="button" variant="outline" size="sm" onClick={handleTestWhatsApp} disabled={testingWa}>
                  {testingWa ? 'Memeriksa...' : 'Cek Kesiapan Notifikasi'}
                </Button>
                <span className="text-[11px] text-[#7C838F]">
                  Kredensial diatur melalui environment server, tidak disimpan di browser.
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EFE9DC]">
              <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}</Button>
            </div>
          </form>

          {/* Safe Environment Checklist */}
          {data.integrationStatus && (
            <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-3">
              <h3 className="font-heading text-sm font-semibold text-[#1E2126]">
                Kesiapan Variabel Lingkungan Server
              </h3>
              <p className="text-xs text-[#555B66]">
                Nilai rahasia tidak pernah ditampilkan ke antarmuka pengguna. Daftar berikut hanya memeriksa ketersediaan konfigurasi pada server.
              </p>
              <div className="divide-y divide-[#F2F3F5] text-xs">
                {[
                  { name: 'DATABASE_URL', required: true, ok: data.integrationStatus.databaseUrlConfigured, desc: 'Koneksi Neon PostgreSQL pooled' },
                  { name: 'DIRECT_URL', required: true, ok: data.integrationStatus.directUrlConfigured, desc: 'Koneksi Neon PostgreSQL direct (migrasi)' },
                  { name: 'SESSION_SECRET', required: true, ok: data.integrationStatus.sessionSecretConfigured, desc: 'Kunci penandatanganan sesi autentikasi' },
                  { name: 'WHATSAPP_API_URL', required: false, ok: data.integrationStatus.whatsappUrlConfigured && data.integrationStatus.whatsappUrlValid, desc: 'Gateway WhatsApp (opsional)' },
                  { name: 'WHATSAPP_API_TOKEN', required: false, ok: data.integrationStatus.whatsappTokenConfigured, desc: 'Token autentikasi WhatsApp (opsional)' },
                ].map((env) => (
                  <div key={env.name} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-medium text-[#1E2126]">{env.name}</span>
                      <span className="text-[#7C838F] ml-2">
                        · {env.required ? 'Wajib (Produksi)' : 'Opsional'} · {env.desc}
                      </span>
                    </div>
                    <StatusBadge
                      status={env.ok ? 'AKTIF' : env.required ? 'PERLU_PERBAIKAN' : 'DRAFT'}
                      label={env.ok ? 'Tersedia' : env.required ? 'Belum Diatur' : 'Opsional (Nonaktif)'}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'ARSITEKTUR' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#243B64]">
              <Database className="w-5 h-5" />
              <h2 className="font-heading text-base font-semibold">Arsitektur & Koneksi Neon PostgreSQL</h2>
            </div>
            <p className="text-sm text-[#555B66] leading-relaxed">
              Skema relasional lengkap 28 tabel tersedia di <code className="text-xs bg-[#F5F0E6] px-1.5 py-0.5 rounded">/sql/neon_schema.sql</code> dengan UUID primary key, foreign key konsisten, index pencarian, unique constraint, dan soft delete. Server otomatis menggunakan pool SSL/TLS Neon PostgreSQL ketika variabel lingkungan <code className="text-xs bg-[#F5F0E6] px-1.5 py-0.5 rounded">DATABASE_URL</code> disetel.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3.5 rounded-lg bg-[#F5F0E6]/65 border border-[#EFE9DC]">
                <p className="font-semibold text-[#1E2126]">Mode Penyimpanan Saat Ini</p>
                <p className="text-[#8B6D34] font-medium mt-1">
                  {data.dbEngine === 'neon-postgresql'
                    ? 'Neon PostgreSQL Aktif'
                    : 'Penyimpanan Lokal Persisten'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F5F0E6]/65 border border-[#EFE9DC]">
                <p className="font-semibold text-[#1E2126]">Logika Hitung Hafalan</p>
                <p className="text-[#555B66] mt-1">Penggabungan interval ayat unik per surah (bebas hitung ganda pengulangan).</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F5F0E6]/65 border border-[#EFE9DC]">
                <p className="font-semibold text-[#1E2126]">Proteksi Akses (RBAC)</p>
                <p className="text-[#555B66] mt-1">Isolasi data halaqah pengajar & data anak khusus orang tua di sisi server.</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5DFD3] rounded-xl p-6">
            <h3 className="font-heading text-base font-semibold text-[#1E2126] mb-3">
              Matriks Hak Akses (Role Permission Matrix)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F0E6]/65 text-[#555B66]">
                  <tr>
                    <th className="px-3 py-2.5">Modul / Tindakan</th>
                    <th className="px-3 py-2.5 text-center">Admin</th>
                    <th className="px-3 py-2.5 text-center">Ustadz/ah</th>
                    <th className="px-3 py-2.5 text-center">Kepala Sekolah</th>
                    <th className="px-3 py-2.5 text-center">Orang Tua</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F3F5]">
                  {[
                    ['Kelola Pengguna & Pengaturan', 'Penuh', '-', '-', '-'],
                    ['Data Santri, Pengajar & Halaqah', 'Penuh', 'Halaqah Sendiri', 'Lihat Semua', 'Anak Sendiri'],
                    ['Input Ziyadah, Murajaah, Tasmi\'', 'Penuh', 'Halaqah Sendiri', 'Lihat Semua', 'Lihat Anak'],
                    ['Kelola & Nilai Ujian', 'Penuh', 'Input Nilai', 'Penuh', 'Lihat Anak'],
                    ['Absensi & Jadwal Halaqah', 'Penuh', 'Halaqah Sendiri', 'Lihat Semua', 'Lihat Anak'],
                    ['Setujui & Terbitkan Rapor', 'Penuh', 'Draft', 'Setujui/Terbit', 'Unduh Terbit'],
                    ['Laporan Sekolah & Audit Log', 'Penuh', 'Halaqah Sendiri', 'Penuh', '-'],
                  ].map(([mod, a, u, k, o]) => (
                    <tr key={mod}>
                      <td className="px-3 py-2.5 font-medium text-[#1E2126]">{mod}</td>
                      <td className="px-3 py-2.5 text-center text-[#243B64] font-medium">{a}</td>
                      <td className="px-3 py-2.5 text-center">{u}</td>
                      <td className="px-3 py-2.5 text-center">{k}</td>
                      <td className="px-3 py-2.5 text-center">{o}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'AUDIT' && (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F5F0E6]/65 text-[#555B66]">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F3F5]">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-[#555B66]">{formatShortDate(log.createdAt)}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap font-medium text-[#1E2126]">{log.userName} ({log.userRole})</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-[#8B6D34] font-medium">{log.action}</td>
                  <td className="px-4 py-2.5 text-[#30343B]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={userModal} title="Buat Akun Pengguna Baru" onClose={() => setUserModal(false)}>
        <form onSubmit={handleCreateUser} className="space-y-4">
          <Input label="Nama Lengkap" value={uForm.fullName} onChange={(e) => setUForm({ ...uForm, fullName: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Email" type="email" value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} required />
            <Input label="Kata Sandi Awal" type="password" minLength={6} value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} required />
          </div>
          <Select label="Peran (Role)" value={uForm.role} onChange={(e) => setUForm({ ...uForm, role: e.target.value as RoleCode })}>
            <option value="ADMIN">Admin</option>
            <option value="USTADZ">Ustadz / Ustadzah</option>
            <option value="KEPALA_SEKOLAH">Kepala Sekolah / Koordinator</option>
            <option value="ORANG_TUA">Orang Tua / Wali Santri</option>
          </Select>
          {uForm.role === 'USTADZ' && (
            <Select label="Hubungkan dengan Profil Pengajar" value={uForm.teacherId} onChange={(e) => setUForm({ ...uForm, teacherId: e.target.value })}>
              <option value="">-- Pilih Pengajar --</option>
              {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </Select>
          )}
          {uForm.role === 'ORANG_TUA' && (
            <div>
              <p className="text-xs font-medium text-[#30343B] mb-2">Pilih Anak yang Terhubung</p>
              <div className="max-h-40 overflow-y-auto border border-[#E5DFD3] rounded-lg p-2 space-y-1">
                {data.students.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs p-1.5 hover:bg-[#F5F0E6] rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={uForm.linkedStudentIds.includes(s.id)}
                      onChange={(e) => {
                        setUForm((p) => ({
                          ...p,
                          linkedStudentIds: e.target.checked
                            ? [...p.linkedStudentIds, s.id]
                            : p.linkedStudentIds.filter((id) => id !== s.id),
                        }));
                      }}
                    />
                    <span>{s.fullName} ({s.className})</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
            <Button type="button" variant="outline" onClick={() => setUserModal(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Buat Akun'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
