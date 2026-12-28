import { Search, Bell } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

type HeaderVariant = 'dashboard' | 'feed' | 'verifikasi'

interface HeaderProps {
  variant?: HeaderVariant
  searchValue?: string
  onSearchChange?: (val: string) => void
  searchPlaceholder?: string
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export default function Header({
  variant = 'feed',
  searchValue,
  onSearchChange,
  searchPlaceholder,
}: HeaderProps) {
  const { user } = useAuth()
  const isDashboard = variant === 'dashboard'

  const placeholder =
    searchPlaceholder ||
    (isDashboard
      ? 'Cari laporan, warga, atau instansi...'
      : 'Cari data di halaman ini...')

  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const displayName = user?.full_name || 'Administrator'
  const displayRole = user?.roles?.length ? user.roles.join(', ') : 'admin'

  return (
    <header
      className="flex items-center gap-4 px-6 flex-shrink-0 sticky top-0 z-20"
      style={{
        height: '64px',
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #EAEDFF',
        boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
      }}
    >
      {/* Search */}
      <div
        className="flex items-center gap-2 flex-1 max-w-sm rounded-lg px-3"
        style={{ backgroundColor: '#F5F6FF', height: '36px', border: '1px solid #E2E7FF' }}
      >
        <Search size={14} style={{ color: '#916F6D', flexShrink: 0 }} />
        <input
          type="text"
          value={searchValue ?? ''}
          onChange={e => onSearchChange?.(e.target.value)}
          placeholder={placeholder}
          disabled={!onSearchChange}
          className="flex-1 bg-transparent outline-none disabled:opacity-70"
          style={{ fontSize: '12px', color: '#5C3F3E' }}
        />
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Server status */}
      <div className="hidden md:flex items-center gap-1.5">
        <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }} />
        <span style={{ fontSize: '11px', color: '#5C3F3E', lineHeight: '16px' }}>API Terhubung</span>
      </div>

      {/* Date */}
      <span
        className="hidden sm:inline font-medium"
        style={{ fontSize: '12px', color: '#916F6D', lineHeight: '16px' }}
      >
        {dateLabel}
      </span>

      {/* Notification */}
      <button
        type="button"
        className="relative flex items-center justify-center rounded-lg transition-colors hover:bg-slate-100"
        style={{
          width: '36px',
          height: '36px',
          backgroundColor: '#F5F6FF',
          border: '1px solid #E2E7FF',
          cursor: 'pointer',
        }}
        title="Notifikasi"
      >
        <Bell size={16} style={{ color: '#5C3F3E' }} />
      </button>

      {/* Avatar Profile */}
      <div
        className="flex items-center justify-center rounded-full font-bold shadow-sm"
        style={{
          width: '36px',
          height: '36px',
          backgroundColor: '#BA0022',
          color: '#fff',
          fontSize: '13px',
          flexShrink: 0,
        }}
        title={`${displayName} (${displayRole})`}
      >
        {getInitials(displayName)}
      </div>
    </header>
  )
}
