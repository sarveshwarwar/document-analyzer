import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Send, Bot, User, BookOpen, ChevronDown } from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function AiAssistant() {
  const [searchParams] = useSearchParams()
  const initNoteId = searchParams.get('noteId')
  const initTitle = searchParams.get('title')

  const [notes, setNotes] = useState([])
  const [selectedNote, setSelectedNote] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showNoteMenu, setShowNoteMenu] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    api.get('/api/notes').then(res => {
      setNotes(res.data)
      if (initNoteId) {
        const note = res.data.find(n => n.id === parseInt(initNoteId))
        if (note) setSelectedNote(note)
      }
    })
  }, [initNoteId])

  useEffect(() => {
    if (selectedNote) {
      api.get(`/api/notes/${selectedNote.id}/chat-history`).then(res => {
        setMessages(res.data.map(h => ([
          { role: 'user', text: h.question },
          { role: 'assistant', text: h.answer },
        ])).flat())
      })
    } else {
      setMessages([])
    }
  }, [selectedNote])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim() || !selectedNote) return
    const q = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', text: q }])
    setLoading(true)
    try {
      const res = await api.post('/api/ai/chat', {
        note_id: selectedNote.id,
        question: q,
        note_content: selectedNote.content,
        note_title: selectedNote.title,
      })
      setMessages(m => [...m, { role: 'assistant', text: res.data.answer }])
    } catch (e) {
      toast.error(e.response?.data?.detail || 'AI error')
      setMessages(m => [...m, { role: 'assistant', text: 'Sorry, I encountered an error. Please try again.' }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-notion-text dark:text-notion-text-dark flex items-center gap-2">
          <Bot className="text-notion-accent" /> AI Assistant
        </h1>
        <p className="text-sm text-gray-500 mt-1">Chat with your notes using AI</p>
      </div>

      {/* Note selector */}
      <div className="relative mb-4">
        <button
          onClick={() => setShowNoteMenu(v => !v)}
          className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl text-sm text-notion-text dark:text-notion-text-dark hover:border-notion-accent transition-colors"
        >
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-gray-400" />
            {selectedNote ? (
              <span className="font-medium">{selectedNote.title}</span>
            ) : (
              <span className="text-gray-400">Select a note to chat with…</span>
            )}
          </div>
          <ChevronDown size={16} className="text-gray-400" />
        </button>

        {showNoteMenu && (
          <div className="absolute top-full left-0 right-0 mt-1 z-10 bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl shadow-lg max-h-60 overflow-y-auto py-1">
            {notes.length === 0 ? (
              <p className="px-4 py-3 text-sm text-gray-400">No notes yet</p>
            ) : notes.map(note => (
              <button
                key={note.id}
                onClick={() => { setSelectedNote(note); setShowNoteMenu(false) }}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${selectedNote?.id === note.id ? 'text-notion-accent font-medium' : 'text-notion-text dark:text-notion-text-dark'}`}
              >
                <p className="font-medium line-clamp-1">{note.title || 'Untitled'}</p>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{note.content.slice(0, 60)}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Chat window */}
      <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-800 border border-notion-border dark:border-notion-border-dark rounded-xl p-4 mb-4 min-h-[300px] space-y-4">
        {!selectedNote ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12 text-gray-400">
            <Bot size={40} className="mb-3 opacity-40" />
            <p className="font-medium">Select a note above</p>
            <p className="text-sm mt-1">Then ask anything about it</p>
          </div>
        ) : messages.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12 text-gray-400">
            <Bot size={40} className="mb-3 opacity-40 text-notion-accent" />
            <p className="font-medium text-notion-text dark:text-notion-text-dark">Chat about "{selectedNote.title}"</p>
            <p className="text-sm mt-1">Ask questions, get explanations, or explore the content</p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-notion-accent' : 'bg-gray-100 dark:bg-gray-700'}`}>
                {msg.role === 'user'
                  ? <User size={15} className="text-white" />
                  : <Bot size={15} className="text-gray-500 dark:text-gray-400" />
                }
              </div>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-notion-accent text-white rounded-tr-sm'
                  : 'bg-gray-50 dark:bg-gray-700 text-notion-text dark:text-notion-text-dark rounded-tl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0">
              <Bot size={15} className="text-gray-500" />
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={selectedNote ? 'Ask anything about this note… (Enter to send)' : 'Select a note first'}
          disabled={!selectedNote || loading}
          rows={2}
          className="input resize-none flex-1"
        />
        <button
          onClick={send}
          disabled={!selectedNote || !input.trim() || loading}
          className="btn-primary self-end px-4 py-3"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
