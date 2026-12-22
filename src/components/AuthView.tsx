import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, User, Phone, ArrowRight } from 'lucide-react';
import type { AppBootstrapPayload } from '../types';
import { loginWithPassword, setupInitialAdmin } from '../utils/api';
import { Button, HERO_BANNER_URL, Input, SCHOOL_EMBLEM_URL } from './ui/Primitives';

export function AuthView({
  needsAdminSetup,
  academicYearLabel,
  onAuthenticated,
}: {
  needsAdminSetup: boolean;
  academicYearLabel: string;
  onAuthenticated: (payload: AppBootstrapPayload) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = needsAdminSetup
        ? await setupInitialAdmin({ fullName, email, password, phone })
        : await loginWithPassword(email, password);
      onAuthenticated(res.payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden items-stretch">
        {/* Visual Institutional Panel */}
        <div className="relative min-h-[260px] lg:min-h-[600px] bg-[#243B64] overflow-hidden">
          <img
            src={HERO_BANNER_URL}
            alt="Interior ruang baca SD Islam Al Ikhlas"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#162540]/92 via-[#243B64]/55 to-[#243B64]/25 flex flex-col justify-between p-7 sm:p-10 text-white">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center">
                <img
                  src={SCHOOL_EMBLEM_URL}
                  alt="Lambang SD Islam Al Ikhlas"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="font-heading text-sm font-semibold tracking-wide text-white">
                  SIMTAHFIDZ
                </p>
                <p className="text-xs text-[#E8D9B8]">SD Islam Al Ikhlas</p>
              </div>
            </div>

            <div className="max-w-md">
              <p className="text-xs font-medium text-[#E8D9B8] mb-2">
                Tahun Ajaran {academicYearLabel}
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-semibold leading-tight text-white [text-wrap:balance]">
                Sistem Informasi Manajemen Tahfidz Al-Qur&apos;an
              </h1>
              <p className="mt-3 text-sm text-white/85 leading-relaxed">
                Platform terpadu untuk pencatatan setoran ziyadah, murajaah, tasmi&apos;, ujian hafalan, evaluasi halaqah, hingga rapor perkembangan santri.
              </p>
              <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/80">
                <span>Pencatatan Terukur</span>
                <span aria-hidden="true">·</span>
                <span>Evaluasi Tajwid</span>
                <span aria-hidden="true">·</span>
                <span>Portal Orang Tua</span>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-11 bg-white">
          <div className="max-w-sm w-full mx-auto">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#8B6D34] mb-3">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {needsAdminSetup ? 'Aktivasi Awal Sistem' : 'Autentikasi Pengguna'}
              </span>
            </div>

            <h2 className="font-heading text-2xl font-semibold text-[#1E2126]">
              {needsAdminSetup ? 'Buat Akun Administrator' : 'Masuk ke Dashboard'}
            </h2>
            <p className="text-sm text-[#555B66] mt-1.5 leading-relaxed">
              {needsAdminSetup
                ? 'Belum ada akun pengelola terdaftar. Daftarkan Administrator utama untuk membuka seluruh modul SIMTAHFIDZ.'
                : 'Masukkan email dan kata sandi akun Anda untuk mengakses dashboard sesuai peran.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-lg bg-[#FCEEEE] border border-[#EBC6C6] text-xs text-[#8C2626] leading-relaxed"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {needsAdminSetup && (
                <Input
                  label="Nama Lengkap Administrator"
                  placeholder="Contoh: H. Abdullah Karim"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              )}

              <div className="relative">
                <Input
                  label="Alamat Email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@alikhlas.sch.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail className="w-4 h-4 text-[#8C929C] absolute right-3 top-[34px] pointer-events-none" />
              </div>

              {needsAdminSetup && (
                <div className="relative">
                  <Input
                    label="Nomor WhatsApp (Opsional)"
                    type="tel"
                    placeholder="0812xxxxxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Phone className="w-4 h-4 text-[#8C929C] absolute right-3 top-[34px] pointer-events-none" />
                </div>
              )}

              <div className="relative">
                <Input
                  label="Kata Sandi"
                  type="password"
                  autoComplete={needsAdminSetup ? 'new-password' : 'current-password'}
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <Lock className="w-4 h-4 text-[#8C929C] absolute right-3 top-[34px] pointer-events-none" />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                disabled={loading}
              >
                <span>
                  {loading
                    ? 'Memproses...'
                    : needsAdminSetup
                      ? 'Aktifkan Akun Administrator'
                      : 'Masuk'}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </form>

            {needsAdminSetup && (
              <div className="mt-6 pt-5 border-t border-[#EFE9DC] flex items-start gap-2.5 text-xs text-[#555B66] leading-relaxed">
                <User className="w-4 h-4 text-[#8B6D34] shrink-0 mt-0.5" />
                <p>
                  Setelah akun Administrator dibuat, Anda dapat menambahkan akun Ustadz/Ustadzah, Kepala Sekolah, dan Orang Tua dari menu Manajemen Pengguna.
                </p>
              </div>
            )}

            <p className="mt-8 text-[11px] text-[#7C838F] text-center">
              SIMTAHFIDZ · SD Islam Al Ikhlas · Tahun Ajaran {academicYearLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
