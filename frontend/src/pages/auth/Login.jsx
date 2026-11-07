import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { HiSparkles, HiMail, HiLockClosed, HiEye, HiEyeOff, HiArrowRight, HiX, HiKey } from 'react-icons/hi'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotToken, setForgotToken] = useState('')
  const [forgotStep, setForgotStep] = useState(1)
  const [forgotNewPass, setForgotNewPass] = useState('')
  const [forgotConfirmPass, setForgotConfirmPass] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) return toast.error('Please fill all fields')
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back! 🎉')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    } finally { setLoading(false) }
  }

  const handleForgotVerify = async (e) => {
    e.preventDefault()
    if (!forgotEmail) return toast.error('Please enter your email')
    setForgotLoading(true)
    try {
      await api.post('/auth/forgot-password/verify', { email: forgotEmail })
      setForgotStep(2)
      toast.success('If an account exists, a reset code has been emailed.')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Unable to send reset instructions')
    } finally { setForgotLoading(false) }
  }

  const handleForgotReset = async (e) => {
    e.preventDefault()
    if (forgotNewPass.length < 6) return toast.error('Password must be at least 6 characters')
    if (forgotNewPass !== forgotConfirmPass) return toast.error('Passwords do not match')
    setForgotLoading(true)
    try {
      await api.post('/auth/forgot-password/reset', { email: forgotEmail, token: forgotToken, new_password: forgotNewPass })
      toast.success('Password reset successfully! Please log in.')
      closeForgot()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Reset failed')
    } finally { setForgotLoading(false) }
  }

  const closeForgot = () => {
    setShowForgot(false)
    setForgotStep(1)
    setForgotEmail('')
    setForgotToken('')
    setForgotNewPass('')
    setForgotConfirmPass('')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent-600/15 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />

      <div className="w-full max-w-md animate-slide-up relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-2xl shadow-primary-500/30 mb-4 animate-float">
            <HiSparkles className="text-white text-3xl" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-1">Welcome Back</h1>
          <p className="text-gray-400">Sign in to your LIV Edu dashboard</p>
        </div>

        <div className="glass-strong rounded-3xl p-8 border border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <HiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                <input type="email" className="input pl-11" placeholder="student@university.edu"
                  value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">Password</label>
                <button type="button" onClick={() => setShowForgot(true)}
                  className="text-xs text-primary-400 hover:text-primary-300 font-medium transition-colors">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                <input type={showPass ? 'text' : 'password'} className="input pl-11 pr-11" placeholder="••••••••"
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  {showPass ? <HiEyeOff className="text-lg" /> : <HiEye className="text-lg" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
              {loading
                ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in...</>
                : <><HiArrowRight className="text-lg" /> Sign In</>}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 font-medium">Create one free</Link>
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-strong border border-white/20 rounded-3xl p-6 w-full max-w-sm animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary-500/20 flex items-center justify-center">
                  <HiKey className="text-primary-400 text-lg" />
                </div>
                <h2 className="text-lg font-display font-bold text-white">Reset Password</h2>
              </div>
              <button onClick={closeForgot} className="text-gray-400 hover:text-white p-1"><HiX className="text-xl" /></button>
            </div>

            <div className="flex gap-2 mb-6">
              <div className={`flex-1 h-1 rounded-full transition-colors ${forgotStep >= 1 ? 'bg-primary-500' : 'bg-white/10'}`} />
              <div className={`flex-1 h-1 rounded-full transition-colors ${forgotStep >= 2 ? 'bg-primary-500' : 'bg-white/10'}`} />
            </div>

            {forgotStep === 1 ? (
              <form onSubmit={handleForgotVerify} className="space-y-4">
                <p className="text-gray-400 text-sm">Enter your email address and we will send a one-time reset code if an account exists.</p>
                <div>
                  <label className="label">Email Address</label>
                  <div className="relative">
                    <HiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                    <input type="email" className="input pl-11" placeholder="your@email.com"
                      value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} required />
                  </div>
                </div>
                <button type="submit" disabled={forgotLoading} className="btn-primary w-full">
                  {forgotLoading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending...</>
                    : <>Send Reset Code</>}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotReset} className="space-y-4">
                <p className="text-gray-400 text-sm">Enter the reset code sent to <span className="text-primary-400 font-medium">{forgotEmail}</span>.</p>
                <div>
                  <label className="label">Reset Code</label>
                  <div className="relative">
                    <HiKey className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                    <input type="text" className="input pl-11" autoComplete="one-time-code"
                      value={forgotToken} onChange={e => setForgotToken(e.target.value)} required />
                  </div>
                </div>
                <div>
                  <label className="label">New Password</label>
                  <div className="relative">
                    <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                    <input type="password" className="input pl-11" placeholder="Min. 6 characters"
                      value={forgotNewPass} onChange={e => setForgotNewPass(e.target.value)} required minLength={6} />
                  </div>
                </div>
                <div>
                  <label className="label">Confirm New Password</label>
                  <div className="relative">
                    <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
                    <input type="password" className="input pl-11" placeholder="Repeat password"
                      value={forgotConfirmPass} onChange={e => setForgotConfirmPass(e.target.value)} required />
                  </div>
                </div>
                <button type="submit" disabled={forgotLoading} className="btn-primary w-full">
                  {forgotLoading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Resetting...</>
                    : <>Reset Password</>}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
