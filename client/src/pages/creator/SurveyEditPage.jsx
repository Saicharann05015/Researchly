import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import toast from 'react-hot-toast'
import { getSurvey, updateSurvey } from '../../api/surveys.api'
import CreatorLayout from '../../components/layout/CreatorLayout'
import QuestionCard from '../../components/survey/QuestionCard'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Card from '../../components/ui/Card'
import { Plus, Save, Play, CheckCircle, Settings } from 'lucide-react'
import SurveySettingsModal from '../../components/survey/SurveySettingsModal'

export default function SurveyEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Local state for optimistic updates / editing
  const [questions, setQuestions] = useState([])
  const [settings, setSettings] = useState(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['survey', id],
    queryFn: () => getSurvey(id),
  })

  // Initialize local state when data loads
  useEffect(() => {
    if (data?.survey) {
      setQuestions(data.survey.questions || [])
      setSettings(data.survey.settings || {})
      setHasUnsavedChanges(false)
    }
  }, [data?.survey])

  const { mutate: save, isPending: isSaving } = useMutation({
    mutationFn: (updates) => updateSurvey(id, updates),
    onSuccess: (res) => {
      queryClient.setQueryData(['survey', id], res)
      setHasUnsavedChanges(false)
      toast.success('Changes saved.')
    },
    onError: (err) => toast.error(err.message),
  })

  if (isLoading) return <CreatorLayout><div className="flex justify-center py-20"><Spinner size="lg" /></div></CreatorLayout>
  if (isError) return <CreatorLayout><Card className="text-center py-10">Error loading survey.</Card></CreatorLayout>

  const survey = data?.survey
  if (!survey) return null

  // Question manipulation
  const addQuestion = (initialData, insertAfterIndex = -1) => {
    const newId = uuidv4()
    
    const initialText = typeof initialData === 'string' ? initialData : (initialData?.text || '')
    const initialType = initialData?.type || 'single_choice'

    const newQ = {
      _id: newId,
      type: initialType,
      text: initialText,
      description: '',
      required: true,
      options: ['single_choice', 'multiple_choice', 'price'].includes(initialType) ? [
        { id: uuidv4(), label: 'Option 1' },
        { id: uuidv4(), label: 'Option 2' },
      ] : [],
      logic: [],
    }

    setQuestions((prev) => {
      if (typeof insertAfterIndex === 'number' && insertAfterIndex >= 0 && insertAfterIndex < prev.length) {
        const copy = [...prev]
        copy.splice(insertAfterIndex + 1, 0, newQ)
        return copy
      }
      return [...prev, newQ]
    })
    setHasUnsavedChanges(true)

    setTimeout(() => {
      const el = document.getElementById(`question-${newId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } else {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
      }
    }, 100)

    return newId
  }

  const updateQuestion = (idx, updatedQ) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? updatedQ : q)))
    setHasUnsavedChanges(true)
  }

  const deleteQuestion = (qId) => {
    if (!window.confirm('Delete this question?')) return
    setQuestions((prev) => prev.filter((q) => q._id !== qId))
    setHasUnsavedChanges(true)
  }

  const moveUp = (idx) => {
    if (idx === 0) return
    setQuestions((prev) => {
      const copy = [...prev]
      const temp = copy[idx]
      copy[idx] = copy[idx - 1]
      copy[idx - 1] = temp
      return copy
    })
    setHasUnsavedChanges(true)
  }

  const moveDown = (idx) => {
    if (idx === questions.length - 1) return
    setQuestions((prev) => {
      const copy = [...prev]
      const temp = copy[idx]
      copy[idx] = copy[idx + 1]
      copy[idx + 1] = temp
      return copy
    })
    setHasUnsavedChanges(true)
  }

  const handleSave = () => {
    // Frontend validation to prevent opaque backend errors
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.text?.trim()) {
        toast.error(`Question ${i + 1} is missing text.`)
        return
      }
      if (q.logic && q.logic.length > 0) {
        for (let j = 0; j < q.logic.length; j++) {
          const rule = q.logic[j]
          if (!rule.condition?.questionId) {
            toast.error(`Please select a question for the IF condition in Q${i + 1}.`)
            return
          }
          if (rule.action !== 'end' && !rule.targetQuestionId) {
            toast.error(`Please select a target for the THEN action in Q${i + 1}.`)
            return
          }
        }
      }
    }
    save({ questions, settings })
  }

  return (
    <CreatorLayout>
      {/* Header stickied for easy access to actions */}
      <div className="sticky top-14 z-10 bg-gray-50 dark:bg-[#0B0F14]/95 backdrop-blur py-3 sm:py-4 border-b border-gray-200 dark:border-[#273244] mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100 transition-colors">
              Dashboard
            </Link>
            <span className="text-gray-400">/</span>
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
              {survey.title}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1 truncate">Edit Questions</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            className="w-10 h-10 p-0 flex items-center justify-center text-gray-500 dark:text-gray-400" 
            onClick={() => setIsSettingsOpen(true)}
            title="Survey Settings"
          >
            <Settings size={18} />
          </Button>

          {survey.status === 'draft' ? (
             <Button
               variant="ghost"
               className="gap-1.5"
               onClick={() => navigate(`/surveys/${id}/preview`)}
             >
               <Play size={16} /> Preview & Publish
             </Button>
          ) : (
            <Link to={`/s/${survey.slug}`} target="_blank" className="flex items-center">
               <Button variant="secondary" className="gap-1.5">
                 <CheckCircle size={16} className="text-green-500" /> Published
               </Button>
            </Link>
          )}

          <Button
            onClick={handleSave}
            loading={isSaving}
            className="gap-1.5 min-w-[100px]"
            variant={hasUnsavedChanges ? 'primary' : 'secondary'}
          >
            <Save size={16} />
            {hasUnsavedChanges ? 'Save draft' : 'Saved'}
          </Button>
        </div>
      </div>

      <SurveySettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        initialSettings={settings}
        onSave={(newSettings) => {
          setSettings(newSettings)
          setHasUnsavedChanges(true)
        }}
      />

      <div className="max-w-2xl mx-auto pb-32">
        <div className="flex flex-col gap-6">
          {questions.length === 0 ? (
            <Card className="text-center py-16">
              <p className="text-3xl mb-4">📝</p>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">No questions yet</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                Add your first question. Remember, don't ask what you don't need to know.
              </p>
              <Button onClick={addQuestion} className="mx-auto">Add first question</Button>
            </Card>
          ) : (
            questions.map((q, idx) => (
              <QuestionCard
                key={q._id}
                question={q}
                index={idx}
                total={questions.length}
                allQuestions={questions}
                onChange={(updatedQ) => updateQuestion(idx, updatedQ)}
                onDelete={deleteQuestion}
                onMoveUp={() => moveUp(idx)}
                onMoveDown={() => moveDown(idx)}
                onAddQuestion={addQuestion}
              />
            ))
          )}
        </div>

        {questions.length > 0 && (
          <div className="mt-8 flex justify-center">
            <Button variant="secondary" onClick={addQuestion} className="gap-1.5 rounded-full px-6 shadow-sm">
              <Plus size={16} /> Add another question
            </Button>
          </div>
        )}
      </div>
    </CreatorLayout>
  )
}
