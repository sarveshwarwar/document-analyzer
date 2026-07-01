import { Pin, Trash2, Edit, Tag } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useNavigate } from 'react-router-dom'

export default function NoteCard({ note, onDelete, onPin }) {
  const navigate = useNavigate()

  const preview = note.content.replace(/[#*`>\-]/g, '').slice(0, 120)

  return (
    <div
      className="card group relative"
      onClick={() => navigate(`/edit-note/${note.id}`)}
    >
      {/* Pin badge */}
      {note.is_pinned && (
        <span className="absolute top-3 right-3 text-yellow-500">
          <Pin size={14} fill="currentColor" />
        </span>
      )}

      {/* Category pill */}
      {note.category && (
        <span className="inline-block mb-2 px-2 py-0.5 text-xs rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium">
          {note.category}
        </span>
      )}

      <h3 className="font-semibold text-base text-notion-text dark:text-notion-text-dark line-clamp-1 mb-1 pr-5">
        {note.title || 'Untitled'}
      </h3>

      <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-3 min-h-[2.5rem]">
        {preview || 'No content yet…'}
      </p>

      {/* Tags */}
      {note.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {note.tags.slice(0, 3).map(t => (
            <span key={t.id} className="flex items-center gap-1 px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400">
              <Tag size={10} />
              {t.tag_name}
            </span>
          ))}
          {note.tags.length > 3 && (
            <span className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-full text-gray-400">+{note.tags.length - 3}</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}
        </span>

        {/* Action buttons */}
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => onPin(note)}
            className={`p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${note.is_pinned ? 'text-yellow-500' : 'text-gray-400'}`}
            title={note.is_pinned ? 'Unpin' : 'Pin'}
          >
            <Pin size={14} />
          </button>
          <button
            onClick={() => navigate(`/edit-note/${note.id}`)}
            className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-notion-accent transition-colors"
            title="Edit"
          >
            <Edit size={14} />
          </button>
          <button
            onClick={() => onDelete(note.id)}
            className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
