import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { HiUser, HiMail, HiAcademicCap, HiOfficeBuilding, HiLockClosed } from 'react-icons/hi'

export default function Profile() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    year_of_study: user?.year_of_study || '',
    bio: user?.bio || ''
  })
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '' })
  const [saving, setSaving] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const handleUpdate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/auth/profile', form)
      await refreshUser()
      toast.success('Profile updated')
    } catch { toast.error('Failed to update profile') }
    finally { setSaving(false) }
  }

  const handlePassChange = async (e) => {
    e.preventDefault()
    if (passForm.new_password.length < 6) return toast.error('Password too short')
    setSavingPass(true)
    try {
      await api.put('/auth/change-password', passForm)
      toast.success('Password changed successfully')
      setPassForm({ current_password: '', new_password: '' })
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to change password') }
    finally { setSavingPass(false) }
  }

  if (!user) return null

  return (
    <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Manage your account settings and personal info</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="card md:col-span-1 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-600 flex items-center justify-center text-4xl font-bold text-white mb-4 shadow-xl shadow-primary-500/20">
            {user.name?.[0]?.toUpperCase()}
          </div>
          <h2 className="text-xl font-bold text-white mb-1">{user.name}</h2>
          <p className="text-gray-400 text-sm mb-3">{user.email}</p>
          <span className="badge-primary mb-4 capitalize">{user.role}</span>
          
          <div className="w-full space-y-3 pt-4 border-t border-white/10 mt-2 text-left">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">XP Points</span>
              <span className="text-yellow-400 font-bold">{user.xp_points} XP</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Study Streak</span>
              <span className="text-red-400 font-bold">{user.study_streak} Days</span>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="card">
            <h3 className="section-title">Personal Information</h3>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name</label>
                  <div className="relative">
                    <HiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input className="input pl-10" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                  </div>
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <div className="relative">
                    <HiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input className="input pl-10 bg-dark-800 text-gray-500 cursor-not-allowed" value={user.email} disabled />
                  </div>
                </div>
                {user.role === 'student' && (
                  <div>
                    <label className="label">Student ID</label>
                    <div className="relative">
                      <HiAcademicCap className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input className="input pl-10 bg-dark-800 text-gray-500 cursor-not-allowed" value={user.student_id || 'N/A'} disabled />
                    </div>
                  </div>
                )}
                <div>
                  <label className="label">Department</label>
                  <div className="relative">
                    <HiOfficeBuilding className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input className="input pl-10" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
                  </div>
                </div>
              </div>
              <div>
                <label className="label">Bio</label>
                <textarea className="input resize-none" rows={3} placeholder="Tell us about yourself..." value={form.bio} onChange={e => setForm({...form, bio: e.target.value})} />
              </div>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Password Change */}
          <div className="card">
            <h3 className="section-title">Change Password</h3>
            <form onSubmit={handlePassChange} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Current Password</label>
                  <div className="relative">
                    <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input type="password" className="input pl-10" required value={passForm.current_password} onChange={e => setPassForm({...passForm, current_password: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="label">New Password</label>
                  <div className="relative">
                    <HiLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input type="password" className="input pl-10" required value={passForm.new_password} onChange={e => setPassForm({...passForm, new_password: e.target.value})} />
                  </div>
                </div>
              </div>
              <button type="submit" disabled={savingPass} className="btn-secondary">
                {savingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

