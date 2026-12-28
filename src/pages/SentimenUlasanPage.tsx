import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { analyzeSentiment, type SentimentLabel, type SentimentResult } from '../lib/huggingface'
import { useToast } from '../contexts/ToastContext'
import type { AppReviewItem } from '../types/api'
import {
  BrainCircuit,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  MinusCircle,
  Loader2,
  Send,
  RefreshCw,
  Star,
  User,
} from 'lucide-react'

const FEATURES = [
  'SOS',
  'Lapor Kejadian',
  'GPS & Lokasi',
  'Layanan Darurat',
  'Feed Komunitas',
  'P3K',
  'Umum',
]

function getSentimentMeta(label: SentimentLabel | string) {
  switch (label) {
    case 'positif':
      return {
        label: 'Positif',
        bg: '#DCFCE7',
        color: '#15803D',
        bar: '#15803D',
        Icon: CheckCircle,
      }
    case 'negatif':
      return {
        label: 'Negatif',
        bg: '#FEE2E2',
        color: '#BA0022',
        bar: '#BA0022',
        Icon: AlertTriangle,
      }
    default:
      return {
        label: 'Netral',
        bg: '#FEF3C7',
        color: '#B45309',
        bar: '#D97706',
        Icon: MinusCircle,
      }
  }
}

