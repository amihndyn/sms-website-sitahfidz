import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Users,
  UserCheck,
  BookOpen,
  Repeat,
  Target,
  AlertTriangle,
  Layers,
  Plus,
  Database,
} from 'lucide-react';
import type { AppBootstrapPayload } from '../types';
import { getSurahMeta } from '../data/quranMetadata';
import {
  computeJuzProgress,
  evaluateTargetProgress,
  formatShortDate,
} from '../utils/hafalanCalc';
import { Button, EmptyState, PageHeader, StatusBadge } from './ui/Primitives';

// Strictly Navy Blue, Muted Gold, Warm Charcoal, Slate — ZERO GREEN
const CHART_COLORS = ['#243B64', '#C6A66B', '#4B648D', '#8B6D34', '#7C838F'];

export function DashboardView({
  data,
  onNavigate,
  onLoadSampleData,
  loadingSample,
}: {
  data: AppBootstrapPayload;
  onNavigate: (tab: string) => void;
  onLoadSampleData: () => void;
  loadingSample: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);

  const activeStudents = useMemo(
    () => data.students.filter((s) => !s.isArchived),
    [data.students]
  );

  const stats = useMemo(() => {
    const setoranToday = data.memorizationRecords.filter((r) => r.recordDate === today).length;
    const murajaahToday = data.murajaahRecords.filter((r) => r.recordDate === today).length;

    let achievedCount = 0;
    let unachievedCount = 0;
    for (const s of activeStudents) {
      const sTargets = data.targets.filter((t) => t.studentId === s.id);
      if (sTargets.length === 0) {
        unachievedCount += 1;
        continue;
      }
      const allMet = sTargets.every(
        (t) => evaluateTargetProgress(t, data.memorizationRecords, s.id).percentage >= 100
      );
      if (allMet) achievedCount += 1;
      else unachievedCount += 1;
    }

    return {
      totalStudents: activeStudents.length,
      totalTeachers: data.teachers.filter((t) => t.isActive).length,
      totalHalaqahs: data.halaqahs.filter((h) => h.status === 'AKTIF').length,
      setoranToday,
      murajaahToday,
      achievedCount,
      unachievedCount,
    };
  }, [activeStudents, data.halaqahs, data.memorizationRecords, data.murajaahRecords, data.targets, data.teachers, today]);

  const monthlySeries = useMemo(() => {
    const buckets = new Map<string, { month: string; ziyadah: number; murajaah: number; ayatBaru: number }>();
    const addMonth = (iso: string) => {
      const key = iso.slice(0, 7);
      if (!buckets.has(key)) {
        const d = new Date(`${key}-01T00:00:00`);
        const label = Number.isNaN(d.getTime())
          ? key
          : d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
        buckets.set(key, { month: label, ziyadah: 0, murajaah: 0, ayatBaru: 0 });
      }
      return buckets.get(key)!;
    };
    for (const r of data.memorizationRecords) {
      const b = addMonth(r.recordDate);
      b.ziyadah += 1;
      b.ayatBaru += r.uniqueNewAyahs;
    }
    for (const m of data.murajaahRecords) {
      const b = addMonth(m.recordDate);
      b.murajaah += 1;
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [data.memorizationRecords, data.murajaahRecords]);

  const halaqahSeries = useMemo(() => {
    return data.halaqahs.map((h) => {
      const members = activeStudents.filter((s) => s.currentHalaqahId === h.id);
      const totalUnique = members.reduce(
        (sum, s) => sum + computeJuzProgress(data.memorizationRecords, s.id).uniqueAyahs,
        0
      );
      const avgAyah = members.length > 0 ? Math.round(totalUnique / members.length) : 0;
      return {
        name: h.code,
        fullName: h.name,
        anggota: members.length,
        totalAyat: totalUnique,
        rataAyat: avgAyah,
      };
    });
  }, [activeStudents, data.halaqahs, data.memorizationRecords]);

  const juzDistribution = useMemo(() => {
    let ltHalf = 0;
    let halfToOne = 0;
    let oneToThree = 0;
    let aboveThree = 0;
    for (const s of activeStudents) {
      const j = computeJuzProgress(data.memorizationRecords, s.id).fractionalJuz;
      if (j < 0.5) ltHalf += 1;
      else if (j < 1) halfToOne += 1;
      else if (j < 3) oneToThree += 1;
      else aboveThree += 1;
    }
    return [
      { name: '< 0,5 Juz', value: ltHalf },
      { name: '0,5 – 1 Juz', value: halfToOne },
      { name: '1 – 3 Juz', value: oneToThree },
      { name: '> 3 Juz', value: aboveThree },
    ].filter((d) => d.value > 0);
  }, [activeStudents, data.memorizationRecords]);

  const targetSummary = useMemo(() => {
    const pct =
      stats.totalStudents > 0
        ? Math.round((stats.achievedCount / stats.totalStudents) * 100)
        : 0;
    return [
      { name: 'Mencapai Target', value: stats.achievedCount },
      { name: 'Dalam Proses', value: stats.unachievedCount },
    ];
  }, [stats]);

  const recentActivities = useMemo(() => {
    const studentMap = new Map(data.students.map((s) => [s.id, s.fullName]));
    const teacherMap = new Map(data.teachers.map((t) => [t.id, t.fullName]));

    const memItems = data.memorizationRecords.map((r) => ({
      id: `mem-${r.id}`,
      date: r.recordDate,
      studentName: studentMap.get(r.studentId) ?? '-',
      teacherName: teacherMap.get(r.teacherId) ?? '-',
      activityType: r.setoranType === 'HAFALAN_BARU' ? 'Ziyadah Baru' : r.setoranType === 'PENGULANGAN' ? 'Pengulangan' : 'Perbaikan',
      material: `${getSurahMeta(r.surahNumber)?.nameLatin ?? `Surah ${r.surahNumber}`} : ${r.startAyah}–${r.endAyah}`,
      score: r.averageScore.toFixed(1),
      status: r.status,
    }));

    const murItems = data.murajaahRecords.map((m) => ({
      id: `mur-${m.id}`,
      date: m.recordDate,
      studentName: studentMap.get(m.studentId) ?? '-',
      teacherName: teacherMap.get(m.teacherId) ?? '-',
      activityType: 'Murajaah',
      material: `${getSurahMeta(m.surahNumber)?.nameLatin ?? `Surah ${m.surahNumber}`} : ${m.startAyah}–${m.endAyah}`,
      score: m.averageScore.toFixed(1),
      status: m.status,
    }));

    return [...memItems, ...murItems]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [data.memorizationRecords, data.murajaahRecords, data.students, data.teachers]);

  const targetPct =
    stats.totalStudents > 0
      ? Math.round((stats.achievedCount / stats.totalStudents) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Utama Tahfidz"
        subtitle={`Ringkasan aktual program tahfidz ${data.settings.schoolName} · Tahun Ajaran ${data.settings.academicYearLabel}`}
        actions={
          <>
            {(data.user?.role === 'ADMIN' || data.user?.role === 'USTADZ') && (
              <Button variant="primary" onClick={() => onNavigate('ziyadah')}>
                <Plus className="w-4 h-4" />
                <span>Input Setoran</span>
              </Button>
            )}
            {data.user?.role === 'ADMIN' && activeStudents.length === 0 && (
              <Button
                variant="outline"
                onClick={onLoadSampleData}
                disabled={loadingSample}
              >
                <Database className="w-4 h-4" />
                <span>{loadingSample ? 'Memuat...' : 'Muat Contoh Data'}</span>
              </Button>
            )}
          </>
        }
      />

      {/* 7 Key Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3.5">
        <StatCard label="Total Santri" value={stats.totalStudents} icon={<Users className="w-4 h-4" />} />
        <StatCard label="Total Pengajar" value={stats.totalTeachers} icon={<UserCheck className="w-4 h-4" />} />
        <StatCard label="Total Halaqah" value={stats.totalHalaqahs} icon={<Layers className="w-4 h-4" />} />
        <StatCard label="Setoran Hari Ini" value={stats.setoranToday} icon={<BookOpen className="w-4 h-4" />} accent />
        <StatCard label="Murajaah Hari Ini" value={stats.murajaahToday} icon={<Repeat className="w-4 h-4" />} />
        <StatCard label="Capai Target" value={stats.achievedCount} icon={<Target className="w-4 h-4" />} gold />
        <StatCard label="Belum Capai Target" value={stats.unachievedCount} icon={<AlertTriangle className="w-4 h-4" />} />
      </div>

      {activeStudents.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="Belum Ada Data Santri & Halaqah"
          description="Sistem siap digunakan untuk Tahun Ajaran 2027/2028. Tambahkan pengajar, halaqah, dan santri pertama Anda, atau muat contoh data operasional untuk meninjau seluruh grafik dan alur penilaian."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              {data.user?.role === 'ADMIN' && (
                <>
                  <Button variant="primary" onClick={() => onNavigate('students')}>
                    Tambah Data Santri
                  </Button>
                  <Button variant="outline" onClick={onLoadSampleData} disabled={loadingSample}>
                    {loadingSample ? 'Memuat Contoh Data...' : 'Muat Contoh Data Operasional'}
                  </Button>
                </>
              )}
            </div>
          }
        />
      ) : (
        <>
          {/* Primary Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-xl p-5">
              <div className="mb-4">
                <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                  Aktivitas Ziyadah & Murajaah per Bulan
                </h2>
                <p className="text-xs text-[#555B66] mt-0.5">
                  Perbandingan frekuensi setoran hafalan baru dan murajaah bulanan
                </p>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#555B66', fontSize: 12 }} axisLine={{ stroke: '#E5DFD3' }} />
                    <YAxis tick={{ fill: '#555B66', fontSize: 12 }} allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5DFD3', borderRadius: 10, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="ziyadah" name="Setoran Ziyadah" fill="#243B64" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="murajaah" name="Murajaah" fill="#C6A66B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 flex flex-col">
              <div className="mb-3">
                <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                  Pencapaian Target Santri
                </h2>
                <p className="text-xs text-[#555B66] mt-0.5">
                  Persentase santri yang telah menuntaskan seluruh target aktif
                </p>
              </div>
              <div className="flex-1 min-h-[210px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={targetSummary}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      <Cell fill="#C6A66B" />
                      <Cell fill="#243B64" />
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5DFD3', borderRadius: 10, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="pt-3 border-t border-[#EFE9DC] flex items-center justify-between text-xs">
                <span className="text-[#555B66]">Rasio Ketuntasan Target</span>
                <span className="font-heading font-semibold text-[#243B64] tabular-nums">
                  {targetPct}%
                </span>
              </div>
            </div>
          </div>

          {/* Secondary Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
              <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                Perkembangan Ayat Baru per Bulan
              </h2>
              <p className="text-xs text-[#555B66] mt-0.5 mb-4">
                Jumlah ayat unik lulus (tanpa hitungan ganda pengulangan)
              </p>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#555B66', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#555B66', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5DFD3', borderRadius: 10, fontSize: 12 }}
                    />
                    <Line type="monotone" dataKey="ayatBaru" name="Ayat Baru Unik" stroke="#243B64" strokeWidth={2.5} dot={{ fill: '#C6A66B', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
              <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                Perbandingan Antar Halaqah
              </h2>
              <p className="text-xs text-[#555B66] mt-0.5 mb-4">
                Rata-rata ayat hafalan unik per santri di tiap halaqah
              </p>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={halaqahSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#555B66', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#555B66', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5DFD3', borderRadius: 10, fontSize: 12 }}
                    />
                    <Bar dataKey="rataAyat" name="Rata-rata Ayat" fill="#8B6D34" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5">
              <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                Distribusi Capaian Juz Santri
              </h2>
              <p className="text-xs text-[#555B66] mt-0.5 mb-4">
                Sebaran santri berdasarkan total juz ekuivalen terverifikasi
              </p>
              <div className="h-[220px]">
                {juzDistribution.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#7C838F]">
                    Belum ada capaian ayat lulus
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={juzDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72}>
                        {juzDistribution.map((entry, idx) => (
                          <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5DFD3', borderRadius: 10, fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFE9DC] flex items-center justify-between">
              <div>
                <h2 className="font-heading text-base font-semibold text-[#1E2126]">
                  Aktivitas Terbaru
                </h2>
                <p className="text-xs text-[#555B66]">
                  Catatan setoran hafalan dan murajaah terakhir
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ziyadah')}
                className="text-xs font-medium text-[#243B64] hover:text-[#8B6D34] whitespace-nowrap cursor-pointer"
              >
                Lihat Semua →
              </button>
            </div>
            {recentActivities.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#7C838F]">
                Belum ada aktivitas setoran atau murajaah yang tercatat.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F0E6]/65 text-xs font-medium text-[#555B66] border-b border-[#EFE9DC]">
                    <tr>
                      <th className="px-5 py-3">Santri</th>
                      <th className="px-5 py-3">Pengajar</th>
                      <th className="px-5 py-3">Kegiatan</th>
                      <th className="px-5 py-3">Surah & Ayat</th>
                      <th className="px-5 py-3 text-right">Nilai</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F3F5]">
                    {recentActivities.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FBF7EE]/55 transition-colors">
                        <td className="px-5 py-3 font-medium text-[#1E2126] whitespace-nowrap">{item.studentName}</td>
                        <td className="px-5 py-3 text-[#555B66] whitespace-nowrap">{item.teacherName}</td>
                        <td className="px-5 py-3 text-[#30343B] whitespace-nowrap">{item.activityType}</td>
                        <td className="px-5 py-3 text-[#30343B] whitespace-nowrap">{item.material}</td>
                        <td className="px-5 py-3 text-right font-medium text-[#243B64] tabular-nums">{item.score}</td>
                        <td className="px-5 py-3"><StatusBadge status={item.status} /></td>
                        <td className="px-5 py-3 text-xs text-[#555B66] whitespace-nowrap tabular-nums">{formatShortDate(item.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent,
  gold,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent?: boolean;
  gold?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 flex flex-col justify-between ${
        accent
          ? 'bg-[#243B64] text-white border-[#1C2E4F]'
          : gold
            ? 'bg-[#FBF7EE] text-[#1E2126] border-[#E0CEAA]'
            : 'bg-white text-[#1E2126] border-[#E5DFD3]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-medium leading-tight ${
            accent ? 'text-[#E8D9B8]' : 'text-[#555B66]'
          }`}
        >
          {label}
        </span>
        <span className={accent ? 'text-[#C6A66B]' : gold ? 'text-[#8B6D34]' : 'text-[#243B64]'}>
          {icon}
        </span>
      </div>
      <div className="font-heading text-2xl font-semibold mt-3 tabular-nums">{value}</div>
    </div>
  );
}
