import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import type { RoleItem, UserView } from '../types/api'
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  RefreshCw,
  X,
  Shield,
  CheckCircle,
  XCircle,
} from 'lucide-react'

interface UserFormState {
  full_name: string
  email: string
  phone_number: string
  password: string
  is_active: boolean
  role_names: string[]
}

const EMPTY_FORM: UserFormState = {
  full_name: '',
  email: '',
  phone_number: '',
  password: '',
  is_active: true,
  role_names: ['user'],
}

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const { showSuccess, showError } = useToast()

  const [users, setUsers] = useState<UserView[]>([])
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserView | null>(null)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get<UserView[]>('/users'),
        api.get<RoleItem[]>('/roles').catch(() => ({ data: [] as RoleItem[] })),
      ])
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : [])
      setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : [])
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal memuat data pengguna')
    } finally {
      setIsLoading(false)
    }
  }, [showError])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return users.filter(u => {
      if (roleFilter !== 'all' && !u.roles.includes(roleFilter)) return false
      if (!q) return true
      return (
        u.full_name.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.phone_number ?? '').toLowerCase().includes(q)
      )
    })
  }, [users, searchQuery, roleFilter])

  const openCreateModal = () => {
    setEditingUser(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEditModal = (u: UserView) => {
    setEditingUser(u)
    setForm({
      full_name: u.full_name,
      email: u.email ?? '',
      phone_number: u.phone_number ?? '',
      password: '',
      is_active: u.is_active,
      role_names: u.roles.length > 0 ? u.roles : ['user'],
    })
    setModalOpen(true)
  }

  const toggleRole = (roleName: string) => {
    setForm(prev => {
      const exists = prev.role_names.includes(roleName)
      if (exists) {
        return { ...prev, role_names: prev.role_names.filter(r => r !== roleName) }
      }
      return { ...prev, role_names: [...prev.role_names, roleName] }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.full_name.trim()) {
      showError('Nama lengkap wajib diisi.')
      return
    }
    if (!form.email.trim() && !form.phone_number.trim()) {
      showError('Minimal salah satu dari Email atau Nomor HP wajib diisi.')
      return
    }
    if (!editingUser && form.password.length < 8) {
      showError('Password minimal 8 karakter.')
      return
    }
    if (editingUser && form.password && form.password.length < 8) {
      showError('Password baru minimal 8 karakter.')
      return
    }
    if (form.role_names.length === 0) {
      showError('Minimal satu role harus dipilih.')
      return
    }

    setIsSubmitting(true)
    try {
      if (editingUser) {
        const updatePayload: Record<string, unknown> = {
          full_name: form.full_name.trim(),
          is_active: form.is_active,
        }
        if (form.email.trim()) updatePayload.email = form.email.trim()
        if (form.phone_number.trim()) updatePayload.phone_number = form.phone_number.trim()
        if (form.password) updatePayload.password = form.password

        await api.put<UserView>(`/users/${editingUser.id}`, updatePayload)
        await api.put<UserView>(`/users/${editingUser.id}/roles`, {
          role_names: form.role_names,
        })
        showSuccess('Data pengguna berhasil diperbarui.')
      } else {
        const createPayload: Record<string, unknown> = {
          full_name: form.full_name.trim(),
          password: form.password,
          role_names: form.role_names,
        }
        if (form.email.trim()) createPayload.email = form.email.trim()
        if (form.phone_number.trim()) createPayload.phone_number = form.phone_number.trim()

        const res = await api.post<UserView>('/users', createPayload)
        showSuccess(res.message || 'Pengguna baru berhasil ditambahkan.')
      }
      setModalOpen(false)
      await fetchData()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menyimpan data pengguna')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (u: UserView) => {
    if (u.id === currentUser?.id) {
      showError('Anda tidak dapat menghapus akun sendiri.')
      return
    }
    if (!window.confirm(`Hapus pengguna "${u.full_name}"?`)) return
    try {
      const res = await api.delete(`/users/${u.id}`)
      showSuccess(res.message || 'Pengguna berhasil dihapus.')
      await fetchData()
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Gagal menghapus pengguna')
    }
  }

  const availableRoleNames = useMemo(() => {
    if (roles.length > 0) return roles.map(r => r.name)
    return ['admin', 'moderator', 'user']
  }, [roles])

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: '#FAF8FF' }}>
      <Sidebar variant="users" />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          variant="feed"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari nama, email, atau nomor HP pengguna..."
        />

        <main className="flex-1 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#131B2E]">CRUD Data User</h1>
              <p className="text-xs text-[#5C3F3E] mt-0.5">
                Manajemen akun pengguna, status aktivasi, dan penetapan role akses.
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
                Tambah User
              </button>
            </div>
          </div>

          {/* Filter */}
          <div className="bg-white rounded-xl p-4 border border-[#EAEDFF] flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5C3F3E]">
              <Users size={15} />
              Total: {filteredUsers.length} pengguna
            </div>
            <div className="flex-1" />
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#F5F6FF] border border-[#E2E7FF] text-[#131B2E] outline-none"
            >
              <option value="all">Semua Role</option>
              {availableRoleNames.map(r => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-xl border border-[#EAEDFF] overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-2 text-[#5C3F3E]">
                <Loader2 size={24} className="animate-spin text-[#BA0022]" />
                <span className="text-xs font-medium">Memuat data pengguna...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#916F6D]">
                Tidak ada pengguna yang ditemukan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F6FF] border-b border-[#EAEDFF] text-[11px] font-semibold uppercase tracking-wider text-[#5C3F3E]">
                      <th className="py-3 px-4">Nama Lengkap</th>
                      <th className="py-3 px-4">Email / Nomor HP</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Verifikasi</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEDFF] text-xs">
                    {filteredUsers.map(u => {
                      const isSelf = u.id === currentUser?.id
                      return (
                        <tr key={u.id} className="hover:bg-[#FAF8FF] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#131B2E]">
                              {u.full_name}
                              {isSelf && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-[#E2E7FF] text-[#0051D5] text-[10px]">
                                  Anda
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#5C3F3E]">
                            <div>{u.email || '-'}</div>
                            <div className="text-[11px] text-[#916F6D] font-mono">
                              {u.phone_number || '-'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {u.roles.map(role => (
                                <span
                                  key={role}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAEDFF] text-[#0051D5] font-semibold text-[10px]"
                                >
                                  <Shield size={10} />
                                  {role}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {u.is_verified ? (
                              <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold text-[11px]">
                                <CheckCircle size={12} /> Terverifikasi
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#B45309] font-semibold text-[11px]">
                                <XCircle size={12} /> Belum OTP
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{
                                backgroundColor: u.is_active ? '#DCFCE7' : '#FEE2E2',
                                color: u.is_active ? '#15803D' : '#B91C1C',
                              }}
                            >
                              {u.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="p-1.5 rounded-lg bg-[#EAEDFF] text-[#0051D5] hover:opacity-80 cursor-pointer border-none"
                                title="Edit user"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => void handleDelete(u)}
                                className="p-1.5 rounded-lg bg-[#FFDAD6] text-[#BA0022] hover:opacity-80 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed border-none"
                                title={isSelf ? 'Tidak dapat menghapus akun sendiri' : 'Hapus user'}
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
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAEDFF]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEDFF]">
              <h2 className="text-base font-bold text-[#131B2E]">
                {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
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
                <label className="block font-semibold text-[#131B2E] mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={e => setForm(prev => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="email@sigap.id"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#131B2E] mb-1">Nomor HP</label>
                  <input
                    type="text"
                    value={form.phone_number}
                    onChange={e => setForm(prev => ({ ...prev, phone_number: e.target.value }))}
                    placeholder="081234567890"
                    className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1">
                  {editingUser ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password * (min. 8 karakter)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={form.password}
                  onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimal 8 karakter"
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F6FF] border border-[#C7CEFF] text-[#131B2E] outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#131B2E] mb-1.5">Role Akses *</label>
                <div className="flex flex-wrap gap-2">
                  {availableRoleNames.map(roleName => {
                    const checked = form.role_names.includes(roleName)
                    return (
                      <label
                        key={roleName}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer font-medium"
                        style={{
                          backgroundColor: checked ? '#EAEDFF' : '#F5F6FF',
                          borderColor: checked ? '#0051D5' : '#E2E7FF',
                          color: checked ? '#0051D5' : '#5C3F3E',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(roleName)}
                          style={{ accentColor: '#0051D5' }}
                        />
                        {roleName}
                      </label>
                    )
                  })}
                </div>
              </div>

              {editingUser && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#131B2E] font-medium pt-1">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    style={{ accentColor: '#BA0022' }}
                  />
                  Akun Aktif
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
                  {editingUser ? 'Simpan Perubahan' : 'Tambah User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
