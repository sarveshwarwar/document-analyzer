import { useEffect, useState } from 'react'
import { User, Mail, Calendar, BookOpen, Pin, Tag } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNotes } from '../hooks/useNotes'
import { format } from 'date-fns'

export default function Profile() {
  const { user } = useAuth()
  const { notes, fetchNotes } = useNotes()

  useEffect(() => { fetchNotes() }, [fetchNotes])

  const totalTags = new Set(notes.flatMap(n => n.tags.map(t => t.tag_name))).size
  const categories = [...new Set(notes.map(n => n.category).filter(Boolean))]

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-notion-text dark:text-notion-text-dark mb-6">Profile</h1>

      {/* Avatar card */}
      <div className="bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-2xl p-6 mb-6 flex items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-notion-accent flex items-center justify-center text-white text-3xl font-bold shrink-0">
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-notion-text dark:text-notion-text-dark">{user?.name}</h2>
          <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
            <Mail size={13} /> {user?.email}
          </p>
          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5">
            <Calendar size={12} /> Member since {user?.created_at ? format(new Date(user.created_at), 'MMMM yyyy') : '—'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Notes', value: notes.length, icon: BookOpen, color: 'text-blue-500' },
          { label: 'Pinned', value: notes.filter(n => n.is_pinned).length, icon: Pin, color: 'text-yellow-500' },
          { label: 'Tags', value: totalTags, icon: Tag, color: 'text-green-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl p-4 text-center">
            <Icon size={20} className={`${color} mx-auto mb-2`} />
            <p className="text-2xl font-bold text-notion-text dark:text-notion-text-dark">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Categories used */}
      {categories.length > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-2xl p-5">
          <h3 className="font-semibold text-notion-text dark:text-notion-text-dark mb-3">Your Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <span key={cat} className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                {cat} ({notes.filter(n => n.category === cat).length})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
