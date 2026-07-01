import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, BookOpen, Pin, Tag, Bot, TrendingUp } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNotes } from '../hooks/useNotes'
import NoteCard from '../components/NoteCard'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const { user } = useAuth()
  const { notes, loading, fetchNotes, deleteNote, togglePin } = useNotes()
  const navigate = useNavigate()

  useEffect(() => { fetchNotes() }, [fetchNotes])

  const pinned = notes.filter(n => n.is_pinned)
  const recent = notes.filter(n => !n.is_pinned).slice(0, 6)
  const totalTags = new Set(notes.flatMap(n => n.tags.map(t => t.tag_name))).size

  const handleDelete = async (id) => {
    if (!confirm('Delete this note?')) return
    try {
      await deleteNote(id)
      toast.success('Note deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const stats = [
    { label: 'Total Notes', value: notes.length, icon: BookOpen, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
    { label: 'Pinned', value: pinned.length, icon: Pin, color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400' },
    { label: 'Unique Tags', value: totalTags, icon: Tag, color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
    { label: 'AI Ready', value: '∞', icon: Bot, color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400' },
  ]

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-notion-text dark:text-notion-text-dark">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here's what's happening with your notes</p>
        </div>
        <button onClick={() => navigate('/create-note')} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Note
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl p-4">
            <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center mb-3`}>
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-notion-text dark:text-notion-text-dark">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-notion-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Pinned */}
          {pinned.length > 0 && (
            <section className="mb-8">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                <Pin size={14} /> Pinned Notes
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pinned.map(note => (
                  <NoteCard key={note.id} note={note} onDelete={handleDelete} onPin={togglePin} />
                ))}
              </div>
            </section>
          )}

          {/* Recent */}
          <section>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              <TrendingUp size={14} /> Recent Notes
            </h2>
            {recent.length === 0 && pinned.length === 0 ? (
              <div className="text-center py-16 border-2 border-dashed border-notion-border dark:border-notion-border-dark rounded-xl">
                <BookOpen size={36} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 font-medium">No notes yet</p>
                <p className="text-sm text-gray-400 mt-1">Create your first note to get started</p>
                <button onClick={() => navigate('/create-note')} className="btn-primary mt-4 inline-flex items-center gap-2">
                  <Plus size={16} /> Create Note
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recent.map(note => (
                  <NoteCard key={note.id} note={note} onDelete={handleDelete} onPin={togglePin} />
                ))}
              </div>
            )}
            {notes.length > 6 && (
              <div className="text-center mt-6">
                <button onClick={() => navigate('/notes')} className="btn-secondary">
                  View all {notes.length} notes →
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
