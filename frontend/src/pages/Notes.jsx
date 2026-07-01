import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Filter } from 'lucide-react'
import { useNotes } from '../hooks/useNotes'
import NoteCard from '../components/NoteCard'
import toast from 'react-hot-toast'

const CATEGORIES = ['All', 'General', 'Work', 'Personal', 'Ideas', 'Learning', 'Health', 'Finance']

export default function Notes() {
  const { notes, loading, fetchNotes, deleteNote, togglePin } = useNotes()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  useEffect(() => {
    const params = {}
    if (search) params.search = search
    if (category !== 'All') params.category = category
    const timer = setTimeout(() => fetchNotes(params), 300)
    return () => clearTimeout(timer)
  }, [search, category, fetchNotes])

  const handleDelete = async (id) => {
    if (!confirm('Delete this note?')) return
    try {
      await deleteNote(id)
      toast.success('Note deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-notion-text dark:text-notion-text-dark">All Notes</h1>
        <button onClick={() => navigate('/create-note')} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Note
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search notes…"
            className="input pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter size={15} className="text-gray-400 shrink-0" />
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-notion-accent text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notes grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-notion-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-notion-border dark:border-notion-border-dark rounded-xl">
          <p className="text-gray-500 font-medium">No notes found</p>
          <p className="text-sm text-gray-400 mt-1">
            {search || category !== 'All' ? 'Try adjusting your filters' : 'Create your first note'}
          </p>
          {!search && category === 'All' && (
            <button onClick={() => navigate('/create-note')} className="btn-primary mt-4 inline-flex items-center gap-2">
              <Plus size={16} /> Create Note
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400 mb-4">{notes.length} note{notes.length !== 1 ? 's' : ''}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {notes.map(note => (
              <NoteCard key={note.id} note={note} onDelete={handleDelete} onPin={togglePin} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
