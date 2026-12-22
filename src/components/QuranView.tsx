import React, { useMemo, useState } from 'react';
import { BookOpen, Search, AlertCircle } from 'lucide-react';
import {
  QURAN_JUZ_MAPPINGS,
  QURAN_SURAHS,
  TOTAL_QURAN_AYAHS,
  getSurahMeta,
} from '../data/quranMetadata';
import { apiRequest } from '../utils/api';
import { PageHeader, Button } from './ui/Primitives';

interface VerseItem {
  ayahNumber: number;
  textUthmani: string;
  juzNumber: number;
  pageNumber: number;
}

export function QuranView() {
  const [search, setSearch] = useState('');
  const [filterJuz, setFilterJuz] = useState<string>('ALL');
  const [selectedSurah, setSelectedSurah] = useState<number>(78);
  const [verses, setVerses] = useState<VerseItem[]>([]);
  const [sourceName, setSourceName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QURAN_SURAHS.filter((s) => {
      const matchJuz =
        filterJuz === 'ALL' ||
        (Number(filterJuz) >= s.juzStart && Number(filterJuz) <= s.juzEnd);
      const matchQ =
        !q ||
        s.nameLatin.toLowerCase().includes(q) ||
        s.translationId.toLowerCase().includes(q) ||
        String(s.surahNumber) === q ||
        s.nameArabic.includes(search.trim());
      return matchJuz && matchQ;
    });
  }, [search, filterJuz]);

  const activeMeta = getSurahMeta(selectedSurah);

  const loadVerifiedVerses = async (surahNo: number) => {
    setSelectedSurah(surahNo);
    setLoading(true);
    setError(null);
    setVerses([]);
    try {
      const res = await apiRequest<{
        source: string;
        verses: VerseItem[];
      }>(`/quran/surahs/${surahNo}/verses`);
      setVerses(res.verses ?? []);
      setSourceName(res.source ?? '');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Teks Arab Rasm Utsmani belum dapat dimuat saat ini.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Database Referensi Al-Qur'an"
        subtitle={`114 Surah · 30 Juz · ${TOTAL_QURAN_AYAHS.toLocaleString('id-ID')} Ayat · 604 Halaman Mushaf Utsmani`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Surah List */}
        <div className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#EFE9DC] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7C838F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor, nama latin, atau arti surah..."
                className="w-full rounded-lg border border-[#D9D3C7] pl-9 pr-3 py-2 text-sm text-[#30343B] focus:border-[#243B64] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={filterJuz}
                onChange={(e) => setFilterJuz(e.target.value)}
                className="w-full rounded-lg border border-[#D9D3C7] px-3 py-2 text-xs text-[#30343B] bg-white"
              >
                <option value="ALL">Semua Juz (1–30)</option>
                {QURAN_JUZ_MAPPINGS.map((j) => (
                  <option key={j.juzNumber} value={j.juzNumber}>
                    Juz {j.juzNumber} (Hal. {j.pageStart}–{j.pageEnd})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-[#F2F3F5]">
            {filteredSurahs.map((s) => {
              const isSelected = s.surahNumber === selectedSurah;
              return (
                <button
                  key={s.surahNumber}
                  type="button"
                  onClick={() => loadVerifiedVerses(s.surahNumber)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F2F5FA]' : 'hover:bg-[#FBF7EE]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums ${
                        isSelected
                          ? 'bg-[#243B64] text-white'
                          : 'bg-[#F5F0E6] text-[#243B64]'
                      }`}
                    >
                      {s.surahNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1E2126] truncate">
                        {s.nameLatin}
                      </p>
                      <p className="text-[11px] text-[#555B66] truncate">
                        {s.translationId} · {s.ayahCount} ayat · Juz {s.juzStart}
                        {s.juzEnd !== s.juzStart ? `–${s.juzEnd}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-arabic text-xl text-[#243B64] shrink-0 leading-none">
                    {s.nameArabic}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mushaf Reader Panel */}
        <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-xl p-6">
          {activeMeta && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFE9DC]">
                <div>
                  <div className="text-xs text-[#8B6D34] font-medium">
                    Surah ke-{activeMeta.surahNumber} · {activeMeta.revelationType} · Halaman {activeMeta.pageStart}–{activeMeta.pageEnd}
                  </div>
                  <h2 className="font-heading text-xl font-semibold text-[#1E2126] mt-0.5">
                    {activeMeta.nameLatin} ({activeMeta.translationId})
                  </h2>
                </div>
                <div className="text-right">
                  <div className="font-arabic text-3xl text-[#243B64] leading-tight">
                    {activeMeta.nameArabic}
                  </div>
                  <p className="text-xs text-[#555B66] tabular-nums">
                    {activeMeta.ayahCount} Ayat · Juz {activeMeta.juzStart}
                    {activeMeta.juzEnd !== activeMeta.juzStart ? `–${activeMeta.juzEnd}` : ''}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                {verses.length === 0 && !loading && !error && (
                  <div className="text-center py-12 px-4 bg-[#F5F0E6]/45 rounded-xl border border-[#EFE9DC]">
                    <BookOpen className="w-7 h-7 text-[#243B64] mx-auto mb-3" />
                    <p className="text-sm text-[#30343B] font-medium">
                      Muat Teks Arab Berharakat Terverifikasi
                    </p>
                    <p className="text-xs text-[#555B66] mt-1 max-w-md mx-auto leading-relaxed">
                      Aplikasi tidak menggunakan teks buatan AI. Klik tombol di bawah untuk mengambil teks Rasm Utsmani resmi Surah {activeMeta.nameLatin}.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      className="mt-4"
                      onClick={() => loadVerifiedVerses(activeMeta.surahNumber)}
                    >
                      Muat Ayat {activeMeta.nameLatin}
                    </Button>
                  </div>
                )}

                {loading && (
                  <div className="py-12 text-center text-sm text-[#555B66]">
                    Memuat teks Rasm Utsmani terverifikasi...
                  </div>
                )}

                {error && (
                  <div className="p-4 rounded-xl bg-[#FDF4E7] border border-[#EAD0AD] flex items-start gap-3 text-xs text-[#8A5011] leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Sumber Teks Online Belum Terjangkau</p>
                      <p className="mt-0.5">{error}</p>
                    </div>
                  </div>
                )}

                {verses.length > 0 && (
                  <div>
                    <div className="text-[11px] text-[#7C838F] mb-4 flex items-center justify-between">
                      <span>Sumber: {sourceName}</span>
                      <span className="tabular-nums">{verses.length} ayat dimuat</span>
                    </div>
                    <div className="max-h-[460px] overflow-y-auto space-y-4 pr-1">
                      {verses.map((v) => (
                        <div
                          key={v.ayahNumber}
                          className="pb-4 border-b border-[#F2F3F5] last:border-b-0"
                        >
                          <p className="font-arabic text-2xl sm:text-[26px] text-[#1E2126] leading-[2.4] text-right">
                            {v.textUthmani}{' '}
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#C6A66B] text-[#8B6D34] text-xs font-body tabular-nums mr-1 align-middle">
                              {v.ayahNumber}
                            </span>
                          </p>
                          <div className="mt-1 text-[11px] text-[#7C838F] flex gap-3">
                            <span>Ayat {v.ayahNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span>Juz {v.juzNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span>Halaman {v.pageNumber}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
