import { useState, useCallback } from 'react'
import api from '../utils/api'
import toast from 'react-hot-toast'

export function useNotes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchNotes = useCallback(async (params = {}) => {
    setLoading(true)
    try {
      const res = await api.get('/api/notes', { params })
      setNotes(res.data)
    } catch {
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }, [])

  const createNote = async (data) => {
    const res = await api.post('/api/notes', data)
    setNotes(prev => [res.data, ...prev])
    return res.data
  }

  const updateNote = async (id, data) => {
    const res = await api.put(`/api/notes/${id}`, data)
    setNotes(prev => prev.map(n => n.id === id ? res.data : n))
    return res.data
  }

  const deleteNote = async (id) => {
    await api.delete(`/api/notes/${id}`)
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  const togglePin = async (note) => {
    return updateNote(note.id, { is_pinned: !note.is_pinned })
  }

  return { notes, loading, fetchNotes, createNote, updateNote, deleteNote, togglePin }
}
