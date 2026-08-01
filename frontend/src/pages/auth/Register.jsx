import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { HiSparkles, HiMail, HiLockClosed, HiUser, HiAcademicCap, HiArrowRight, HiEye, HiEyeOff } from 'react-icons/hi'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', department: '', student_id: '' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters')
    setLoading(true)
    try {
      await register(form)
      toast.success('Account created! Welcome aboard 🚀')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-accent-600/15 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary-600/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }} />

      <div className="w-full max-w-lg animate-slide-up relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-2xl shadow-primary-500/30 mb-4 animate-float">
            <HiSparkles className="text-white text-3xl" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Create Account</h1>
          <p className="text-gray-400">Join thousands of smart learners today</p>
        </div>

        <div className="glass-strong rounded-3xl p-8 border border-white/10 shadow-2xl">
          {/* Role Selector */}
          <div className="flex gap-3 mb-6">
            {['student', 'lecturer'].map(role => (
              <button key={role} type="button"
                onClick={() => update('role', role)}
                className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2 capitalize
                  ${form.role === role
                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                    : 'glass text-gray-400 hover:text-white border border-white/10'}`}>
                {role === 'student' ? <HiAcademicCap className="text-lg" /> : <HiUser className="text-lg" />}
                {role}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Full Name</label>
                <div className="relative">
                  <HiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                  <input type="text" className="input pl-11" placeholder="John Doe" value={form.name} onChange={e => update('name', e.target.value)} required />
                </div>
              </div>
              <div className="col-span-2">
                <label className="label">Email Address</label>
                <div className="relative">
                  <HiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                  <input type="email" className="input pl-11" placeholder="you@university.edu" value={form.email} onChange={e => update('email', e.target.value)} required />
                </div>
              </div>
              {form.role === 'student' && (
                <div>
                  <label className="label">Student ID</label>
                  <input type="text" className="input" placeholder="STU-2024-001" value={form.student_id} onChange={e => update('student_id', e.target.value)} />
                </div>
              )}
              <div className={form.role === 'student' ? '' : 'col-span-2'}>
                <label className="label">Department</label>
                <input type="text" className="input" placeholder="Computer Science" value={form.department} onChange={e => update('department', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Password</label>
                <div className="relative">
                  <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                  <input type={showPass ? 'text' : 'password'} className="input pl-11 pr-11" placeholder="Min. 6 characters" value={form.password} onChange={e => update('password', e.target.value)} required />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                    {showPass ? <HiEyeOff className="text-lg" /> : <HiEye className="text-lg" />}
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
              {loading ? (
                <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account...</>
              ) : (
                <><HiArrowRight className="text-lg" /> Create Account</>
              )}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

