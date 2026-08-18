import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getSurvey, publishSurvey } from '../../api/surveys.api'
import { getVisibleQuestions } from '../../utils/surveyEngine'

// Question Type components
import SingleChoice from '../../components/respondent/SingleChoice'
import MultipleChoice from '../../components/respondent/MultipleChoice'
import YesNo from '../../components/respondent/YesNo'
import Rating from '../../components/respondent/Rating'
import PriceSelect from '../../components/respondent/PriceSelect'
import ShortText from '../../components/respondent/ShortText'

// UI Primitives
import ProgressBar from '../../components/ui/ProgressBar'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Card from '../../components/ui/Card'
import QuestionTransition from '../../components/respondent/QuestionTransition'
import { ArrowLeft, ArrowRight, CheckCircle, Globe } from 'lucide-react'
import CreatorLayout from '../../components/layout/CreatorLayout'

export default function SurveyPreviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // State to simulate respondent experience
  const [started, setStarted] = useState(false)
  const [answers, setAnswers] = useState({})
  const [currentQId, setCurrentQId] = useState(null)
  const [isCompletedSim, setIsCompletedSim] = useState(false)

  // Fetch full survey configuration (including private metadata for publishing validation)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['survey', id],
    queryFn: () => getSurvey(id),
  })

  // Publish survey mutation
  const { mutate: publish, isPending: isPublishing } = useMutation({
    mutationFn: () => publishSurvey(id),
    onSuccess: (res) => {
      queryClient.setQueryData(['survey', id], res)
      queryClient.invalidateQueries({ queryKey: ['surveys'] })
      toast.success('Survey published successfully! 🚀')
      navigate(`/surveys/${id}/results`)
    },
    onError: (err) => {
      toast.error(err.message || 'Could not publish survey. Check your logic and details.')
    },
  })

  const survey = data?.survey
  const questions = survey?.questions || []

  // Compute visible path using simulated answers
  const visibleQuestions = getVisibleQuestions(questions, answers)
  const currentIdx = currentQId
    ? visibleQuestions.findIndex((q) => q._id === currentQId)
    : 0
  const activeQuestion = visibleQuestions[currentIdx === -1 ? 0 : currentIdx]

  useEffect(() => {
    if (visibleQuestions.length > 0 && !currentQId) {
      setCurrentQId(visibleQuestions[0]._id)
    }
  }, [visibleQuestions, currentQId])

  if (isLoading) return <CreatorLayout><div className="flex justify-center py-20"><Spinner size="lg" /></div></CreatorLayout>
  if (isError || !survey) return <CreatorLayout><Card className="text-center py-10">Error loading preview.</Card></CreatorLayout>

  const handleAnswerChange = (value) => {
    setAnswers((prev) => ({
      ...prev,
      [activeQuestion._id]: value,
    }))
  }

  const goNext = () => {
    const currentAnswer = answers[activeQuestion._id]
    if (activeQuestion.required && (currentAnswer === undefined || currentAnswer === null || currentAnswer === '')) {
      toast.error('This question is required.')
      return
    }

    const freshVisible = getVisibleQuestions(questions, answers)
    const freshIdx = freshVisible.findIndex((q) => q._id === activeQuestion._id)

    if (freshIdx === freshVisible.length - 1) {
      setIsCompletedSim(true)
      return
    }

    const nextQ = freshVisible[freshIdx + 1]
    setCurrentQId(nextQ._id)
  }

  const goBack = () => {
    if (currentIdx > 0) {
      const prevQ = visibleQuestions[currentIdx - 1]
      setCurrentQId(prevQ._id)
    } else {
      setStarted(false)
    }
  }

  const skipQuestion = () => {
    setAnswers((prev) => {
      const copy = { ...prev }
      delete copy[activeQuestion._id]
      return copy
    })

    const freshVisible = getVisibleQuestions(questions, { ...answers, [activeQuestion._id]: null })
    const freshIdx = freshVisible.findIndex((q) => q._id === activeQuestion._id)

    if (freshIdx === freshVisible.length - 1) {
      setIsCompletedSim(true)
      return
    }

    const nextQ = freshVisible[freshIdx + 1]
    setCurrentQId(nextQ._id)
  }

  const resetSimulation = () => {
    setAnswers({})
    setStarted(false)
    setIsCompletedSim(false)
    if (questions.length > 0) {
      setCurrentQId(questions[0]._id)
    }
  }

  return (
    <CreatorLayout>
      {/* Top Banner indicating preview mode */}
      <div className="bg-indigo-600 rounded-2xl p-4 text-white flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-bold flex items-center gap-1.5 text-sm sm:text-base">
            <Globe size={18} /> Previewing Survey
          </h2>
          <p className="text-xs text-indigo-100 mt-0.5">
            Test the conversational flow. Submitting here won't record any results.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/surveys/${id}/edit`)} className="text-white hover:bg-indigo-700">
            Back to Edit
          </Button>
          {survey.status === 'draft' ? (
            <Button size="sm" onClick={() => publish()} loading={isPublishing} style={{ backgroundColor: 'white', color: '#4f46e5' }} className="hover:opacity-90 border-transparent shadow-sm">
              <CheckCircle size={15} /> Publish Survey
            </Button>
          ) : (
            <Button size="sm" disabled className="bg-indigo-700 text-indigo-300">
              Already Published
            </Button>
          )}
        </div>
      </div>

      {/* Respondent simulator container (replicates mobile aspect ratio) */}
      <div className="max-w-md mx-auto border-4 border-gray-200 dark:border-[#273244] rounded-[2.5rem] bg-white dark:bg-[#111827] h-[680px] overflow-hidden flex flex-col relative shadow-xl">
        {/* Simulator Notch */}
        <div className="w-32 h-4 bg-gray-200 rounded-b-xl mx-auto absolute top-0 left-0 right-0 z-20 flex justify-center items-center">
          <div className="w-3 h-3 bg-gray-400 rounded-full" />
        </div>

        {/* Simulator Screen */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto pt-6">
          {isCompletedSim ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <span className="text-4xl mb-4">🎉</span>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">Simulated Completion</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                Your survey flow works! No answers were written to the database.
              </p>
              <Button size="sm" onClick={resetSimulation}>
                Test again
              </Button>
            </div>
          ) : !started ? (
            <div className="flex-1 flex flex-col justify-between p-6">
              <div className="my-auto flex flex-col gap-5">
                <span className="text-2xl">👋 Hi!</span>
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">{survey.title}</h3>
                {survey.description && <p className="text-sm text-gray-500 dark:text-gray-400">{survey.description}</p>}
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex items-center gap-2">
                  <span className="text-xl">⏱️</span>
                  <div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Takes about</p>
                    <p className="text-xs text-gray-400">{`~${Math.ceil(survey.estimatedTime / 60)} min`}</p>
                  </div>
                </div>
              </div>
              <Button onClick={() => setStarted(true)} className="w-full">
                Start Answering
              </Button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              {/* Simulator Progress Bar */}
              <div className="px-5 pt-4">
                <ProgressBar
                  current={currentIdx + 1}
                  total={visibleQuestions.length}
                />
              </div>

              {/* Simulated Question Area */}
              <div className="flex-1 flex items-center justify-center p-5">
                {activeQuestion ? (
                  <div className="w-full flex flex-col gap-5">
                    <QuestionTransition questionId={activeQuestion._id}>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold uppercase text-indigo-500">
                          {String(currentIdx + 1).padStart(2, '0')}
                        </span>
                        <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-tight">
                          {activeQuestion.text}
                        </h4>
                        {activeQuestion.description && (
                          <p className="text-xs text-gray-400">{activeQuestion.description}</p>
                        )}
                      </div>
                    </QuestionTransition>

                    <div className="w-full">
                      {activeQuestion.type === 'single_choice' && (
                        <SingleChoice
                          options={activeQuestion.options}
                          value={answers[activeQuestion._id]}
                          onChange={handleAnswerChange}
                          onNext={goNext}
                        />
                      )}
                      {activeQuestion.type === 'multiple_choice' && (
                        <MultipleChoice
                          options={activeQuestion.options}
                          value={answers[activeQuestion._id]}
                          onChange={handleAnswerChange}
                        />
                      )}
                      {activeQuestion.type === 'yes_no' && (
                        <YesNo
                          value={answers[activeQuestion._id]}
                          onChange={handleAnswerChange}
                          onNext={goNext}
                        />
                      )}
                      {activeQuestion.type === 'rating' && (
                        <Rating
                          scale={activeQuestion.ratingScale}
                          value={answers[activeQuestion._id]}
                          onChange={handleAnswerChange}
                          onNext={goNext}
                        />
                      )}
                      {activeQuestion.type === 'price' && (
                        <PriceSelect
                          options={activeQuestion.options}
                          value={answers[activeQuestion._id]}
                          onChange={handleAnswerChange}
                          onNext={goNext}
                        />
                      )}
                      {activeQuestion.type === 'short_text' && (
                        <ShortText
                          maxLength={activeQuestion.maxLength}
                          value={answers[activeQuestion._id] || ''}
                          onChange={handleAnswerChange}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No question configuration.</p>
                )}
              </div>

              {/* Simulator Navigation Buttons */}
              <div className="px-5 py-4 border-t border-gray-100 dark:border-[#273244] bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-between">
                <Button variant="ghost" onClick={goBack} className="gap-1 px-2 py-1 text-xs text-gray-500 dark:text-gray-400">
                  <ArrowLeft size={13} /> Back
                </Button>
                <div className="flex gap-2">
                  {!activeQuestion.required && (
                    <Button variant="ghost" onClick={skipQuestion} className="text-xs text-gray-400 px-2">
                      Skip
                    </Button>
                  )}
                  {(['multiple_choice', 'short_text'].includes(activeQuestion.type) ||
                    !['single_choice', 'yes_no', 'rating', 'price'].includes(activeQuestion.type)) && (
                    <Button onClick={goNext} size="sm" className="gap-1 text-xs px-4">
                      {currentIdx === visibleQuestions.length - 1 ? 'Submit' : 'Continue'}{' '}
                      <ArrowRight size={13} />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </CreatorLayout>
  )
}
