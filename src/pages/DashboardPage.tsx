import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import type {
  AdminReportItem,
  EmergencyServiceAdmin,
  MonthlyStatItem,
  NationalHotline,
  UserView,
} from '../types/api'
import {
  FileSearch,
  Phone,
  PhoneCall,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  Loader2,
  RefreshCw,
  ArrowRight,
  BarChart3,
} from 'lucide-react'

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const { showError } = useToast()

  const [reports, setReports] = useState<AdminReportItem[]>([])
  const [services, setServices] = useState<EmergencyServiceAdmin[]>([])
  const [hotlines, setHotlines] = useState<NationalHotline[]>([])
  const [users, setUsers] = useState<UserView[]>([])
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStatItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchOverview = useCallback(async () => {
    setIsLoading(true)
    try {
      const [reportsRes, servicesRes, hotlinesRes, usersRes, statsRes] = await Promise.all([
        hasPermission('report.moderate')
          ? api.get<AdminReportItem[]>('/admin/reports').catch(() => ({ data: [] as AdminReportItem[] }))
          : Promise.resolve({ data: [] as AdminReportItem[] }),
        hasPermission('service.edit')
          ? api.get<EmergencyServiceAdmin[]>('/admin/services').catch(() => ({ data: [] as EmergencyServiceAdmin[] }))
          : Promise.resolve({ data: [] as EmergencyServiceAdmin[] }),
        hasPermission('service.view')
          ? api.get<NationalHotline[]>('/admin/national-hotlines').catch(() => ({ data: [] as NationalHotline[] }))
          : Promise.resolve({ data: [] as NationalHotline[] }),
        hasPermission('user.manage')
          ? api.get<UserView[]>('/users').catch(() => ({ data: [] as UserView[] }))
          : Promise.resolve({ data: [] as UserView[] }),
        hasPermission('stats.view_all')
          ? api.get<MonthlyStatItem[]>('/stats/monthly?scope=all').catch(() => ({ data: [] as MonthlyStatItem[] }))
          : Promise.resolve({ data: [] as MonthlyStatItem[] }),
      ])

      setReports(Array.isArray(reportsRes.data) ? reportsRes.data : [])
      setServices(Array.isArray(servicesRes.data) ? servicesRes.data : [])
      setHotlines(Array.isArray(hotlinesRes.data) ? hotlinesRes.data : [])
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : [])
      setMonthlyStats(Array.isArray(statsRes.data) ? statsRes.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat ringkasan dashboard')
    } finally {
      setIsLoading(false)
    }
  }, [hasPermission, showError])

  useEffect(() => {
    void fetchOverview()
  }, [fetchOverview])

  const pendingReports = useMemo(
    () => reports.filter(r => r.status === 'pending_verification'),
    [reports],
  )
  const hoaxSuspectReports = useMemo(
    () => reports.filter(r => r.is_suspected_hoax),
    [reports],
  )
  const activeServices = useMemo(() => services.filter(s => s.is_active), [services])
  const maxMonthTotal = useMemo(
    () => Math.max(1, ...monthlyStats.map(m => m.total)),
    [monthlyStats],
  )

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="dashboard" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header variant="dashboard" />

        <main className="flex-1 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">Dashboard Ringkasan SIGAP</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Ringkasan data operasional real-time dari server API Sigap_Backend.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchOverview()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E2E7FF] bg-white text-[#131B2E] hover:bg-[#F5F6FF] cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              Refresh Data
            </button>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-xl border border-[#EAEDFF] p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
              <Loader2 size={24} className="animate-spin text-[#BA0022]" />
              <span className="text-xs font-medium">Memuat data dashboard...</span>
            </div>
          ) : (
            <>
              {/* Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => navigate('/moderasi')}
                  className="bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                    <span>Laporan Masuk</span>
                    <FileSearch size={16} className="text-[#BA0022]" />
                  </div>
                  <div className="text-3xl font-bold text-[#131B2E] mt-2">{reports.length}</div>
                  <div className="text-xs text-[#B45309] font-medium mt-1">
                    {pendingReports.length} menunggu verifikasi • {hoaxSuspectReports.length} diduga hoaks
                  </div>
                </div>

                <div
                  onClick={() => navigate('/nomor-layanan')}
                  className="bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                    <span>Nomor Layanan</span>
                    <Phone size={16} className="text-[#0051D5]" />
                  </div>
                  <div className="text-3xl font-bold text-[#131B2E] mt-2">{services.length}</div>
                  <div className="text-xs text-[#15803D] font-medium mt-1">
                    {activeServices.length} layanan aktif
                  </div>
                </div>

                <div
                  onClick={() => navigate('/national-hotlines')}
                  className="bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                    <span>Data National</span>
                    <PhoneCall size={16} className="text-[#BA0022]" />
                  </div>
                  <div className="text-3xl font-bold text-[#131B2E] mt-2">{hotlines.length}</div>
                  <div className="text-xs text-[#5C3F3E] font-medium mt-1">
                    Hotline darurat nasional
                  </div>
                </div>

                <div
                  onClick={() => navigate('/users')}
                  className="bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                    <span>Pengguna Terdaftar</span>
                    <Users size={16} className="text-[#0051D5]" />
                  </div>
                  <div className="text-3xl font-bold text-[#131B2E] mt-2">{users.length}</div>
                  <div className="text-xs text-[#5C3F3E] font-medium mt-1">
                    {users.filter(u => u.is_active).length} akun aktif
                  </div>
                </div>
              </div>

              {/* Monthly Stats & Recent Reports */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <BarChart3 size={16} className="text-[#0051D5]" />
                      <h2 className="text-sm font-bold text-[#131B2E]">Statistik Laporan Bulanan</h2>
                    </div>
                    <span className="text-[11px] text-[#916F6D]">{new Date().getFullYear()}</span>
                  </div>

                  {monthlyStats.length === 0 ? (
                    <div className="text-xs text-[#916F6D] py-8 text-center">
                      Data statistik bulanan belum tersedia.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {monthlyStats.map(item => (
                        <div key={item.month} className="flex items-center gap-3 text-xs">
                          <span className="w-8 font-medium text-[#5C3F3E]">
                            {MONTH_NAMES[item.month - 1] || item.month}
                          </span>
                          <div className="flex-1 h-2.5 rounded-full bg-[#F5F6FF] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0051D5]"
                              style={{ width: `${Math.round((item.total / maxMonthTotal) * 100)}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-mono font-semibold text-[#131B2E]">
                            {item.total}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 bg-white rounded-xl p-5 border border-[#EAEDFF] shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-[#131B2E]">Laporan Kejadian Terbaru</h2>
                    <button
                      type="button"
                      onClick={() => navigate('/moderasi')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0051D5] bg-transparent border-none cursor-pointer hover:underline"
                    >
                      Lihat Semua <ArrowRight size={13} />
                    </button>
                  </div>

                  {reports.length === 0 ? (
                    <div className="text-xs text-[#916F6D] py-8 text-center">
                      Belum ada laporan kejadian yang masuk.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EAEDFF]">
                      {reports.slice(0, 6).map(rep => (
                        <div key={rep.id} className="py-3 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="px-2 py-0.5 rounded bg-[#EAEDFF] text-[#0051D5] text-[10px] font-bold">
                                {rep.category}
                              </span>
                              {rep.is_suspected_hoax && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FFF3CD] text-[#815100] text-[10px] font-bold">
                                  <AlertTriangle size={10} /> Hoaks
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-[#131B2E] truncate">
                              {rep.description}
                            </p>
                            <div className="text-[11px] text-[#916F6D] mt-0.5">
                              {rep.author_name} • {rep.address || 'Lokasi tidak dicantumkan'}
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {rep.status === 'published' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-semibold">
                                <CheckCircle size={10} /> Publik
                              </span>
                            ) : rep.status === 'rejected' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-semibold">
                                Ditolak
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-semibold">
                                <Clock size={10} /> Menunggu
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
