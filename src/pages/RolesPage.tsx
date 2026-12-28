import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useToast } from '../contexts/ToastContext'
import type { PermissionItem, RoleItem } from '../types/api'
import { Shield, Plus, Edit2, Trash2, Loader2, RefreshCw, X, KeyRound } from 'lucide-react'

const SYSTEM_ROLES = ['admin', 'moderator', 'user']

interface RoleFormState {
  name: string
  description: string
  is_active: boolean
  permission_names: string[]
}

const EMPTY_FORM: RoleFormState = {
  name: '',
  description: '',
  is_active: true,
  permission_names: [],
}

export default function RolesPage() {
  const { showSuccess, showError } = useToast()
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [permissions, setPermissions] = useState<PermissionItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null)
  const [form, setForm] = useState<RoleFormState>(EMPTY_FORM)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [rolesRes, permsRes] = await Promise.all([
        api.get<RoleItem[]>('/roles'),
        api.get<PermissionItem[]>('/permissions').catch(() => ({ data: [] as PermissionItem[] })),
      ])
      setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : [])
      setPermissions(Array.isArray(permsRes.data) ? permsRes.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data role')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return roles
    return roles.filter(
      r =>
        r.name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q),
    )
  }, [roles, searchQuery])

  const openCreateModal = () => {
    setEditingRole(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEditModal = (role: RoleItem) => {
    setEditingRole(role)
    setForm({
      name: role.name,
      description: role.description ?? '',
      is_active: role.is_active,
      permission_names: role.permissions ?? [],
    })
    setModalOpen(true)
  }

  const togglePermission = (permName: string) => {
    setForm(prev => {
      const exists = prev.permission_names.includes(permName)
      return {
        ...prev,
        permission_names: exists
          ? prev.permission_names.filter(p => p !== permName)
          : [...prev.permission_names, permName],
      }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRole && !/^[a-z_]+$/.test(form.name.trim())) {
      showError('Nama role hanya boleh huruf kecil dan garis bawah (contoh: petugas_lapangan).')
      return
    }

    setIsSubmitting(true)
    try {
      if (editingRole) {
        const updatePayload: Record<string, unknown> = {}
        if (form.description.trim()) updatePayload.description = form.description.trim()
        if (editingRole.name !== 'admin') updatePayload.is_active = form.is_active

        if (Object.keys(updatePayload).length > 0) {
          await api.put<RoleItem>(`/roles/${editingRole.id}`, updatePayload)
        }
        await api.put<RoleItem>(`/roles/${editingRole.id}/permissions`, {
          permission_names: form.permission_names,
        })
        showSuccess('Role dan permission berhasil diperbarui.')
      } else {
        const createPayload: Record<string, unknown> = {
          name: form.name.trim(),
        }
        if (form.description.trim()) createPayload.description = form.description.trim()
        const created = await api.post<RoleItem>('/roles', createPayload)
        if (created.data?.id && form.permission_names.length > 0) {
          await api.put<RoleItem>(`/roles/${created.data.id}/permissions`, {
            permission_names: form.permission_names,
          })
        }
        showSuccess('Role baru berhasil dibuat.')
      }
      setModalOpen(false)
      await fetchData()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menyimpan data role')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (role: RoleItem) => {
    if (SYSTEM_ROLES.includes(role.name)) {
      showError('Role bawaan sistem tidak boleh dihapus.')
      return
    }
    if (!window.confirm(`Hapus role "${role.name}"?`)) return
    try {
      const res = await api.delete(`/roles/${role.id}`)
      showSuccess(res.message || 'Role berhasil dihapus.')
      await fetchData()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus role')
    }
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="roles" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari nama role atau deskripsi..."
        />

        <main className="flex-1 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">CRUD Role</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Kelola role pengguna beserta daftar permission yang dimiliki masing-masing role.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchData()}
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
                Tambah Role
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat data role...</span>
              </div>
            ) : filteredRoles.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Tidak ada role yang ditemukan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase tracking-wider text-[#5C3F3E]">
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Deskripsi</th>
                      <th className="py-3 px-4">Permission</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF] text-xs">
                    {filteredRoles.map(role => {
                      const isSystem = SYSTEM_ROLES.includes(role.name)
                      return (
                        <tr key={role.id} className="hover:bg-[#FAF8FF] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-1.5 font-bold text-[#131B2E]">
                              <Shield size={14} className="text-[#0051D5]" />
                              {role.name}
                              {isSystem && (
                                <span className="px-1.5 py-0.5 rounded bg-[#EAEDFF] text-[#5C3F3E] text-[10px] font-medium">
                                  Sistem
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#5C3F3E] max-w-xs">
                            {role.description || '-'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1 max-w-md">
                              {role.permissions.length === 0 ? (
                                <span className="text-[#916F6D]">Tidak ada permission</span>
                              ) : (
                                <>
                                  {role.permissions.slice(0, 5).map(p => (
                                    <span
                                      key={p}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F5F6FF] border border-[#E2E7FF] text-[#131B2E] font-mono text-[10px]"
                                    >
                                      <KeyRound size={9} />
                                      {p}
                                    </span>
                                  ))}
                                  {role.permissions.length > 5 && (
                                    <span className="px-2 py-0.5 rounded bg-[#EAEDFF] text-[#0051D5] font-semibold text-[10px]">
                                      +{role.permissions.length - 5} lainnya
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{
                                backgroundColor: role.is_active ? '#DCFCE7' : '#FEE2E2',
                                color: role.is_active ? '#15803D' : '#B91C1C',
                              }}
                            >
                              {role.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(role)}
                                className="p-1.5 rounded-lg bg-[#EAEDFF] text-[#0051D5] hover:opacity-80 cursor-pointer border-none"
                                title="Edit role & permission"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={isSystem}
                                onClick={() => void handleDelete(role)}
                                className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed border-none"
                                title={isSystem ? 'Role bawaan sistem tidak boleh dihapus' : 'Hapus role'}
                              >
                                <Trash2 size={14} />
                              </button>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAEDFF]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEDFF]">
              <h2 className="text-base font-bold text-[#131B2E]">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Tambah Role Baru'}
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
                  Nama Role * (huruf kecil dan garis bawah)
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingRole)}
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Contoh: petugas_lapangan"
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">Deskripsi</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Deskripsi singkat fungsi role ini..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              {editingRole && editingRole.name !== 'admin' && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Role Aktif
                </label>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold text-[#131B2E]">
                    Hak Akses / Permission ({form.permission_names.length} dipilih)
                  </label>
                  {permissions.length > 0 && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm(prev => ({
                            ...prev,
                            permission_names: permissions.map(p => p.name),
                          }))
                        }
                        className="text-[11px] font-semibold text-[#0051D5] bg-transparent border-none cursor-pointer hover:underline"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, permission_names: [] }))}
                        className="text-[11px] font-semibold text-[#BA0022] bg-transparent border-none cursor-pointer hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-3 rounded-xl bg-[#FAF8FF] border border-[#EAEDFF]">
                  {permissions.map(p => {
                    const checked = form.permission_names.includes(p.name)
                    return (
                      <label
                        key={p.id}
                        className="flex items-start gap-2 p-2 rounded-lg border cursor-pointer"
                        style={{
                          backgroundColor: checked ? '#EAEDFF' : '#FFFFFF',
                          borderColor: checked ? '#0051D5' : '#E2E7FF',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(p.name)}
                          className="mt-0.5"
                          style={{ accentColor: '#0051D5' }}
                        />
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-[#131B2E] text-[11px]">
                            {p.name}
                          </div>
                          {p.description && (
                            <div className="text-[10px] text-[#5C3F3E] leading-tight mt-0.5">
                              {p.description}
                            </div>
                          )}
                        </div>
                      </label>
                    )
                  })}
                </div>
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
                  {editingRole ? 'Simpan Perubahan' : 'Tambah Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
