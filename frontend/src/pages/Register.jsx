import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NotebookPen, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/dashboard')
      toast.success('Account created!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-notion-bg dark:bg-notion-bg-dark px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-notion-accent flex items-center justify-center mb-4">
            <NotebookPen size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-notion-text dark:text-notion-text-dark">Create your account</h1>
          <p className="text-sm text-gray-500 mt-1">Start taking smarter notes with AI</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl border border-notion-border dark:border-notion-border-dark p-8 shadow-sm space-y-5">
          <div>
            <label className="block text-sm font-medium text-notion-text dark:text-notion-text-dark mb-1.5">Full Name</label>
            <input
              type="text"
              required
              placeholder="John Doe"
              className="input"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-notion-text dark:text-notion-text-dark mb-1.5">Email</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              className="input"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-notion-text dark:text-notion-text-dark mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                placeholder="Min. 6 characters"
                className="input pr-10"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              />
              <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center flex">
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-notion-accent font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
