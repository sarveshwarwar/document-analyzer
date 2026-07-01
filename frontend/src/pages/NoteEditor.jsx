import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Save, Trash2, Pin, Sparkles, BookOpen, X, Tag, ChevronDown
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import api from '../utils/api'
import { useNotes } from '../hooks/useNotes'
import toast from 'react-hot-toast'

const CATEGORIES = ['General', 'Work', 'Personal', 'Ideas', 'Learning', 'Health', 'Finance']

export default function NoteEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { createNote, updateNote, deleteNote } = useNotes()

  const [form, setForm] = useState({ title: '', content: '', category: 'General', is_pinned: false, tags: [] })
  const [tagInput, setTagInput] = useState('')
  const [preview, setPreview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState('')
  const [summary, setSummary] = useState('')
  const [quizData, setQuizData] = useState(null)
  const [currentQ, setCurrentQ] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [showCatMenu, setShowCatMenu] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    api.get(`/api/notes/${id}`)
      .then(res => {
        const n = res.data
        setForm({ title: n.title, content: n.content, category: n.category || 'General', is_pinned: n.is_pinned, tags: n.tags.map(t => t.tag_name) })
        if (n.summary) setSummary(n.summary)
      })
      .catch(() => { toast.error('Note not found'); navigate('/notes') })
  }, [id, isEdit, navigate])

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const addTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const tag = tagInput.trim().toLowerCase()
      if (tag && !form.tags.includes(tag)) set('tags', [...form.tags, tag])
      setTagInput('')
    }
  }

  const removeTag = (tag) => set('tags', form.tags.filter(t => t !== tag))

  const handleSave = async () => {
    if (!form.content.trim() && !form.title.trim()) {
      toast.error('Add a title or content')
      return
    }
    setLoading(true)
    try {
      if (isEdit) {
        await updateNote(id, form)
        toast.success('Note saved')
      } else {
        const note = await createNote(form)
        toast.success('Note created')
        navigate(`/edit-note/${note.id}`, { replace: true })
      }
    } catch {
      toast.error('Failed to save')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this note?')) return
    try {
      await deleteNote(id)
      toast.success('Note deleted')
      navigate('/notes')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const aiSummarize = async () => {
    if (!form.content.trim()) { toast.error('Add content first'); return }
    setAiLoading('summarize')
    try {
      const res = await api.post('/api/ai/summarize', { note_id: isEdit ? parseInt(id) : 0, content: form.content })
      setSummary(res.data.summary)
      toast.success('Summary generated!')
    } catch (e) {
      toast.error(e.response?.data?.detail || 'AI error')
    } finally {
      setAiLoading('')
    }
  }

  const aiQuiz = async () => {
    if (!form.content.trim()) { toast.error('Add content first'); return }
    setAiLoading('quiz')
    try {
      const res = await api.post('/api/ai/quiz', { note_id: isEdit ? parseInt(id) : 0, content: form.content, num_questions: 5 })
      setQuizData(res.data.questions)
      setCurrentQ(0)
      setRevealed(false)
      toast.success('Quiz ready!')
    } catch (e) {
      toast.error(e.response?.data?.detail || 'AI error')
    } finally {
      setAiLoading('')
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-6 py-3 border-b border-notion-border dark:border-notion-border-dark bg-white dark:bg-gray-800 flex-wrap">
        <button onClick={handleSave} disabled={loading} className="btn-primary flex items-center gap-1.5">
          <Save size={15} /> {loading ? 'Saving…' : 'Save'}
        </button>

        <button onClick={() => setPreview(v => !v)} className="btn-secondary flex items-center gap-1.5">
          <BookOpen size={15} /> {preview ? 'Edit' : 'Preview'}
        </button>

        <button onClick={() => set('is_pinned', !form.is_pinned)} className={`btn-secondary flex items-center gap-1.5 ${form.is_pinned ? 'text-yellow-500' : ''}`}>
          <Pin size={15} /> {form.is_pinned ? 'Unpin' : 'Pin'}
        </button>

        <div className="h-5 w-px bg-gray-200 dark:bg-gray-600" />

        <button onClick={aiSummarize} disabled={!!aiLoading} className="btn-secondary flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
          <Sparkles size={15} /> {aiLoading === 'summarize' ? 'Summarizing…' : 'Summarize'}
        </button>

        <button onClick={aiQuiz} disabled={!!aiLoading} className="btn-secondary flex items-center gap-1.5 text-green-600 dark:text-green-400">
          <BookOpen size={15} /> {aiLoading === 'quiz' ? 'Generating…' : 'Quiz'}
        </button>

        {isEdit && (
          <button onClick={handleDelete} className="btn-secondary flex items-center gap-1.5 text-red-500 ml-auto">
            <Trash2 size={15} /> Delete
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8 space-y-5">
          {/* Title */}
          <input
            type="text"
            placeholder="Untitled"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            className="w-full text-3xl font-bold bg-transparent border-none outline-none text-notion-text dark:text-notion-text-dark placeholder-gray-300 dark:placeholder-gray-600"
          />

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Category */}
            <div className="relative">
              <button onClick={() => setShowCatMenu(v => !v)} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                {form.category} <ChevronDown size={12} />
              </button>
              {showCatMenu && (
                <div className="absolute top-full left-0 mt-1 z-10 bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl shadow-lg py-1 min-w-[130px]">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      onClick={() => { set('category', cat); setShowCatMenu(false) }}
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${form.category === cat ? 'text-notion-accent font-medium' : 'text-notion-text dark:text-notion-text-dark'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              {form.tags.map(tag => (
                <span key={tag} className="flex items-center gap-1 px-2 py-0.5 text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                  <Tag size={10} /> {tag}
                  <button onClick={() => removeTag(tag)} className="ml-0.5 hover:text-red-500">
                    <X size={10} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                placeholder="Add tag…"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={addTag}
                className="text-xs border-none outline-none bg-transparent text-gray-500 w-24 placeholder-gray-300 dark:placeholder-gray-600"
              />
            </div>
          </div>

          <div className="border-t border-notion-border dark:border-notion-border-dark" />

          {/* Content */}
          {preview ? (
            <div className="prose dark:prose-invert max-w-none min-h-[300px]">
              <ReactMarkdown>{form.content || '*Nothing to preview yet*'}</ReactMarkdown>
            </div>
          ) : (
            <textarea
              value={form.content}
              onChange={e => set('content', e.target.value)}
              placeholder="Start writing… (Markdown supported)"
              className="w-full min-h-[400px] bg-transparent border-none outline-none resize-none text-notion-text dark:text-notion-text-dark placeholder-gray-300 dark:placeholder-gray-600 text-[15px] leading-relaxed font-mono"
            />
          )}

          {/* AI Summary */}
          {summary && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={15} className="text-blue-500" />
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">AI Summary</span>
              </div>
              <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed">{summary}</p>
            </div>
          )}

          {/* Quiz */}
          {quizData && quizData.length > 0 && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen size={15} className="text-green-600" />
                  <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                    AI Quiz — Question {currentQ + 1} / {quizData.length}
                  </span>
                </div>
                <button onClick={() => setQuizData(null)} className="text-gray-400 hover:text-gray-600">
                  <X size={16} />
                </button>
              </div>

              <p className="font-medium text-notion-text dark:text-notion-text-dark mb-4">{quizData[currentQ].question}</p>

              <div className="space-y-2 mb-4">
                {quizData[currentQ].options.map((opt, i) => (
                  <div
                    key={i}
                    className={`px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                      revealed && opt === quizData[currentQ].correct_answer
                        ? 'bg-green-100 dark:bg-green-900/40 border-green-400 text-green-800 dark:text-green-200 font-medium'
                        : 'bg-white dark:bg-gray-800 border-notion-border dark:border-notion-border-dark text-notion-text dark:text-notion-text-dark'
                    }`}
                  >
                    {opt}
                  </div>
                ))}
              </div>

              {revealed && (
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 mb-4 text-sm text-gray-600 dark:text-gray-300 border border-notion-border dark:border-notion-border-dark">
                  <span className="font-medium text-green-600">Explanation: </span>{quizData[currentQ].explanation}
                </div>
              )}

              <div className="flex gap-2">
                {!revealed ? (
                  <button onClick={() => setRevealed(true)} className="btn-primary text-xs px-3 py-1.5">Reveal Answer</button>
                ) : (
                  <>
                    {currentQ < quizData.length - 1 ? (
                      <button onClick={() => { setCurrentQ(q => q + 1); setRevealed(false) }} className="btn-primary text-xs px-3 py-1.5">
                        Next Question →
                      </button>
                    ) : (
                      <button onClick={() => setQuizData(null)} className="btn-secondary text-xs px-3 py-1.5">Finish Quiz</button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
