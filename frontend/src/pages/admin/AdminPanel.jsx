import { useState, useEffect } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import {
  HiShieldCheck, HiUsers, HiAcademicCap, HiDocumentText,
  HiCheckCircle, HiXCircle, HiTrash
} from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function AdminPanel() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users')
      ])
      setStats(statsRes.data)
      setUsers(usersRes.data)
    } catch {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  const toggleStatus = async (user) => {
    try {
      await api.put(`/admin/users/${user.id}/toggle-active`)
      toast.success('User status updated')
      fetchData()
    } catch { toast.error('Failed to update status') }
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast.success('User deleted')
      fetchData()
    } catch { toast.error('Failed to delete user') }
  }

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-7xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2"><HiShieldCheck className="text-red-400" /> Admin Dashboard</h1>
        <p className="page-subtitle">Manage system data and users</p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="card text-center">
            <HiUsers className="text-3xl text-primary-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Total Users</p>
            <p className="text-2xl font-bold text-white">{stats.users}</p>
          </div>
          <div className="card text-center">
            <HiAcademicCap className="text-3xl text-blue-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Courses</p>
            <p className="text-2xl font-bold text-white">{stats.courses}</p>
          </div>
          <div className="card text-center">
            <HiDocumentText className="text-3xl text-green-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Documents</p>
            <p className="text-2xl font-bold text-white">{stats.documents}</p>
          </div>
          <div className="card text-center">
            <HiCheckCircle className="text-3xl text-accent-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Quizzes Taken</p>
            <p className="text-2xl font-bold text-white">{stats.quizzes_taken}</p>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <h3 className="section-title mb-4">User Management</h3>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className="font-medium text-white">{u.name}</td>
                  <td className="text-gray-400">{u.email}</td>
                  <td>
                    <span className={`badge text-[10px] uppercase ${
                      u.role === 'admin' ? 'badge-red' : u.role === 'lecturer' ? 'badge-accent' : 'badge-primary'
                    }`}>{u.role}</span>
                  </td>
                  <td className="text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    {u.is_active ? (
                      <span className="text-green-400 flex items-center gap-1"><HiCheckCircle /> Active</span>
                    ) : (
                      <span className="text-red-400 flex items-center gap-1"><HiXCircle /> Disabled</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button onClick={() => toggleStatus(u)} className="btn-secondary py-1 px-2 text-xs">
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button onClick={() => deleteUser(u.id)} className="btn-danger py-1 px-2 text-xs">
                        <HiTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

