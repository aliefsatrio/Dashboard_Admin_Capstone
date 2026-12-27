import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useToast } from '../contexts/ToastContext'
import type { PermissionItem } from '../types/api'
import { KeyRound, Plus, Edit2, Trash2, Loader2, RefreshCw, X } from 'lucide-react'

interface PermissionFormState {
  name: string
  description: string
  is_active: boolean
}

const EMPTY_FORM: PermissionFormState = {
  name: '',
  description: '',
  is_active: true,
}

export default function PermissionsPage() {
  const { showSuccess, showError } = useToast()
  const [permissions, setPermissions] = useState<PermissionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<PermissionItem | null>(null)
  const [form, setForm] = useState<PermissionFormState>(EMPTY_FORM)

  const fetchPermissions = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get<PermissionItem[]>('/permissions')
      setPermissions(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data permission')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchPermissions()
  }, [fetchPermissions])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return permissions
    return permissions.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q),
    )
  }, [permissions, searchQuery])

  const openCreateModal = () => {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEditModal = (item: PermissionItem) => {
    setEditingItem(item)
    setForm({
      name: item.name,
      description: item.description ?? '',
      is_active: item.is_active,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem && !/^[a-z_]+\.[a-z_]+(\.own)?$/.test(form.name.trim())) {
      showError('Format nama permission harus <module>.<action> atau <module>.<action>.own')
      return
    }

    setIsSubmitting(true)
    try {
      if (editingItem) {
        const payload: Record<string, unknown> = {
          is_active: form.is_active,
        }
        if (form.description.trim()) payload.description = form.description.trim()
        const res = await api.put<PermissionItem>(`/permissions/${editingItem.id}`, payload)
        showSuccess(res.message || 'Permission berhasil diperbarui.')
      } else {
        const payload: Record<string, unknown> = {
          name: form.name.trim(),
        }
        if (form.description.trim()) payload.description = form.description.trim()
        const res = await api.post<PermissionItem>('/permissions', payload)
        showSuccess(res.message || 'Permission baru berhasil ditambahkan.')
      }
      setModalOpen(false)
      await fetchPermissions()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menyimpan permission')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (item: PermissionItem) => {
    if (!window.confirm(`Hapus permission "${item.name}"?`)) return
    try {
      const res = await api.delete(`/permissions/${item.id}`)
      showSuccess(res.message || 'Permission berhasil dihapus.')
      await fetchPermissions()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus permission')
    }
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="permissions" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari nama permission atau deskripsi..."
        />

        <main className="flex-1 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">CRUD Permission</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Daftar hak akses (RBAC/ABAC) yang dapat diberikan kepada role pengguna.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchPermissions()}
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
                Tambah Permission
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat data permission...</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Tidak ada permission yang ditemukan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase tracking-wider text-[#5C3F3E]">
                      <th className="py-3 px-4">Nama Permission</th>
                      <th className="py-3 px-4">Deskripsi</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF] text-xs">
                    {filtered.map(item => (
                      <tr key={item.id} className="hover:bg-[#FAF8FF] transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#131B2E]">
                            <KeyRound size={13} className="text-[#0051D5]" />
                            {item.name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#5C3F3E]">{item.description || '-'}</td>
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
                              title="Edit permission"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(item)}
                              className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 cursor-pointer border-none"
                              title="Hapus permission"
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
                {editingItem ? `Edit Permission: ${editingItem.name}` : 'Tambah Permission Baru'}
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
              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">
                  Nama Permission * (format: module.action atau module.action.own)
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingItem)}
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: report.export"
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] font-mono outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Deskripsi</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Keterangan singkat hak akses ini..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              {editingItem && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Permission Aktif
                </label>
              )}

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
                  {editingItem ? 'Simpan Perubahan' : 'Tambah Permission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