function formatDateTime(iso: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function SentimenUlasanPage() {
  const { showSuccess, showError } = useToast()

  // Data ulasan dari backend (dikirim oleh user mobile)
  const [reviews, setReviews] = useState<AppReviewItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sentimentFilter, setSentimentFilter] = useState<'all' | SentimentLabel>('all')
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Panel uji manual model Hugging Face
  const [feature, setFeature] = useState('SOS')
  const [text, setText] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [testResult, setTestResult] = useState<SentimentResult | null>(null)

  const fetchReviews = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get<AppReviewItem[]>('/admin/reviews')
      setReviews(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat ulasan pengguna')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchReviews()
  }, [fetchReviews])

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return reviews.filter(r => {
      if (sentimentFilter !== 'all' && r.sentiment !== sentimentFilter) return false
      if (attentionOnly && !r.needs_attention) return false
      if (!q) return true
      return (
        r.content.toLowerCase().includes(q) ||
        r.feature.toLowerCase().includes(q) ||
        (r.user_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [reviews, sentimentFilter, attentionOnly, searchQuery])

  const handleAnalyzeManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) {
      showError('Masukkan teks ulasan terlebih dahulu.')
      return
    }
    setIsAnalyzing(true)
    try {
      const result = await analyzeSentiment(text)
      setTestResult(result)
      showSuccess(`Analisis selesai: Sentimen ${result.sentiment.toUpperCase()}`)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Gagal menganalisis sentimen')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const positiveCount = reviews.filter(r => r.sentiment === 'positif').length
  const neutralCount = reviews.filter(r => r.sentiment === 'netral').length
  const negativeCount = reviews.filter(r => r.sentiment === 'negatif').length

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="sentimen" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="dashboard"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari isi ulasan, fitur, atau nama pengguna..."
        />

        <main className="flex-1 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#131B2E]">Ulasan & Analisis Sentimen (ML)</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EAEDFF] text-[#0051D5] text-[11px] font-bold">
                  Alief123/Review_Ulasan
                </span>
              </div>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Daftar ulasan dari pengguna aplikasi mobile SIGAP yang otomatis diklasifikasikan menggunakan model Hugging Face.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchReviews()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E2E7FF] bg-white text-[#131B2E] hover:bg-[#F5F6FF] cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              Muat Ulang
            </button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Total Ulasan Masuk
              </div>
              <div className="text-2xl font-bold text-[#131B2E] mt-1">{reviews.length}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Positif
              </div>
              <div className="text-2xl font-bold text-[#15803D] mt-1">{positiveCount}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Netral
              </div>
              <div className="text-2xl font-bold text-[#B45309] mt-1">{neutralCount}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Negatif (Perlu Perhatian)
              </div>
              <div className="text-2xl font-bold text-[#BA0022] mt-1">{negativeCount}</div>
            </div>
          </div>

          {/* Inbox Ulasan Mobile */}
          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#EAEDFF] flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 'all', label: 'Semua' },
                    { value: 'positif', label: 'Positif' },
                    { value: 'netral', label: 'Netral' },
                    { value: 'negatif', label: 'Negatif' },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setSentimentFilter(tab.value)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: sentimentFilter === tab.value ? '#BA0022' : '#F5F6FF',
                      color: sentimentFilter === tab.value ? '#FFFFFF' : '#5C3F3E',
                      borderColor: sentimentFilter === tab.value ? '#BA0022' : '#E2E7FF',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex-1" />

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#131B2E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={attentionOnly}
                  onChange={e => setAttentionOnly(e.target.checked)}
                  style={{ accentColor: '#BA0022' }}
                />
                Hanya Perlu Perhatian
              </label>
            </div>

            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat ulasan dari pengguna...</span>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Belum ada ulasan masuk yang sesuai filter. Ulasan dikirim dari menu Profil di aplikasi mobile.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase text-[#5C3F3E]">
                      <th className="py-3 px-4">Pengguna</th>
                      <th className="py-3 px-4">Fitur & Rating</th>
                      <th className="py-3 px-4">Ulasan</th>
                      <th className="py-3 px-4">Sentimen</th>
                      <th className="py-3 px-4">Confidence</th>
                      <th className="py-3 px-4">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF]">
                    {filteredReviews.map(item => {
                      const meta = getSentimentMeta(item.sentiment)
                      return (
                        <tr key={item.id} className="hover:bg-[#FAF8FF]">
                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-1.5 font-semibold text-[#131B2E]">
                              <User size={13} className="text-[#0051D5]" />
                              {item.user_name || 'Pengguna SIGAP'}
                            </div>
                            {item.user_email && (
                              <div className="text-[11px] text-[#916F6D]">{item.user_email}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0051D5]">{item.feature}</div>
                            <div className="inline-flex items-center gap-1 text-[11px] text-[#B45309] font-semibold mt-0.5">
                              <Star size={11} className="fill-[#F59E0B] text-[#F59E0B]" />
                              {item.rating}/5
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#131B2E] max-w-md">{item.content}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{ backgroundColor: meta.bg, color: meta.color }}
                              >
                                {meta.label}
                              </span>
                              {item.needs_attention && (
                                <span className="text-[10px] font-bold text-[#BA0022]">
                                  Perlu Perhatian
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#131B2E]">
                            {(item.confidence * 100).toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-4 text-[#916F6D]">
                            {formatDateTime(item.created_at)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Uji Manual Model Hugging Face */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <BrainCircuit size={18} className="text-[#0051D5]" />
                <h2 className="text-sm font-bold text-[#131B2E]">Simulasi / Uji Langsung Model Hugging Face</h2>
              </div>

              <form onSubmit={handleAnalyzeManual} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#131B2E] mb-1">Fitur</label>
                    <select
                      value={feature}
                      onChange={e => setFeature(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                    >
                      {FEATURES.map(f => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#131B2E] mb-1">Teks Ulasan Uji</label>
                    <input
                      type="text"
                      value={text}
                      onChange={e => setText(e.target.value)}
                      placeholder="Contoh: Tombol SOS macet pas darurat..."
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#BA0022] hover:opacity-90 disabled:opacity-60 border-none cursor-pointer"
                >
                  {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  {isAnalyzing ? 'Menganalisis...' : 'Uji Model Hugging Face'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-[#BA0022]" />
                <h2 className="text-sm font-bold text-[#131B2E]">Hasil Uji Model</h2>
              </div>

              {!testResult ? (
                <div className="py-6 text-center text-xs text-[#916F6D]">
                  Belum ada hasil uji manual.
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  {(() => {
                    const meta = getSentimentMeta(testResult.sentiment)
                    const Icon = meta.Icon
                    return (
                      <div
                        className="p-3 rounded-xl flex items-center justify-between"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                      >
                        <div className="flex items-center gap-2">
                          <Icon size={18} />
                          <span className="font-bold text-sm">{meta.label}</span>
                        </div>
                        <span className="font-mono font-bold">
                          {(testResult.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                    )
                  })()}
                  <div className="space-y-1.5">
                    {(['positif', 'netral', 'negatif'] as SentimentLabel[]).map(key => {
                      const val = testResult.scores[key] ?? 0
                      const meta = getSentimentMeta(key)
                      return (
                        <div key={key} className="flex items-center gap-2">
                          <span className="w-14 font-medium text-[#5C3F3E]">{meta.label}</span>
                          <div className="flex-1 h-2 rounded-full bg-[#F5F6FF] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.round(val * 100)}%`, backgroundColor: meta.bar }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-[#131B2E]">
                            {(val * 100).toFixed(1)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
