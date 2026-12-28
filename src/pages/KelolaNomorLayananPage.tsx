import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import type {
  CoordQuality,
  EmergencyServiceAdmin,
  ServiceCategory,
  StatusVerifikasi,
} from '../types/api'
import {
  Phone,
  Flame,
  Ambulance,
  Shield,
  LifeBuoy,
  Building2,
  Search,
  Edit2,
  Trash2,
  Plus,
  Loader2,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  X,
  MapPin,
  Clock,
  Power,
  PowerOff,
} from 'lucide-react'

const CATEGORY_OPTIONS: { value: ServiceCategory; label: string }[] = [
  { value: 'police', label: 'Kepolisian' },
  { value: 'fire', label: 'Pemadam Kebakaran' },
  { value: 'hospital', label: 'Rumah Sakit' },
  { value: 'ambulance', label: 'Ambulans / PMI' },
  { value: 'disaster', label: 'BPBD / Bencana' },
  { value: 'sar', label: 'SAR / Basarnas' },
]

const STATUS_VERIFIKASI_OPTIONS: { value: StatusVerifikasi; label: string }[] = [
  { value: 'terverifikasi', label: 'Terverifikasi' },
  { value: 'sudah_ditelepon', label: 'Sudah Ditelepon' },
  { value: 'web_resmi', label: 'Web Resmi' },
  { value: 'osm', label: 'OSM' },
  { value: 'belum_verifikasi', label: 'Belum Verifikasi' },
]

const COORD_QUALITY_OPTIONS: { value: CoordQuality; label: string }[] = [
  { value: 'verified', label: 'Verified' },
  { value: 'approx', label: 'Approx' },
  { value: 'osm', label: 'OSM' },
]

function getCategoryMeta(cat: ServiceCategory) {
  switch (cat) {
    case 'police':
      return { label: 'Kepolisian', Icon: Shield, color: '#0051D5', bg: '#E2E7FF' }
    case 'fire':
      return { label: 'Pemadam Kebakaran', Icon: Flame, color: '#BA0022', bg: '#FFDAD6' }
    case 'hospital':
      return { label: 'Rumah Sakit', Icon: Building2, color: '#15803D', bg: '#DCFCE7' }
    case 'ambulance':
      return { label: 'Ambulans / PMI', Icon: Ambulance, color: '#B91C1C', bg: '#FEE2E2' }
    case 'disaster':
      return { label: 'BPBD / Bencana', Icon: AlertTriangle, color: '#B45309', bg: '#FEF3C7' }
    case 'sar':
      return { label: 'SAR / Basarnas', Icon: LifeBuoy, color: '#7C3AED', bg: '#EDE9FE' }
    default:
      return { label: cat, Icon: Phone, color: '#5C3F3E', bg: '#EAEDFF' }
  }
}

interface ServiceFormState {
  name: string
  category: ServiceCategory
  phone_number: string
  source: string
  address: string
  city: string
  district: string
  latitude: string
  longitude: string
  coord_quality: '' | CoordQuality
  is_24h: boolean
  phone_verified: boolean
  status_verifikasi: StatusVerifikasi
  note: string
  is_active: boolean
}

const EMPTY_FORM: ServiceFormState = {
  name: '',
  category: 'police',
  phone_number: '',
  source: 'admin_dashboard',
  address: '',
  city: '',
  district: '',
  latitude: '',
  longitude: '',
  coord_quality: 'verified',
  is_24h: true,
  phone_verified: true,
  status_verifikasi: 'terverifikasi',
  note: '',
  is_active: true,
}

