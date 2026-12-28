import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useToast } from '../contexts/ToastContext'
import type { HotlineCategory, NationalHotline } from '../types/api'
import { PhoneCall, Plus, Edit2, Trash2, Loader2, RefreshCw, X } from 'lucide-react'

const HOTLINE_CATEGORIES: { value: HotlineCategory; label: string }[] = [
  { value: 'all', label: 'Umum / Terpadu' },
  { value: 'police', label: 'Kepolisian' },
  { value: 'fire', label: 'Pemadam Kebakaran' },
  { value: 'hospital', label: 'Rumah Sakit' },
  { value: 'ambulance', label: 'Ambulans / PMI' },
  { value: 'disaster', label: 'BPBD / Bencana' },
  { value: 'sar', label: 'SAR / Basarnas' },
]

interface HotlineFormState {
  number: string
  name: string
  category: HotlineCategory
  description: string
  sort_order: string
}

const EMPTY_FORM: HotlineFormState = {
  number: '',
  name: '',
  category: 'all',
  description: '',
  sort_order: '0',
}

export default function NationalHotlinesPage() {
  const { showSuccess, showError } = useToast()
  const [hotlines, setHotlines] = useState<NationalHotline[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<NationalHotline | null>(null)
  const [form, setForm] = useState<HotlineFormState>(EMPTY_FORM)

  const fetchHotlines = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get<NationalHotline[]>('/admin/national-hotlines')
      setHotlines(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data hotline nasional')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchHotlines()
  }, [fetchHotlines])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return hotlines
    return hotlines.filter(
      h =>
        h.number.toLowerCase().includes(q) ||
        h.name.toLowerCase().includes(q) ||
        (h.description ?? '').toLowerCase().includes(q),
    )
  }, [hotlines, searchQuery])

  const openCreateModal = () => {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEditModal = (item: NationalHotline) => {
    setEditingItem(item)
    setForm({
      number: item.number,
      name: item.name,
      category: item.category,
      description: item.description ?? '',
      sort_order: String(item.sort_order ?? 0),
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.number.trim() || !form.name.trim()) {
      showError('Nomor dan nama layanan nasional wajib diisi.')
      return
    }
    const sortOrder = Number(form.sort_order || '0')
    if (Number.isNaN(sortOrder) || sortOrder < 0) {
      showError('Urutan tampil harus berupa angka >= 0.')
      return
    }

    const payload: Record<string, unknown> = {
      number: form.number.trim(),
      name: form.name.trim(),
      category: form.category,
      sort_order: sortOrder,
    }
    if (form.description.trim()) {
      payload.description = form.description.trim()
    }

    setIsSubmitting(true)
    try {
      if (editingItem) {
        const res = await api.put<NationalHotline>(
          `/admin/national-hotlines/${editingItem.id}`,
          payload,
        )
        showSuccess(res.message || 'Data hotline nasional berhasil diperbarui.')
      } else {
        const res = await api.post<NationalHotline>('/admin/national-hotlines', payload)
        showSuccess(res.message || 'Data hotline nasional berhasil ditambahkan.')
      }
      setModalOpen(false)
      await fetchHotlines()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menyimpan data hotline nasional')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (item: NationalHotline) => {
    if (!window.confirm(`Hapus nomor darurat nasional "${item.number} - ${item.name}"?`)) return
    try {
      const res = await api.delete(`/admin/national-hotlines/${item.id}`)
      showSuccess(res.message || 'Nomor darurat nasional berhasil dihapus.')
      await fetchHotlines()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus nomor darurat nasional')
    }
  }

  const getCategoryLabel = (cat: HotlineCategory) =>
    HOTLINE_CATEGORIES.find(c => c.value === cat)?.label || cat

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="national" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari nomor darurat nasional (mis. 112, 110, Damkar)..."
        />

        <main className="flex-1 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">CRUD Data National</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Daftar nomor darurat nasional cadangan (110, 112, 113, 115, 118, 119) saat GPS mati atau layanan terdekat tidak tersedia.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchHotlines()}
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
                Tambah Nomor Nasional
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat data nomor nasional...</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Belum ada data nomor darurat nasional.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase tracking-wider text-[#5C3F3E]">
                      <th className="py-3 px-4">Urutan</th>
                      <th className="py-3 px-4">Nomor</th>
                      <th className="py-3 px-4">Nama Layanan</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4">Deskripsi</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF] text-xs">
                    {filtered.map(item => (
                      <tr key={item.id} className="hover:bg-[#FAF8FF] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-[#5C3F3E]">{item.sort_order}</td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFDAD6] text-[#BA0022] font-mono font-bold">
                            <PhoneCall size={12} />
                            {item.number}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#131B2E]">{item.name}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-[#EAEDFF] text-[#0051D5] font-semibold text-[11px]">
                            {getCategoryLabel(item.category)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#5C3F3E] max-w-md">
                          {item.description || '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg bg-[#EAEDFF] text-[#0051D5] hover:opacity-80 cursor-pointer border-none"
                              title="Edit"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(item)}
                              className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 cursor-pointer border-none"
                              title="Hapus"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl border border-[#EAEDFF]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEDFF]">
              <h2 className="text-base font-bold text-[#131B2E]">
                {editingItem ? 'Edit Nomor Darurat Nasional' : 'Tambah Nomor Darurat Nasional'}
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
                  <label className="block font-semibold text-[#131B2E] mb-1">Nomor Darurat *</label>
                  <input
                    type="text"
                    required
                    value={form.number}
                    onChange={e => setForm(prev => ({ ...prev, number: e.target.value }))}
                    placeholder="Contoh: 112"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Urutan Tampil</label>
                  <input
                    type="number"
                    min={0}
                    value={form.sort_order}
                    onChange={e => setForm(prev => ({ ...prev, sort_order: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Nama Layanan *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: Call Center Darurat Terpadu"
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Kategori</label>
                <select
                  value={form.category}
                  onChange={e =>
                    setForm(prev => ({ ...prev, category: e.target.value as HotlineCategory }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                >
                  {HOTLINE_CATEGORIES.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Keterangan singkat penggunaan nomor ini..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAEDFF]">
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
                  {editingItem ? 'Simpan Perubahan' : 'Tambah Nomor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
