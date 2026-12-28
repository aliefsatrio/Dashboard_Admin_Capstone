import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useToast } from '../contexts/ToastContext'
import type { AdminReportItem, CommentItem, ReportStatus } from '../types/api'
import {
  AlertTriangle,
  Clock,
  MapPin,
  User,
  CheckCircle,
  XCircle,
  Loader2,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Flag,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const PAGE_SIZE = 10

function formatStatusBadge(status: ReportStatus) {
  switch (status) {
    case 'pending_verification':
      return { label: 'Menunggu Verifikasi', bg: '#FEF3C7', color: '#B45309' }
    case 'published':
      return { label: 'Dipublikasikan', bg: '#DCFCE7', color: '#15803D' }
    case 'rejected':
      return { label: 'Ditolak', bg: '#FEE2E2', color: '#B91C1C' }
  }
}

function formatDateTime(iso?: string, fallback?: string) {
  if (!iso) return fallback || '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return fallback || iso
  }
}

export default function ModerasiLaporanPage() {
  const { showSuccess, showError } = useToast()
  const [reports, setReports] = useState<AdminReportItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [comments, setComments] = useState<CommentItem[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)

  const fetchReports = useCallback(async () => {
    setIsLoading(true)
    try {
      const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : ''
      const res = await api.get<AdminReportItem[]>(`/admin/reports${qs}`)
      const list = Array.isArray(res.data) ? res.data : []
      setReports(list)
      setSelectedId(prev => {
        if (prev && list.some(r => r.id === prev)) return prev
        return list[0]?.id ?? null
      })
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data laporan kejadian')
    } finally {
      setIsLoading(false)
    }
  }, [statusFilter, showError])

  useEffect(() => {
    setPage(1)
    void fetchReports()
  }, [fetchReports])

  const categories = useMemo(() => {
    const set = new Set(reports.map(r => r.category))
    return Array.from(set).sort()
  }, [reports])

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return reports.filter(r => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false
      if (!q) return true
      return (
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.address ?? '').toLowerCase().includes(q) ||
        r.author_name.toLowerCase().includes(q)
      )
    })
  }, [reports, categoryFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE))
  const paginatedReports = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredReports.slice(start, start + PAGE_SIZE)
  }, [filteredReports, page])

  const selectedReport = useMemo(
    () => filteredReports.find(r => r.id === selectedId) ?? paginatedReports[0] ?? null,
    [filteredReports, paginatedReports, selectedId],
  )

  useEffect(() => {
    if (!selectedReport) {
      setComments([])
      return
    }
    let cancelled = false
    setCommentsLoading(true)
    api
      .get<CommentItem[]>(`/community/posts/${selectedReport.id}/comments`)
      .then(res => {
        if (!cancelled) {
          setComments(Array.isArray(res.data) ? res.data : [])
        }
      })
      .catch(() => {
        if (!cancelled) setComments([])
      })
      .finally(() => {
        if (!cancelled) setCommentsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedReport?.id])

  const handleUpdateStatus = async (id: string, status: ReportStatus) => {
    setIsUpdating(true)
    try {
      const res = await api.patch(`/admin/reports/${id}/status`, { status })
      showSuccess(res.message || 'Status laporan berhasil diperbarui.')
      await fetchReports()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memperbarui status laporan')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="moderasi" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={val => {
            setSearchQuery(val)
            setPage(1)
          }}
          searchPlaceholder="Cari kategori, lokasi, pelapor, atau deskripsi kejadian..."
        />

        <main className="flex-1 p-6 space-y-5">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">Data Report Kejadian</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Daftar laporan kejadian darurat warga beserta detail bukti foto, interaksi komunitas, dan moderasi status.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchReports()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E2E7FF] bg-white text-[#131B2E] hover:bg-[#F5F6FF] cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              Muat Ulang
            </button>
          </div>

          {/* Filter Bar */}
          <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { value: 'all', label: 'Semua' },
                  { value: 'pending_verification', label: 'Menunggu' },
                  { value: 'published', label: 'Dipublikasikan' },
                  { value: 'rejected', label: 'Ditolak' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: statusFilter === tab.value ? '#BA0022' : '#F5F6FF',
                    color: statusFilter === tab.value ? '#FFFFFF' : '#5C3F3E',
                    borderColor: statusFilter === tab.value ? '#BA0022' : '#E2E7FF',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1" />

            <select
              value={categoryFilter}
              onChange={e => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#F5F6FF] border border-[#E2E7FF] text-[#131B2E] outline-none"
            >
              <option value="all">Semua Kategori</option>
              {categories.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Split Master-Detail */}
          {isLoading ? (
            <div className="bg-white rounded-xl border border-[#EAEDFF] p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
              <Loader2 size={24} className="animate-spin text-[#BA0022]" />
              <span className="text-xs font-medium">Memuat laporan kejadian...</span>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#EAEDFF] p-12 text-center text-xs text-[#916F6D]">
              Tidak ada laporan kejadian yang ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* List */}
              <div className="lg:col-span-5 space-y-3">
                {paginatedReports.map(report => {
                  const badge = formatStatusBadge(report.status)
                  const isSelected = selectedReport?.id === report.id
                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() => setSelectedId(report.id)}
                      className="w-full text-left bg-white rounded-xl p-4 border transition-all cursor-pointer block"
                      style={{
                        borderColor: isSelected ? '#BA0022' : '#EAEDFF',
                        boxShadow: isSelected ? '0 0 0 2px rgba(186,0,34,0.12)' : undefined,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded bg-[#EAEDFF] text-[#0051D5] text-[10px] font-bold">
                          {report.category}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: badge.bg, color: badge.color }}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-[#131B2E] line-clamp-2 mb-2">
                        {report.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#916F6D]">
                        <span className="inline-flex items-center gap-1">
                          <User size={11} />
                          {report.is_anonymous ? `${report.author_name} (Anonim)` : report.author_name}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} />
                          {formatDateTime(report.created_at)}
                        </span>
                      </div>

                      {report.is_suspected_hoax && (
                        <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF3CD] text-[#815100] text-[10px] font-bold">
                          <AlertTriangle size={11} /> Diduga Hoaks
                        </div>
                      )}
                    </button>
                  )
                })}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 border border-[#EAEDFF] text-xs">
                    <span className="text-[#5C3F3E]">
                      Halaman {page} dari {totalPages} ({filteredReports.length} laporan)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        className="p-1.5 rounded-lg bg-[#F5F6FF] border border-[#E2E7FF] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        className="p-1.5 rounded-lg bg-[#F5F6FF] border border-[#E2E7FF] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Detail Panel */}
              {selectedReport && (
                <div className="lg:col-span-7 bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
                  <div className="p-5 border-b border-[#EAEDFF] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-[#EAEDFF] text-[#0051D5] text-xs font-bold">
                          {selectedReport.category}
                        </span>
                        {selectedReport.is_suspected_hoax && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF3CD] text-[#815100] text-xs font-bold">
                            <AlertTriangle size={12} /> Diduga Hoaks
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#916F6D] mt-1 font-mono">
                        ID: {selectedReport.id}
                      </div>
                    </div>

                    <span
                      className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: formatStatusBadge(selectedReport.status).bg,
                        color: formatStatusBadge(selectedReport.status).color,
                      }}
                    >
                      {formatStatusBadge(selectedReport.status).label}
                    </span>
                  </div>

                  <div className="p-5 space-y-5 text-xs">
                    {/* Photo */}
                    <div className="rounded-xl overflow-hidden bg-[#F5F6FF] border border-[#EAEDFF]">
                      <img
                        src={selectedReport.image_url}
                        alt={selectedReport.category}
                        className="w-full max-h-72 object-cover"
                      />
                    </div>

                    {/* Description & Meta */}
                    <div>
                      <h3 className="font-bold text-[#131B2E] mb-1">Deskripsi Kejadian</h3>
                      <p className="text-[#5C3F3E] leading-relaxed">{selectedReport.description}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF8FF] p-3.5 rounded-xl border border-[#EAEDFF]">
                      <div className="flex items-start gap-2">
                        <User size={14} className="text-[#0051D5] mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="text-[10px] text-[#916F6D] uppercase font-semibold">Pelapor</div>
                          <div className="font-semibold text-[#131B2E]">
                            {selectedReport.author_name}{' '}
                            {selectedReport.is_anonymous ? '(Anonim di feed)' : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock size={14} className="text-[#0051D5] mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="text-[10px] text-[#916F6D] uppercase font-semibold">Waktu Lapor</div>
                          <div className="font-semibold text-[#131B2E]">
                            {formatDateTime(selectedReport.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 sm:col-span-2">
                        <MapPin size={14} className="text-[#BA0022] mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="text-[10px] text-[#916F6D] uppercase font-semibold">Lokasi</div>
                          <div className="font-semibold text-[#131B2E]">
                            {selectedReport.address || 'Alamat tidak dicantumkan'}
                          </div>
                          {selectedReport.latitude !== undefined && selectedReport.longitude !== undefined && (
                            <div className="text-[11px] font-mono text-[#5C3F3E] mt-0.5">
                              Koordinat: {selectedReport.latitude}, {selectedReport.longitude}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Community Metrics */}
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] font-semibold">
                        <ThumbsUp size={13} /> {selectedReport.upvotes} Upvote
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] font-semibold">
                        <ThumbsDown size={13} /> {selectedReport.downvotes} Downvote
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEF3C7] text-[#B45309] font-semibold">
                        <Flag size={13} /> {selectedReport.reports} Flag
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAEDFF] text-[#0051D5] font-semibold">
                        <MessageCircle size={13} /> {selectedReport.comments_count} Komentar
                      </span>
                    </div>

                    {/* Moderation Actions */}
                    <div className="pt-3 border-t border-[#EAEDFF] flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#131B2E] mr-2">Ubah Status:</span>
                      <button
                        type="button"
                        disabled={isUpdating || selectedReport.status === 'published'}
                        onClick={() => void handleUpdateStatus(selectedReport.id, 'published')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#15803D] text-white hover:opacity-90 disabled:opacity-40 border-none cursor-pointer"
                      >
                        <CheckCircle size={14} /> Publikasikan
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating || selectedReport.status === 'pending_verification'}
                        onClick={() =>
                          void handleUpdateStatus(selectedReport.id, 'pending_verification')
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#FEF3C7] text-[#B45309] hover:opacity-90 disabled:opacity-40 border border-[#FDE68A] cursor-pointer"
                      >
                        <Clock size={14} /> Pending
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating || selectedReport.status === 'rejected'}
                        onClick={() => void handleUpdateStatus(selectedReport.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#BA0022] text-white hover:opacity-90 disabled:opacity-40 border-none cursor-pointer"
                      >
                        <XCircle size={14} /> Tolak
                      </button>
                    </div>

                    {/* Comments */}
                    <div className="pt-3 border-t border-[#EAEDFF]">
                      <h4 className="font-bold text-[#131B2E] mb-2">Komentar Warga</h4>
                      {commentsLoading ? (
                        <div className="text-[#916F6D] flex items-center gap-2">
                          <Loader2 size={14} className="animate-spin" /> Memuat komentar...
                        </div>
                      ) : comments.length === 0 ? (
                        <div className="text-[#916F6D]">Belum ada komentar pada laporan ini.</div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {comments.map(c => (
                            <div
                              key={c.id}
                              className="p-2.5 rounded-lg bg-[#FAF8FF] border border-[#EAEDFF]"
                            >
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="font-semibold text-[#131B2E]">{c.author_name}</span>
                                <span className="text-[#916F6D]">
                                  {formatDateTime(c.created_at, c.time_ago)}
                                </span>
                              </div>
                              <p className="text-[#5C3F3E]">{c.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
