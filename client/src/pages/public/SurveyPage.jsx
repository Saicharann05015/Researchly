import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import toast from 'react-hot-toast'
import { getPublicSurvey, submitResponse, verifyRespondent } from '../../api/public.api'
import { useLocalResume } from '../../hooks/useLocalResume'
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
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react'

export default function SurveyPage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  // Generate or read stable sessionId for this respondent session
  const [sessionId] = useState(() => {
    const key = `survey_session_${slug}`
    let id = localStorage.getItem(key)
    if (!id) {
      id = uuidv4()
      localStorage.setItem(key, id)
    }
    return id
  })

  // State to track if intro is completed
  const [started, setStarted] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [duplicateError, setDuplicateError] = useState(null)

  const [respondent, setRespondent] = useState({
    name: '',
    email: '',
    mobile: ''
  })

  // Load / resume progress from localStorage
  const {
    answers,
    currentQId,
    startedAt,
    setAnswers,
    setCurrentQId,
    clearProgress,
  } = useLocalResume(slug)

  // Force light mode for respondents
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    return () => {
      // Restore theme if navigating back to creator app
      try {
        const themeStr = localStorage.getItem('theme-storage')
        if (themeStr) {
          const parsed = JSON.parse(themeStr)
          if (parsed?.state?.theme === 'dark') {
            document.documentElement.classList.add('dark')
          }
        }
      } catch (e) {}
    }
  }, [])

  const answersRef = useRef(answers)
  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  // Fetch stripped public survey config
  const { data, isLoading, error } = useQuery({
    queryKey: ['publicSurvey', slug],
    queryFn: () => getPublicSurvey(slug),
    retry: false,
  })

  // Submit response mutation
  const { mutate: submit, isPending: isSubmitting } = useMutation({
    mutationFn: (payload) => submitResponse(slug, payload),
    onSuccess: () => {
      clearProgress()
      navigate(`/s/${slug}/complete`)
    },
    onError: (err) => {
      toast.error(err.message || 'We could not submit your response. Please try again.')
    },
  })

  const survey = data?.survey
  const questions = survey?.questions || []

  // Compute currently visible questions path based on the state of answers
  const visibleQuestions = getVisibleQuestions(questions, answers)

  // Figure out current question index from the visible path
  const currentIdx = currentQId
    ? visibleQuestions.findIndex((q) => q._id === currentQId)
    : 0

  const activeQuestion = visibleQuestions[currentIdx === -1 ? 0 : currentIdx]

  // If there are existing answers, offer to resume (only show if not already started)
  const hasSavedAnswers = Object.keys(answers).length > 0
  const [showResumePrompt, setShowResumePrompt] = useState(hasSavedAnswers)

  // Ref for focus management
  const questionHeadingRef = useRef(null)

  useEffect(() => {
    // If the survey loaded and we have answers, but currentQId is invalid/null, align it
    if (visibleQuestions.length > 0 && !currentQId) {
      setCurrentQId(visibleQuestions[0]._id)
    }
  }, [visibleQuestions, currentQId, setCurrentQId])

  // Smart focus & scroll management when question changes
  useEffect(() => {
    if (started && activeQuestion && questionHeadingRef.current) {
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' })
      // Focus heading for accessibility (requires tabIndex="-1")
      questionHeadingRef.current.focus()
    }
  }, [currentQId, started, activeQuestion])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col justify-between px-6 py-12 bg-gray-50 dark:bg-[#0B0F14]">
        <div className="max-w-md w-full mx-auto my-auto flex flex-col gap-6 animate-pulse">
          <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-gray-100 dark:border-[#273244] p-8 flex flex-col gap-6">
            <div className="h-8 w-8 bg-gray-200 rounded-full mb-2"></div>
            <div className="h-8 w-3/4 bg-gray-200 rounded-md"></div>
            <div className="h-4 w-full bg-gray-200 rounded-md mt-2"></div>
            <div className="h-4 w-5/6 bg-gray-200 rounded-md"></div>
            <div className="mt-6 border-t border-gray-100 dark:border-[#273244] pt-6">
              <div className="h-10 w-full bg-indigo-100 rounded-xl"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Error layouts
  if (error) {
    let title = 'Oops!'
    let message = error.message

    if (error.code === 'SURVEY_CLOSED' || error.message.includes('closed')) {
      title = 'Research Closed'
      message = 'This research is no longer accepting responses. Thank you for your interest!'
    }

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center py-10 px-6">
          <span className="text-4xl mb-4 block">⚠️</span>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">{title}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
        </Card>
      </div>
    )
  }

  if (!survey || questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center py-10 px-6">
          <span className="text-4xl mb-4 block">❓</span>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Not Found</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">This survey has no questions or does not exist.</p>
        </Card>
      </div>
    )
  }

  // Handle answers
  const handleAnswerChange = (value) => {
    setAnswers((prev) => ({
      ...prev,
      [activeQuestion._id]: value,
    }))
  }

  // Navigation actions
  const goNext = () => {
    const currentAnswers = answersRef.current
    const currentAnswer = currentAnswers[activeQuestion._id]
    
    const isEmptyArray = Array.isArray(currentAnswer) && currentAnswer.length === 0
    if (activeQuestion.required && (currentAnswer === undefined || currentAnswer === null || currentAnswer === '' || isEmptyArray)) {
      toast.error('This question is required.')
      return
    }

    // Re-evaluate logic engine to get fresh path
    const updatedAnswers = { ...currentAnswers }
    const freshVisible = getVisibleQuestions(questions, updatedAnswers)

    // Check if we just answered the last question in the path
    const freshIdx = freshVisible.findIndex((q) => q._id === activeQuestion._id)
    if (freshIdx === freshVisible.length - 1) {
      // Assemble answers array for backend payload, filtering out empties and coercing types
      const answerPayload = Object.entries(answers)
        .filter(([qId, _]) => freshVisible.some(q => q._id === qId))
        .filter(([_, val]) => {
          if (val === undefined || val === null || val === '') return false
          if (Array.isArray(val) && (val.length === 0 || val.every(v => !v))) return false
          return true
        })
        .map(([qId, val]) => {
          const q = questions.find((q) => q._id === qId)
          let finalVal = val
          if (q) {
            if (q.type === 'short_text' && typeof val !== 'string') {
              finalVal = Array.isArray(val) ? val.filter(Boolean).join(', ') : String(val)
            } else if (q.type === 'multiple_choice' && !Array.isArray(val)) {
              finalVal = [String(val)]
            } else if (q.type === 'single_choice' && typeof val !== 'string') {
              finalVal = Array.isArray(val) ? (val.find(Boolean) || '') : String(val)
            } else if (q.type === 'yes_no' && typeof val !== 'string') {
              const strVal = Array.isArray(val) ? (val.find(Boolean) || '') : String(val)
              finalVal = (strVal === 'Yes' || strVal === 'No') ? strVal : 'Yes'
            } else if (q.type === 'rating' && typeof val !== 'number') {
              finalVal = Number(val) || 1
            }
          }
          return {
            questionId: qId,
            value: finalVal,
          }
        })
        .filter((ans) => {
           // final check to drop coerced values that ended up empty anyway
           if (ans.value === '') return false
           if (Array.isArray(ans.value) && ans.value.length === 0) return false
           return true
        })

      // Calculate completion duration
      const durationSeconds = Math.round(
        (new Date().getTime() - new Date(startedAt).getTime()) / 1000
      )

      submit({
        sessionId,
        answers: answerPayload,
        startedAt,
        durationSeconds,
        respondent: survey.settings?.responseCollection === 'identify' ? respondent : undefined
      })
      return
    }

    // Otherwise advance to next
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
    // Clear answer on skip
    setAnswers((prev) => {
      const copy = { ...prev }
      delete copy[activeQuestion._id]
      return copy
    })

    // Advance
    const currentAnswers = answersRef.current
    const freshVisible = getVisibleQuestions(questions, { ...currentAnswers, [activeQuestion._id]: null })
    const freshIdx = freshVisible.findIndex((q) => q._id === activeQuestion._id)
    if (freshIdx === freshVisible.length - 1) {
      // Finalize
      const answerPayload = Object.entries({ ...currentAnswers, [activeQuestion._id]: null })
        .filter(([qId, _]) => freshVisible.some(q => q._id === qId))
        .filter(([_, val]) => {
          if (val === undefined || val === null || val === '') return false
          if (Array.isArray(val) && (val.length === 0 || val.every(v => !v))) return false
          return true
        })
        .map(([qId, val]) => {
          const q = questions.find((q) => q._id === qId)
          let finalVal = val
          if (q) {
            if (q.type === 'short_text' && typeof val !== 'string') {
              finalVal = Array.isArray(val) ? val.filter(Boolean).join(', ') : String(val)
            } else if (q.type === 'multiple_choice' && !Array.isArray(val)) {
              finalVal = [String(val)]
            } else if (q.type === 'single_choice' && typeof val !== 'string') {
              finalVal = Array.isArray(val) ? (val.find(Boolean) || '') : String(val)
            } else if (q.type === 'yes_no' && typeof val !== 'string') {
              const strVal = Array.isArray(val) ? (val.find(Boolean) || '') : String(val)
              finalVal = (strVal === 'Yes' || strVal === 'No') ? strVal : 'Yes'
            } else if (q.type === 'rating' && typeof val !== 'number') {
              finalVal = Number(val) || 1
            }
          }
          return {
            questionId: qId,
            value: finalVal,
          }
        })
        .filter((ans) => {
           // final check to drop coerced values that ended up empty anyway
           if (ans.value === '') return false
           if (Array.isArray(ans.value) && ans.value.length === 0) return false
           return true
        })

      const durationSeconds = Math.round(
        (new Date().getTime() - new Date(startedAt).getTime()) / 1000
      )

      submit({
        sessionId,
        answers: answerPayload,
        startedAt,
        durationSeconds,
        respondent: survey.settings?.responseCollection === 'identify' ? respondent : undefined
      })
      return
    }

    const nextQ = freshVisible[freshIdx + 1]
    setCurrentQId(nextQ._id)
  }

  // Resume selection handler
  const resumeSurvey = (shouldResume) => {
    if (shouldResume) {
      setStarted(true)
    } else {
      clearProgress()
      if (visibleQuestions.length > 0) {
        setCurrentQId(visibleQuestions[0]._id)
      }
    }
    setShowResumePrompt(false)
  }

  // RENDER: Resume prompt screen
  if (showResumePrompt) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-center p-4">
        <Card className="max-w-md w-full py-8 px-6 text-center">
          <span className="text-4xl mb-4 block">👋</span>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Continue where you left off?</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            We found some unsaved answers from your previous visit.
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="secondary" onClick={() => resumeSurvey(false)}>
              Start over
            </Button>
            <Button onClick={() => resumeSurvey(true)}>
              Yes, continue
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  const handleStart = async () => {
    // Validate identity form if enabled
    if (survey.settings?.responseCollection === 'identify') {
      const reqs = survey.settings.identifyRequirements || {}
      if (reqs.name === 'required' && !respondent.name.trim()) {
        return toast.error('Please enter your name.')
      }
      if (reqs.email === 'required' && !respondent.email.trim()) {
        return toast.error('Please enter your email.')
      }
      if (reqs.mobile === 'required' && !respondent.mobile.trim()) {
        return toast.error('Please enter your mobile number.')
      }
    }

    try {
      setIsVerifying(true)
      await verifyRespondent(slug, { 
        sessionId, 
        respondent: survey.settings?.responseCollection === 'identify' ? respondent : undefined 
      })
      setStarted(true)
    } catch (err) {
      if (err.status === 403) {
        setDuplicateError(err.message || 'You have already submitted a response.')
      } else {
        toast.error('Could not verify session. Please try again.')
      }
    } finally {
      setIsVerifying(false)
    }
  }

  // RENDER: Survey Introduction Screen
  if (!started) {
    if (duplicateError) {
      return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center py-12 px-6">
            <span className="text-4xl mb-4 block">🙏</span>
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Already Responded</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{duplicateError}</p>
          </Card>
        </div>
      )
    }

    const needsIdentity = survey.settings?.responseCollection === 'identify'
    const reqs = survey.settings?.identifyRequirements || {}

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex flex-col justify-between px-6 py-12">
        <div className="max-w-md w-full mx-auto my-auto flex flex-col gap-6">
          {/* Trust Banner to reassure respondents from WhatsApp */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col gap-2 shadow-sm text-center">
            <div className="flex items-center justify-center gap-2">
              <ShieldCheck className="text-emerald-600" size={20} />
              <span className="text-base font-semibold text-emerald-800">
                100% Secure & Protected Link
              </span>
            </div>
            <p className="text-sm font-medium text-emerald-700 leading-relaxed max-w-sm mx-auto">
              I am Sai Charan. I am trying to gather responses to make decisions regarding my startup. Kindly cooperate with me, and lastly, thank you so much for giving your valuable time! You are completely secured—please don't think of this link as malware.
            </p>
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-gray-100 dark:border-[#273244] p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-3xl">👋</span>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 leading-tight tracking-tight">
                {survey.title}
              </h1>
              {survey.description && (
                <p className="text-gray-600 dark:text-gray-400 text-sm font-normal leading-relaxed">
                  {survey.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 py-3 border-y border-gray-100 dark:border-[#273244]">
              <span className="text-xl">⏱️</span>
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Takes about</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {survey.estimatedTime ? `~${Math.ceil(survey.estimatedTime / 60)} min` : '~1 minute'}
                </p>
              </div>
            </div>

            {needsIdentity && (
              <div className="flex flex-col gap-4 mt-2">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Before we begin:</p>
                {['name', 'email', 'mobile'].map(field => {
                  if (reqs[field] === 'off') return null
                  const isRequired = reqs[field] === 'required'
                  return (
                    <div key={field} className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                        {field} {isRequired ? '*' : '(Optional)'}
                      </label>
                      <input
                        type={field === 'email' ? 'email' : field === 'mobile' ? 'tel' : 'text'}
                        value={respondent[field]}
                        onChange={(e) => setRespondent(prev => ({ ...prev, [field]: e.target.value }))}
                        className="w-full rounded-lg border-gray-200 dark:border-[#273244] px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500 transition-shadow outline-none"
                        placeholder={`Enter your ${field}`}
                        required={isRequired}
                      />
                    </div>
                  )
                })}
              </div>
            )}

            <Button
              size="lg"
              className="w-full mt-2"
              onClick={handleStart}
              loading={isVerifying}
            >
              Start Answering
            </Button>
            
            {needsIdentity && (
              <p className="text-center text-xs text-gray-400 mt-1">
                Your answers will be used only for this research.
              </p>
            )}
          </div>
        </div>

        {!needsIdentity && (
          <div className="text-center text-xs text-gray-400 mt-6">
            Your responses are stored anonymously.
          </div>
        )}
      </div>
    )
  }

  if (!activeQuestion) return null

  const isLastQuestion = currentIdx === visibleQuestions.length - 1
  const isAutoAdvanceType = ['single_choice', 'yes_no', 'rating', 'price'].includes(activeQuestion.type)
  const showNextButton = !isAutoAdvanceType || isLastQuestion

  // RENDER: Answering Interface (Conversational)
  return (
    <div className="min-h-screen bg-white dark:bg-[#111827] flex flex-col justify-between">
      {/* Top Progress bar */}
      <header className="px-6 pt-6 pb-2 max-w-xl w-full mx-auto">
        <ProgressBar
          current={currentIdx + 1}
          total={visibleQuestions.length}
          estimatedSeconds={survey.estimatedTime}
        />
      </header>

      {/* Main question slide area */}
      <main className="flex-1 flex items-center justify-center px-6 py-6 max-w-xl w-full mx-auto">
        <div className="w-full flex flex-col gap-6">
          {/* Question Text */}
          <QuestionTransition questionId={activeQuestion._id}>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
                {String(currentIdx + 1).padStart(2, '0')}
              </span>
              <h2 
                ref={questionHeadingRef}
                tabIndex="-1"
                className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight focus:outline-none"
              >
                {activeQuestion.text}
              </h2>
              {activeQuestion.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {activeQuestion.description}
                </p>
              )}
            </div>
          </QuestionTransition>

          {/* Interactive Answer Elements */}
          <div className="w-full">
            {activeQuestion.type === 'single_choice' && (
              <SingleChoice
                options={activeQuestion.options}
                value={answers[activeQuestion._id]}
                onChange={handleAnswerChange}
                onNext={isLastQuestion ? undefined : goNext}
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
                onNext={isLastQuestion ? undefined : goNext}
              />
            )}
            {activeQuestion.type === 'rating' && (
              <Rating
                scale={activeQuestion.ratingScale}
                value={answers[activeQuestion._id]}
                onChange={handleAnswerChange}
                onNext={isLastQuestion ? undefined : goNext}
              />
            )}
            {activeQuestion.type === 'price' && (
              <PriceSelect
                options={activeQuestion.options}
                value={answers[activeQuestion._id]}
                onChange={handleAnswerChange}
                onNext={isLastQuestion ? undefined : goNext}
              />
            )}
            {activeQuestion.type === 'short_text' && (
              <ShortText
                maxLength={activeQuestion.maxLength}
                value={answers[activeQuestion._id]}
                onChange={handleAnswerChange}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer Navigation Bar - Sticky with safe area padding */}
      <footer 
        className="px-6 pt-4 border-t border-gray-100 dark:border-[#273244] bg-gray-50 dark:bg-[#0B0F14]/90 backdrop-blur-sm sticky bottom-0 z-10 transition-colors"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-xl mx-auto flex items-center justify-between gap-4">
          <Button
            variant="ghost"
            onClick={goBack}
            className="gap-1 px-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100"
          >
            <ArrowLeft size={16} /> Back
          </Button>

          <div className="flex gap-2">
            {!activeQuestion.required && (
              <Button
                variant="ghost"
                onClick={skipQuestion}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300"
              >
                Skip
              </Button>
            )}

            {/* Next/Submit Button */}
            {showNextButton && (
              <Button
                onClick={goNext}
                loading={isSubmitting}
                className="gap-1 px-5 shadow-sm"
              >
                {isLastQuestion ? 'Complete' : 'Continue'}{' '}
                <ArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
