import { useState, useEffect } from 'react'

/**
 * Custom hook to manage survey progress in local storage.
 * Keyed by survey slug.
 */
export function useLocalResume(slug) {
  const key = `survey_progress_${slug}`

  const [progress, setProgress] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved) {
        return JSON.parse(saved)
      }
    } catch (e) {
      console.error('Error reading localStorage survey progress:', e)
    }
    return { answers: {}, currentQId: null, startedAt: new Date().toISOString() }
  })

  // Update localStorage when progress state changes
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(progress))
    } catch (e) {
      console.error('Error saving localStorage survey progress:', e)
    }
  }, [key, progress])

  const setAnswers = (updater) => {
    setProgress((prev) => {
      const nextAnswers = typeof updater === 'function' ? updater(prev.answers) : updater
      return { ...prev, answers: nextAnswers }
    })
  }

  const setCurrentQId = (currentQId) => {
    setProgress((prev) => ({ ...prev, currentQId }))
  }

  const clearProgress = () => {
    try {
      localStorage.removeItem(key)
    } catch (e) {
      console.error('Error clearing localStorage survey progress:', e)
    }
    setProgress({ answers: {}, currentQId: null, startedAt: new Date().toISOString() })
  }

  return {
    progress,
    answers: progress.answers,
    currentQId: progress.currentQId,
    startedAt: progress.startedAt,
    setAnswers,
    setCurrentQId,
    clearProgress,
  }
}
