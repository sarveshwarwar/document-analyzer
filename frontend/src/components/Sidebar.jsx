import { NavLink, useNavigate } from 'react-router-dom'
import {
  NotebookPen, LayoutDashboard, Plus, Bot, User,
  Moon, Sun, LogOut, BookOpen
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/notes', icon: BookOpen, label: 'All Notes' },
  { to: '/create-note', icon: Plus, label: 'New Note' },
  { to: '/ai-assistant', icon: Bot, label: 'AI Assistant' },
  { to: '/profile', icon: User, label: 'Profile' },
]

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="flex flex-col h-full bg-notion-sidebar dark:bg-notion-sidebar-dark border-r border-notion-border dark:border-notion-border-dark w-64 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-notion-border dark:border-notion-border-dark">
        <NotebookPen size={22} className="text-notion-accent" />
        <span className="font-semibold text-notion-text dark:text-notion-text-dark text-lg tracking-tight">AI Notes</span>
      </div>

      {/* User */}
      <div className="px-4 py-3 border-b border-notion-border dark:border-notion-border-dark">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-notion-accent flex items-center justify-center text-white text-sm font-semibold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-notion-text dark:text-notion-text-dark truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="p-3 border-t border-notion-border dark:border-notion-border-dark space-y-1">
        <button onClick={toggle} className="sidebar-link w-full">
          {dark ? <Sun size={17} /> : <Moon size={17} />}
          {dark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={handleLogout} className="sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
