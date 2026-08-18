import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getSurvey } from '../../api/surveys.api'
import { getResponse } from '../../api/responses.api'
import CreatorLayout from '../../components/layout/CreatorLayout'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import { ArrowLeft, Clock } from 'lucide-react'

export default function ResponseDetailPage() {
  const { id, responseId } = useParams()
  const navigate = useNavigate()

  // Load Survey configuration
  const { data: surveyData, isLoading: isSurveyLoading } = useQuery({
    queryKey: ['survey', id],
    queryFn: () => getSurvey(id),
  })

  // Load Response detail
  const { data: responseData, isLoading: isResponseLoading } = useQuery({
    queryKey: ['response', id, responseId],
    queryFn: () => getResponse(id, responseId),
  })

  const isLoading = isSurveyLoading || isResponseLoading
  if (isLoading) return <CreatorLayout><div className="flex justify-center py-20"><Spinner size="lg" /></div></CreatorLayout>

  const survey = surveyData?.survey
  const response = responseData?.response

  if (!survey || !response) {
    return (
      <CreatorLayout>
        <Card className="text-center py-10">Response not found.</Card>
      </CreatorLayout>
    )
  }

  // Map response answers by questionId for simple O(1) lookup
  const answerMap = {}
  response.answers.forEach((ans) => {
    answerMap[ans.questionId] = ans.value
  })

  return (
    <CreatorLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        {/* Back Link */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/surveys/${id}/results`)}
            className="gap-1 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100"
          >
            <ArrowLeft size={16} /> Back to Results
          </Button>
        </div>

        {/* Header Metadata */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-[#273244] pb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Response Detail</h1>
            <p className="text-xs text-gray-400 mt-1">
              Session ID: <span className="font-mono">{response.sessionId}</span>
            </p>
          </div>
          {response.durationSeconds && (
            <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-full text-xs font-semibold text-gray-600 dark:text-gray-400">
              <Clock size={14} /> {response.durationSeconds}s duration
            </div>
          )}
        </div>

        {/* Q&A List */}
        <div className="flex flex-col gap-4">
          {survey.questions.map((q, idx) => {
            const rawVal = answerMap[q._id]
            const isAnswered = rawVal !== undefined && rawVal !== null && rawVal !== ''
            const displayVal = isAnswered
              ? Array.isArray(rawVal)
                ? rawVal.join(', ')
                : String(rawVal)
              : null

            return (
              <Card key={q._id} className={!isAnswered ? 'opacity-60 border-dashed bg-gray-50 dark:bg-[#0B0F14]/50' : ''}>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 dark:text-gray-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 leading-tight">
                      {q.text}
                    </p>
                    <div className="mt-3">
                      {isAnswered ? (
                        <p className="text-sm text-indigo-700 bg-indigo-50/50 border border-indigo-100/50 rounded-xl px-4 py-3 font-medium inline-block max-w-full break-words">
                          {displayVal}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400 italic">
                          Skipped / branch bypassed
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </CreatorLayout>
  )
}
