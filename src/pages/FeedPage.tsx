import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import type { CommentItem, FeedPostItem, ReportStatus } from '../types/api'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Filter,
  MapPin,
  Clock,
  MessageCircle,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Trash2,
  Flame,
  Droplets,
  Car,
  HeartPulse,
  ShieldAlert,
  Info,
  Loader2,
  X,
} from 'lucide-react'

const PAGE_SIZE = 10

const REPORT_CATEGORIES = [
  'Kecelakaan',
  'Kebakaran',
  'Bencana Alam',
  'Medis Darurat',
  'Kriminalitas',
  'Lainnya',
] as const

function getCategoryStyle(category: string) {
  switch (category) {
    case 'Kebakaran':
      return { Icon: Flame, bg: '#FEE2E2', color: '#BA0022' }
    case 'Kecelakaan':
      return { Icon: Car, bg: '#FEF3C7', color: '#B45309' }
    case 'Bencana Alam':
      return { Icon: Droplets, bg: '#DBEAFE', color: '#1D4ED8' }
    case 'Medis Darurat':
      return { Icon: HeartPulse, bg: '#DCFCE7', color: '#15803D' }
    case 'Kriminalitas':
      return { Icon: ShieldAlert, bg: '#EDE9FE', color: '#7C3AED' }
    default:
      return { Icon: Info, bg: '#E5E7EB', color: '#4B5563' }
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

function getInitials(name: string) {
  if (!name || name === 'Anonim') return 'AN'
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function StatusBadge({ status, isHoax }: { status: ReportStatus; isHoax?: boolean }) {
  if (isHoax) {
    return (
      <span
        className="font-semibold rounded px-1.5 py-0.5 inline-flex items-center gap-1"
        style={{ fontSize: '10px', backgroundColor: '#FEE2E2', color: '#BA0022' }}
      >
        <AlertTriangle size={10} />
        Diduga Hoaks
      </span>
    )
  }
  const configs: Record<ReportStatus, { label: string; bg: string; color: string }> = {
    published: { label: 'Dipublikasikan', bg: '#DCFCE7', color: '#15803D' },
    pending_verification: { label: 'Menunggu Verifikasi', bg: '#FEF3C7', color: '#B45309' },
    rejected: { label: 'Ditolak', bg: '#FEE2E2', color: '#BA0022' },
  }
  const c = configs[status] || { label: status, bg: '#F3F4F6', color: '#6B7280' }
  return (
    <span
      className="font-semibold rounded px-1.5 py-0.5 inline-block"
      style={{ fontSize: '10px', backgroundColor: c.bg, color: c.color }}
    >
      {c.label}
    </span>
  )
}

function PostThumbnail({
  src,
  alt,
  category,
  className,
  style,
  iconSize = 22,
}: {
  src: string
  alt: string
  category: string
  className?: string
  style?: React.CSSProperties
  iconSize?: number
}) {
  const [failed, setFailed] = useState(false)
  const { Icon, bg, color } = getCategoryStyle(category)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center flex-shrink-0 ${className ?? ''}`}
        style={{ backgroundColor: bg, ...style }}
      >
        <Icon size={iconSize} style={{ color }} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover flex-shrink-0 ${className ?? ''}`}
      style={{ backgroundColor: bg, ...style }}
    />
  )
}

function FeedRow({
  post,
  isSelected,
  onClick,
}: {
  post: FeedPostItem
  isSelected: boolean
  onClick: () => void
}) {
  const { Icon: CategoryIcon } = getCategoryStyle(post.category)
  return (
    <tr
      onClick={onClick}
      className="cursor-pointer transition-colors hover:bg-[#FAF8FF]"
      style={{
        backgroundColor: isSelected ? '#FFF5F5' : 'transparent',
        borderLeft: isSelected ? '3px solid #BA0022' : '3px solid transparent',
        borderBottom: '1px solid #EAEDFF',
      }}
    >
      {/* INFO POSTINGAN & MEDIA */}
      <td className="py-3 pl-3 pr-2 align-top" style={{ minWidth: '220px', maxWidth: '260px' }}>
        <div className="flex gap-2.5">
          <PostThumbnail
            src={post.image_url}
            alt={post.title}
            category={post.category}
            className="rounded"
            style={{ width: '56px', height: '56px' }}
          />
          <div className="min-w-0">
            <div
              className="font-semibold leading-snug line-clamp-1"
              style={{ fontSize: '12px', color: '#131B2E', lineHeight: '16px', marginBottom: '2px' }}
            >
              {post.title}
            </div>
            <div
              className="line-clamp-2"
              style={{ fontSize: '11px', color: '#916F6D', lineHeight: '15px' }}
            >
              {post.description}
            </div>
            {post.reports > 0 && (
              <div
                className="flex items-center gap-0.5 mt-1 font-semibold"
                style={{ fontSize: '10px', color: '#BA0022' }}
              >
                <AlertTriangle size={9} />
                {post.reports} Laporan Warga
              </div>
            )}
          </div>
        </div>
      </td>

      {/* PELAPOR */}
      <td className="py-3 px-2 align-top" style={{ minWidth: '120px' }}>
        <div className="flex items-center gap-1.5">
          <div
            className="flex items-center justify-center rounded-full font-bold flex-shrink-0"
            style={{
              width: '24px',
              height: '24px',
              backgroundColor: post.author_name === 'Anonim' ? '#F3F4F6' : '#DCFCE7',
              color: post.author_name === 'Anonim' ? '#6B7280' : '#15803D',
              fontSize: '9px',
            }}
          >
            {getInitials(post.author_name)}
          </div>
          <div className="font-medium truncate" style={{ fontSize: '11px', color: '#131B2E' }}>
            {post.author_name}
          </div>
        </div>
      </td>

      {/* KATEGORI & LOKASI */}
      <td className="py-3 px-2 align-top" style={{ minWidth: '130px' }}>
        <div className="flex items-center gap-1 mb-1">
          <CategoryIcon size={12} style={{ color: '#5C3F3E' }} />
          <span className="font-medium" style={{ fontSize: '11px', color: '#131B2E' }}>
            {post.category}
          </span>
        </div>
        <div className="flex items-start gap-0.5" style={{ fontSize: '10px', color: '#916F6D' }}>
          <MapPin size={10} style={{ marginTop: '2px', flexShrink: 0 }} />
          <span className="font-mono">
            {post.latitude.toFixed(4)}, {post.longitude.toFixed(4)}
          </span>
        </div>
        <div className="flex items-center gap-0.5 mt-1" style={{ fontSize: '10px', color: '#916F6D' }}>
          <Clock size={9} />
          {post.time_ago || formatDateTime(post.created_at)}
        </div>
      </td>

      {/* INTERAKSI */}
      <td className="py-3 px-2 align-top" style={{ minWidth: '80px' }}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#15803D' }}>
            <ThumbsUp size={11} />
            {post.upvotes}
          </div>
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#B91C1C' }}>
            <ThumbsDown size={11} />
            {post.downvotes}
          </div>
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#0051D5' }}>
            <MessageCircle size={11} />
            {post.comments_count}
          </div>
        </div>
      </td>

      {/* STATUS */}
      <td className="py-3 px-2 align-top" style={{ minWidth: '110px' }}>
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={post.status} />
          {post.is_suspected_hoax && <StatusBadge status={post.status} isHoax />}
        </div>
      </td>
    </tr>
  )
}

function PreviewPanel({
  post,
  canModerate,
  canDelete,
  isBusy,
  onSetStatus,
  onDelete,
  onOpenComments,
}: {
  post: FeedPostItem
  canModerate: boolean
  canDelete: boolean
  isBusy: boolean
  onSetStatus: (post: FeedPostItem, status: ReportStatus) => void
  onDelete: (post: FeedPostItem) => void
  onOpenComments: (post: FeedPostItem) => void
}) {
  return (
    <div
      className="flex flex-col rounded-xl overflow-hidden flex-shrink-0 w-full lg:w-[320px]"
      style={{
        border: '1px solid #EAEDFF',
        backgroundColor: '#fff',
        boxShadow: '0 1px 6px rgba(80,80,160,0.07)',
      }}
    >
      {/* Panel header */}
      <div
        className="px-4 py-3 flex items-center justify-between flex-shrink-0"
        style={{ borderBottom: '1px solid #EAEDFF' }}
      >
        <div className="min-w-0">
          <div className="font-semibold" style={{ fontSize: '13px', color: '#131B2E' }}>
            Pratinjau Postingan Feed
          </div>
          <div
            className="truncate"
            style={{
              fontSize: '10px',
              color: '#916F6D',
              fontFamily: 'Liberation Mono, Courier New, monospace',
            }}
          >
            {post.id}
          </div>
        </div>
      </div>

      {/* Alert */}
      {(post.is_suspected_hoax || post.reports > 0) && (
        <div
          className="mx-3 mt-3 p-3 rounded-lg flex items-start gap-2"
          style={{ backgroundColor: '#FFF0F0', border: '1px solid #FFDAD6' }}
        >
          <AlertTriangle size={13} style={{ color: '#BA0022', flexShrink: 0, marginTop: '1px' }} />
          <p style={{ fontSize: '11px', color: '#BA0022', lineHeight: '15px', margin: 0 }}>
            <strong>Perlu Tinjauan:</strong>{' '}
            {post.reports > 0
              ? `${post.reports} warga melaporkan postingan ini.`
              : `Menerima ${post.downvotes} downvote.`}
            {' '}Silakan verifikasi atau turunkan postingan.
          </p>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-4">
        {/* Reporter info */}
        <div className="flex items-center gap-2 mb-2.5">
          <div
            className="flex items-center justify-center rounded-full font-bold flex-shrink-0"
            style={{
              width: '32px',
              height: '32px',
              backgroundColor: post.author_name === 'Anonim' ? '#F3F4F6' : '#E2E7FF',
              color: post.author_name === 'Anonim' ? '#6B7280' : '#5C3F3E',
              fontSize: '11px',
            }}
          >
            {getInitials(post.author_name)}
          </div>
          <div className="min-w-0">
            <div className="font-semibold truncate" style={{ fontSize: '12px', color: '#131B2E' }}>
              {post.author_name}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Clock size={9} style={{ color: '#916F6D' }} />
              <span style={{ fontSize: '10px', color: '#916F6D' }}>
                {formatDateTime(post.created_at, post.time_ago)}
              </span>
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          <StatusBadge status={post.status} />
          {post.is_suspected_hoax && <StatusBadge status={post.status} isHoax />}
        </div>

        {/* Post title */}
        <div
          className="font-bold mb-1.5"
          style={{ fontSize: '13px', lineHeight: '18px', color: '#131B2E' }}
        >
          {post.title}
        </div>

        {/* Description */}
        <div className="mb-3" style={{ fontSize: '12px', lineHeight: '18px', color: '#5C3F3E' }}>
          {post.description}
        </div>

        {/* Photo */}
        <div className="rounded-lg overflow-hidden mb-3 border border-[#EAEDFF]">
          <PostThumbnail
            src={post.image_url}
            alt={post.title}
            category={post.category}
            className="w-full"
            style={{ height: '160px' }}
            iconSize={32}
          />
        </div>

        {/* Geotag */}
        <div
          className="flex items-start gap-2 p-2.5 rounded-lg mb-3"
          style={{ backgroundColor: '#F5F6FF', border: '1px solid #E2E7FF' }}
        >
          <MapPin size={12} style={{ color: '#BA0022', marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div className="font-mono font-medium" style={{ fontSize: '11px', color: '#131B2E' }}>
              {post.latitude}, {post.longitude}
            </div>
            <div style={{ fontSize: '10px', color: '#916F6D' }}>{post.category}</div>
          </div>
        </div>

        {/* Stats */}
        <div
          className="flex items-center gap-4 py-2 mb-3"
          style={{ borderTop: '1px solid #EAEDFF', borderBottom: '1px solid #EAEDFF' }}
        >
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#15803D' }}>
            <ThumbsUp size={12} />
            {post.upvotes}
          </div>
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#B91C1C' }}>
            <ThumbsDown size={12} />
            {post.downvotes}
          </div>
          <div className="flex items-center gap-1" style={{ fontSize: '11px', color: '#0051D5' }}>
            <MessageCircle size={12} />
            {post.comments_count}
          </div>
          {post.reports > 0 && (
            <div className="flex items-center gap-1 font-semibold" style={{ fontSize: '11px', color: '#BA0022' }}>
              <AlertTriangle size={12} />
              {post.reports}
            </div>
          )}
        </div>

        {/* Moderation actions */}
        <div
          className="font-semibold mb-2 tracking-widest"
          style={{ fontSize: '10px', letterSpacing: '0.08em', color: '#916F6D' }}
        >
          AKSI MODERASI OPERATOR
        </div>

        <div className="flex flex-col gap-2">
          {canModerate && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSetStatus(post, 'rejected')}
                className="w-full font-semibold rounded-lg flex items-center justify-center gap-2 py-2 transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: '#BA0022',
                  color: '#fff',
                  border: 'none',
                  cursor: isBusy ? 'not-allowed' : 'pointer',
                  fontSize: '12px',
                }}
              >
                <XCircle size={14} />
                Turunkan Post
              </button>
              <button
                type="button"
                disabled={isBusy || post.status === 'published'}
                onClick={() => onSetStatus(post, 'published')}
                className="w-full font-semibold rounded-lg flex items-center justify-center gap-2 py-2 transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: '#0051D5',
                  color: '#fff',
                  border: 'none',
                  cursor: isBusy || post.status === 'published' ? 'not-allowed' : 'pointer',
                  fontSize: '12px',
                }}
              >
                <CheckCircle size={14} />
                Konfirmasi Valid
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onOpenComments(post)}
            className="w-full font-semibold rounded-lg flex items-center justify-center gap-2 py-2 transition-colors hover:bg-slate-200"
            style={{
              backgroundColor: '#E2E7FF',
              color: '#0051D5',
              border: '1px solid #C7CEFF',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            <MessageCircle size={14} />
            Tinjau {post.comments_count} Komentar
          </button>
          {canDelete && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onDelete(post)}
              title="Hapus postingan"
              className="w-full font-semibold rounded-lg flex items-center justify-center gap-2 py-2 transition-colors hover:bg-red-100 disabled:opacity-50"
              style={{
                backgroundColor: '#FFF0F0',
                color: '#BA0022',
                border: '1px solid #FFDAD6',
                cursor: isBusy ? 'not-allowed' : 'pointer',
                fontSize: '12px',
              }}
            >
              <Trash2 size={14} />
              Hapus Postingan
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function FeedPage() {
  const { hasPermission } = useAuth()
  const { showSuccess, showError } = useToast()

  const canModerate = hasPermission('report.moderate')
  const canDeletePost = hasPermission('report.delete')
  const canDeleteComment = hasPermission('comment.delete')

  const [posts, setPosts] = useState<FeedPostItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)

  // Modal komentar
  const [commentsPost, setCommentsPost] = useState<FeedPostItem | null>(null)
  const [comments, setComments] = useState<CommentItem[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)

  const fetchFeed = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get<FeedPostItem[]>('/community/feed?limit=50')
      const list = Array.isArray(res.data) ? res.data : []
      setPosts(list)
      setSelectedPostId(prev => {
        if (prev && list.some(p => p.id === prev)) return prev
        return list[0]?.id ?? null
      })
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat feed komunitas')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchFeed()
  }, [fetchFeed])

  const displayedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return posts.filter(post => {
      if (categoryFilter !== 'all' && post.category !== categoryFilter) return false
      if (statusFilter === 'hoax' && !post.is_suspected_hoax) return false
      if (
        (statusFilter === 'published' || statusFilter === 'pending_verification') &&
        post.status !== statusFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.author_name.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      )
    })
  }, [posts, categoryFilter, statusFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(displayedPosts.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedPosts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return displayedPosts.slice(start, start + PAGE_SIZE)
  }, [displayedPosts, safePage])

  const selectedPost = useMemo(
    () => displayedPosts.find(p => p.id === selectedPostId) ?? paginatedPosts[0] ?? null,
    [displayedPosts, paginatedPosts, selectedPostId],
  )

  const reportedOrHoaxCount = useMemo(
    () => posts.filter(p => p.is_suspected_hoax || p.reports > 0).length,
    [posts],
  )
  const pendingCount = useMemo(
    () => posts.filter(p => p.status === 'pending_verification').length,
    [posts],
  )

  const handleSetStatus = async (post: FeedPostItem, status: ReportStatus) => {
    if (status === 'rejected') {
      const ok = window.confirm(
        `Turunkan postingan "${post.title}" dari feed komunitas? Data akan tetap tersimpan di menu Data Report Kejadian (tab Ditolak).`,
      )
      if (!ok) return
    }
    setIsBusy(true)
    try {
      const res = await api.patch(`/admin/reports/${post.id}/status`, { status })
      showSuccess(
        res.message ||
          (status === 'rejected'
            ? 'Postingan berhasil diturunkan dari feed.'
            : 'Postingan berhasil dikonfirmasi valid.'),
      )
      await fetchFeed()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memperbarui status postingan')
    } finally {
      setIsBusy(false)
    }
  }

  const handleDeletePost = async (post: FeedPostItem) => {
    const ok = window.confirm(
      `Hapus postingan "${post.title}"? Postingan akan di-soft delete dan hilang dari feed komunitas.`,
    )
    if (!ok) return
    setIsBusy(true)
    try {
      const res = await api.delete(`/reports/${post.id}`)
      showSuccess(res.message || 'Postingan berhasil dihapus.')
      if (commentsPost?.id === post.id) setCommentsPost(null)
      await fetchFeed()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus postingan')
    } finally {
      setIsBusy(false)
    }
  }

  const loadComments = useCallback(
    async (post: FeedPostItem) => {
      setCommentsLoading(true)
      try {
        const res = await api.get<CommentItem[]>(`/community/posts/${post.id}/comments`)
        setComments(Array.isArray(res.data) ? res.data : [])
      } catch (err) {
        setComments([])
        showError(err instanceof ApiError ? err.message : 'Gagal memuat komentar')
      } finally {
        setCommentsLoading(false)
      }
    },
    [showError],
  )

  const handleOpenComments = (post: FeedPostItem) => {
    setCommentsPost(post)
    setComments([])
    void loadComments(post)
  }

  const handleDeleteComment = async (comment: CommentItem) => {
    if (!commentsPost) return
    const ok = window.confirm(`Hapus komentar dari "${comment.author_name || 'Pengguna'}"?`)
    if (!ok) return
    setDeletingCommentId(comment.id)
    try {
      const res = await api.delete(`/community/comments/${comment.id}`)
      showSuccess(res.message || 'Komentar berhasil dihapus.')
      setComments(prev => prev.filter(c => c.id !== comment.id))
      setPosts(prev =>
        prev.map(p =>
          p.id === commentsPost.id
            ? { ...p, comments_count: Math.max(0, p.comments_count - 1) }
            : p,
        ),
      )
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus komentar')
    } finally {
      setDeletingCommentId(null)
    }
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="feed" />

      <div className="flex flex-col flex-1 min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={val => {
            setSearchQuery(val)
            setCurrentPage(1)
          }}
          searchPlaceholder="Cari judul, deskripsi, pelapor, atau kategori postingan..."
        />

        {/* Main */}
        <main className="flex-1 p-6">
          {/* Page heading */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <div
                className="font-semibold mb-1 tracking-widest"
                style={{ fontSize: '11px', letterSpacing: '0.1em', color: '#916F6D' }}
              >
                LINIMASA PUBLIK
              </div>
              <h1 className="font-bold text-2xl text-[#131B2E]">Kelola Postingan Feed</h1>
            </div>
            <button
              type="button"
              onClick={() => void fetchFeed()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E2E7FF] bg-white text-[#131B2E] hover:bg-[#F5F6FF] cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              Muat Ulang
            </button>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            {[
              {
                title: 'TOTAL POSTINGAN AKTIF',
                value: posts.length,
                sub: 'Tampil di feed warga (maks. 50)',
                color: '#131B2E',
              },
              {
                title: 'DILAPORKAN / DIDUGA HOAKS',
                value: reportedOrHoaxCount,
                sub: 'Perlu tinjauan operator',
                color: '#BA0022',
              },
              {
                title: 'MENUNGGU VERIFIKASI',
                value: pendingCount,
                sub: 'Belum dikonfirmasi valid',
                color: '#B45309',
              },
            ].map(card => (
              <div
                key={card.title}
                className="rounded-xl flex flex-col justify-between bg-white border border-[#EAEDFF] p-5 shadow-xs"
              >
                <div>
                  <div
                    className="font-semibold tracking-widest mb-1"
                    style={{ fontSize: '10px', color: '#916F6D', letterSpacing: '0.08em' }}
                  >
                    {card.title}
                  </div>
                  <div
                    className="font-bold"
                    style={{ fontSize: '30px', lineHeight: '36px', color: card.color }}
                  >
                    {card.value}
                  </div>
                </div>
                <div className="mt-1" style={{ fontSize: '11px', color: '#916F6D' }}>
                  {card.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E7FF',
                fontSize: '12px',
                color: '#5C3F3E',
              }}
            >
              <Filter size={13} style={{ color: '#916F6D' }} />
              <select
                value={categoryFilter}
                onChange={e => {
                  setCategoryFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="bg-transparent outline-none cursor-pointer font-medium"
                style={{ fontSize: '12px', color: '#5C3F3E' }}
              >
                <option value="all">Semua Kategori</option>
                {REPORT_CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} style={{ color: '#916F6D' }} />
            </div>

            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E7FF',
                fontSize: '12px',
                color: '#5C3F3E',
              }}
            >
              <Filter size={13} style={{ color: '#916F6D' }} />
              <select
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="bg-transparent outline-none cursor-pointer font-medium"
                style={{ fontSize: '12px', color: '#5C3F3E' }}
              >
                <option value="all">Semua Status</option>
                <option value="pending_verification">Menunggu Verifikasi</option>
                <option value="published">Dipublikasikan</option>
                <option value="hoax">Diduga Hoaks</option>
              </select>
              <ChevronDown size={13} style={{ color: '#916F6D' }} />
            </div>
          </div>

          {/* Workspace */}
          {isLoading ? (
            <div className="bg-white rounded-xl border border-[#EAEDFF] p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
              <Loader2 size={24} className="animate-spin text-[#BA0022]" />
              <span className="text-xs font-medium">Memuat postingan feed komunitas...</span>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              {/* Left: Table panel */}
              <div className="flex-1 min-w-0 w-full rounded-xl flex flex-col overflow-hidden bg-white border border-[#EAEDFF] shadow-xs">
                <div
                  className="flex items-center justify-between px-4 py-3 flex-shrink-0"
                  style={{ borderBottom: '1px solid #EAEDFF' }}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold" style={{ fontSize: '13px', color: '#131B2E' }}>
                      Daftar Postingan Komunitas
                    </span>
                    <span
                      className="font-semibold px-2 py-0.5 rounded-full"
                      style={{ fontSize: '10px', backgroundColor: '#E2E7FF', color: '#5C3F3E' }}
                    >
                      {displayedPosts.length} Data
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F9FAFE' }}>
                        {[
                          'INFO POSTINGAN & MEDIA',
                          'PELAPOR / WARGA',
                          'KATEGORI & LOKASI',
                          'INTERAKSI',
                          'STATUS',
                        ].map(col => (
                          <th
                            key={col}
                            className="text-left font-semibold tracking-wider"
                            style={{
                              fontSize: '10px',
                              letterSpacing: '0.07em',
                              color: '#916F6D',
                              padding: '10px 8px',
                              borderBottom: '1px solid #EAEDFF',
                            }}
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPosts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-10 text-xs text-[#916F6D]">
                            Tidak ada postingan yang sesuai dengan filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedPosts.map(post => (
                          <FeedRow
                            key={post.id}
                            post={post}
                            isSelected={selectedPost?.id === post.id}
                            onClick={() => setSelectedPostId(post.id)}
                          />
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {displayedPosts.length > 0 && (
                  <div
                    className="flex items-center justify-between px-4 py-3 flex-shrink-0 text-xs"
                    style={{ borderTop: '1px solid #EAEDFF' }}
                  >
                    <span style={{ color: '#916F6D' }}>
                      Halaman {safePage} dari {totalPages} ({displayedPosts.length} postingan)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        className="p-1.5 rounded-lg bg-[#F5F6FF] border border-[#E2E7FF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        className="p-1.5 rounded-lg bg-[#F5F6FF] border border-[#E2E7FF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Preview panel */}
              {selectedPost && (
                <PreviewPanel
                  post={selectedPost}
                  canModerate={canModerate}
                  canDelete={canDeletePost}
                  isBusy={isBusy}
                  onSetStatus={(p, s) => void handleSetStatus(p, s)}
                  onDelete={p => void handleDeletePost(p)}
                  onOpenComments={handleOpenComments}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modal Tinjau Komentar */}
      {commentsPost && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-xl border border-[#EAEDFF] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEDFF]">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#131B2E]">Komentar Warga</h2>
                <p className="text-[11px] text-[#916F6D] truncate">{commentsPost.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setCommentsPost(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer bg-transparent border-none text-[#5C3F3E]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-2.5 text-xs">
              {commentsLoading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                  <Loader2 size={20} className="animate-spin text-[#BA0022]" />
                  <span>Memuat komentar...</span>
                </div>
              ) : comments.length === 0 ? (
                <div className="py-8 text-center text-[#916F6D]">
                  Belum ada komentar pada postingan ini.
                </div>
              ) : (
                comments.map(c => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-[#FAF8FF] border border-[#EAEDFF] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-[#131B2E]">
                          {c.author_name || 'Pengguna'}
                        </span>
                        <span className="text-[10px] text-[#916F6D]">
                          {formatDateTime(c.created_at, c.time_ago)}
                        </span>
                      </div>
                      <p className="text-[#5C3F3E] leading-relaxed break-words">{c.text}</p>
                    </div>
                    {canDeleteComment && (
                      <button
                        type="button"
                        disabled={deletingCommentId === c.id}
                        onClick={() => void handleDeleteComment(c)}
                        title="Hapus komentar"
                        className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 disabled:opacity-50 border-none cursor-pointer flex-shrink-0"
                      >
                        {deletingCommentId === c.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-[#EAEDFF] flex justify-end">
              <button
                type="button"
                onClick={() => setCommentsPost(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F5F6FF] text-[#5C3F3E] border border-[#E2E7FF] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