export default function KelolaNomorLayananPage() {
  const { hasPermission } = useAuth()
  const { showSuccess, showError } = useToast()
  const canDelete = hasPermission('service.delete')
  const [services, setServices] = useState<EmergencyServiceAdmin[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<EmergencyServiceAdmin | null>(null)
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM)

  const fetchServices = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get<EmergencyServiceAdmin[]>('/admin/services')
      setServices(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data layanan darurat')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchServices()
  }, [fetchServices])

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return services.filter(item => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (activeFilter === 'active' && !item.is_active) return false
      if (activeFilter === 'inactive' && item.is_active) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.phone_number.toLowerCase().includes(q) ||
        (item.city ?? '').toLowerCase().includes(q) ||
        (item.district ?? '').toLowerCase().includes(q) ||
        (item.address ?? '').toLowerCase().includes(q)
      )
    })
  }, [services, searchQuery, categoryFilter, activeFilter])

  const openCreateModal = () => {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEditModal = (item: EmergencyServiceAdmin) => {
    setEditingItem(item)
    setForm({
      name: item.name,
      category: item.category,
      phone_number: item.phone_number,
      source: item.source || 'admin_dashboard',
      address: item.address ?? '',
      city: item.city ?? '',
      district: item.district ?? '',
      latitude: item.latitude !== null && item.latitude !== undefined ? String(item.latitude) : '',
      longitude: item.longitude !== null && item.longitude !== undefined ? String(item.longitude) : '',
      coord_quality: (item.coord_quality as CoordQuality) || '',
      is_24h: item.is_24h,
      phone_verified: item.phone_verified,
      status_verifikasi: item.status_verifikasi || 'belum_verifikasi',
      note: item.note ?? '',
      is_active: item.is_active,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone_number.trim() || !form.source.trim()) {
      showError('Nama layanan, nomor telepon, dan sumber data wajib diisi.')
      return
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      category: form.category,
      phone_number: form.phone_number.trim(),
      source: form.source.trim(),
      is_24h: form.is_24h,
      phone_verified: form.phone_verified,
      status_verifikasi: form.status_verifikasi,
      is_active: form.is_active,
    }
    if (form.address.trim()) payload.address = form.address.trim()
    if (form.city.trim()) payload.city = form.city.trim()
    if (form.district.trim()) payload.district = form.district.trim()
    if (form.note.trim()) payload.note = form.note.trim()
    if (form.coord_quality) payload.coord_quality = form.coord_quality

    if (form.latitude.trim() !== '') {
      const lat = Number(form.latitude)
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        showError('Latitude harus berupa angka antara -90 hingga 90.')
        return
      }
      payload.latitude = lat
    }
    if (form.longitude.trim() !== '') {
      const lng = Number(form.longitude)
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        showError('Longitude harus berupa angka antara -180 hingga 180.')
        return
      }
      payload.longitude = lng
    }

    setIsSubmitting(true)
    try {
      if (editingItem) {
        const res = await api.put<EmergencyServiceAdmin>(`/admin/services/${editingItem.id}`, payload)
        showSuccess(res.message || 'Data layanan berhasil diperbarui.')
      } else {
        const res = await api.post<EmergencyServiceAdmin>('/admin/services', payload)
        showSuccess(res.message || 'Data layanan berhasil ditambahkan.')
      }
      setModalOpen(false)
      await fetchServices()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menyimpan data layanan')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleActive = async (item: EmergencyServiceAdmin) => {
    const nextActive = !item.is_active
    const label = nextActive ? 'Aktifkan kembali' : 'Nonaktifkan'
    if (!window.confirm(`${label} layanan "${item.name}"?`)) return
    try {
      const res = await api.put<EmergencyServiceAdmin>(`/admin/services/${item.id}`, {
        is_active: nextActive,
      })
      showSuccess(
        res.message ||
          (nextActive ? 'Layanan berhasil diaktifkan kembali.' : 'Layanan berhasil dinonaktifkan.'),
      )
      await fetchServices()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal mengubah status layanan')
    }
  }

  const handleDelete = async (item: EmergencyServiceAdmin) => {
    if (
      !window.confirm(
        `Hapus layanan "${item.name}" dari daftar? Data akan di-soft delete dan tidak tampil di dashboard maupun aplikasi mobile.`,
      )
    ) {
      return
    }
    try {
      const res = await api.delete(`/admin/services/${item.id}?soft_delete=true`)
      showSuccess(res.message || 'Layanan berhasil dihapus.')
      await fetchServices()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus layanan')
    }
  }

  const verifiedCount = services.filter(s => s.phone_verified).length
  const activeCount = services.filter(s => s.is_active).length

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="layanan" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari nama layanan, nomor telepon, kota, atau alamat..."
        />

        <main className="flex-1 p-6 space-y-5">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">Kelola Data Nomor Layanan</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Manajemen data nomor layanan darurat (polisi, damkar, rumah sakit, ambulans, BPBD, SAR).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchServices()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E2E7FF] bg-white text-[#131B2E] hover:bg-[#F5F6FF] cursor-pointer"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#BA0022] hover:opacity-90 cursor-pointer border-none"
              >
                <Plus size={14} />
                Tambah Layanan
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Total Layanan
              </div>
              <div className="text-2xl font-bold text-[#131B2E] mt-1">{services.length}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Layanan Aktif
              </div>
              <div className="text-2xl font-bold text-[#15803D] mt-1">{activeCount}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#916F6D]">
                Nomor Terverifikasi
              </div>
              <div className="text-2xl font-bold text-[#0051D5] mt-1">{verifiedCount}</div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[220px] bg-[#F5F6FF] border border-[#E2E7FF] rounded-lg px-3 py-2">
              <Search size={14} className="text-[#916F6D]" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari layanan, nomor, kecamatan, kota..."
                className="flex-1 bg-transparent outline-none text-xs text-[#131B2E]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#F5F6FF] border border-[#E2E7FF] text-[#131B2E] outline-none"
            >
              <option value="all">Semua Kategori</option>
              {CATEGORY_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={activeFilter}
              onChange={e => setActiveFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#F5F6FF] border border-[#E2E7FF] text-[#131B2E] outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat data nomor layanan...</span>
              </div>
            ) : filteredServices.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Tidak ada data layanan yang sesuai filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase tracking-wider text-[#5C3F3E]">
                      <th className="py-3 px-4">Layanan</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4">Nomor Telepon</th>
                      <th className="py-3 px-4">Wilayah</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF] text-xs">
                    {filteredServices.map(item => {
                      const meta = getCategoryMeta(item.category)
                      const Icon = meta.Icon
                      return (
                        <tr key={item.id} className="hover:bg-[#FAF8FF] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#131B2E]">{item.name}</div>
                            {item.address && (
                              <div className="text-[11px] text-[#916F6D] flex items-center gap-1 mt-0.5">
                                <MapPin size={11} />
                                <span className="truncate max-w-xs">{item.address}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                              style={{ backgroundColor: meta.bg, color: meta.color }}
                            >
                              <Icon size={12} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-semibold text-[#131B2E]">
                              {item.phone_number || '-'}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              {item.phone_verified ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D]">
                                  <CheckCircle size={10} /> Terverifikasi
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B45309]">
                                  <AlertTriangle size={10} /> Belum Verifikasi
                                </span>
                              )}
                              {item.is_24h && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0051D5]">
                                  <Clock size={10} /> 24 Jam
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#5C3F3E]">
                            {[item.district, item.city].filter(Boolean).join(', ') || '-'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{
                                backgroundColor: item.is_active ? '#DCFCE7' : '#FEE2E2',
                                color: item.is_active ? '#15803D' : '#B91C1C',
                              }}
                            >
                              {item.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 rounded-lg bg-[#EAEDFF] text-[#0051D5] hover:opacity-80 cursor-pointer border-none"
                                title="Edit layanan"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleActive(item)}
                                className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer border-none"
                                style={{
                                  backgroundColor: item.is_active ? '#FEF3C7' : '#DCFCE7',
                                  color: item.is_active ? '#B45309' : '#15803D',
                                }}
                                title={item.is_active ? 'Nonaktifkan layanan' : 'Aktifkan kembali layanan'}
                              >
                                {item.is_active ? <PowerOff size={14} /> : <Power size={14} />}
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(item)}
                                  className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 cursor-pointer border-none"
                                  title="Hapus layanan"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal Create/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAEDFF]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEDFF]">
              <h2 className="text-base font-bold text-[#131B2E]">
                {editingItem ? 'Edit Nomor Layanan Darurat' : 'Tambah Nomor Layanan Darurat'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer bg-transparent border-none text-[#5C3F3E]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Nama Layanan *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Contoh: Damkar Kota Pos Barat"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Kategori *</label>
                  <select
                    value={form.category}
                    onChange={e =>
                      setForm(prev => ({ ...prev, category: e.target.value as ServiceCategory }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  >
                    {CATEGORY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Nomor Telepon *</label>
                  <input
                    type="text"
                    required
                    value={form.phone_number}
                    onChange={e => setForm(prev => ({ ...prev, phone_number: e.target.value }))}
                    placeholder="Contoh: 0283-123456"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Sumber Data *</label>
                  <input
                    type="text"
                    required
                    value={form.source}
                    onChange={e => setForm(prev => ({ ...prev, source: e.target.value }))}
                    placeholder="Contoh: web_resmi / admin_dashboard"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={e => setForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="Contoh: Kota Tegal"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Kecamatan</label>
                  <input
                    type="text"
                    value={form.district}
                    onChange={e => setForm(prev => ({ ...prev, district: e.target.value }))}
                    placeholder="Contoh: Tegal Barat"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Alamat Lengkap</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={e => setForm(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Jl. ..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Latitude</label>
                  <input
                    type="text"
                    value={form.latitude}
                    onChange={e => setForm(prev => ({ ...prev, latitude: e.target.value }))}
                    placeholder="-6.8797"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Longitude</label>
                  <input
                    type="text"
                    value={form.longitude}
                    onChange={e => setForm(prev => ({ ...prev, longitude: e.target.value }))}
                    placeholder="109.1256"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Kualitas Koordinat</label>
                  <select
                    value={form.coord_quality}
                    onChange={e =>
                      setForm(prev => ({ ...prev, coord_quality: e.target.value as '' | CoordQuality }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  >
                    <option value="">-- Pilih --</option>
                    {COORD_QUALITY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Status Verifikasi</label>
                  <select
                    value={form.status_verifikasi}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        status_verifikasi: e.target.value as StatusVerifikasi,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  >
                    {STATUS_VERIFIKASI_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Catatan</label>
                  <input
                    type="text"
                    value={form.note}
                    onChange={e => setForm(prev => ({ ...prev, note: e.target.value }))}
                    placeholder="Catatan tambahan..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium">
                  <input
                    type="checkbox"
                    checked={form.phone_verified}
                    onChange={e => setForm(prev => ({ ...prev, phone_verified: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Nomor Terverifikasi
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium">
                  <input
                    type="checkbox"
                    checked={form.is_24h}
                    onChange={e => setForm(prev => ({ ...prev, is_24h: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Siaga 24 Jam
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Layanan Aktif
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#EAEDFF]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F5F6FF] text-[#5C3F3E] border border-[#E2E7FF] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-[#BA0022] hover:opacity-90 disabled:opacity-60 border-none cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  {editingItem ? 'Simpan Perubahan' : 'Tambah Layanan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
