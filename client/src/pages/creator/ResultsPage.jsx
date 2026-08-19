import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSurvey, closeSurvey, publishSurvey } from '../../api/surveys.api'
import { getResponses, getAnalytics, exportCSV } from '../../api/responses.api'
import CreatorLayout from '../../components/layout/CreatorLayout'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import {
  Download,
  Copy,
  ExternalLink,
  Lock,
  Unlock,
  Eye,
  Info,
} from 'lucide-react'
import toast from 'react-hot-toast'

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#e11d48']

function CopyLinkCard({ survey }) {
  const url = `${window.location.origin}/s/${survey.slug}`

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url)
    toast.success('Link copied to clipboard!')
  }

  const share = async () => {
    if (navigator.share) {
      try {
        const customText = survey.description || survey.objective
        const defaultText = `🛡️ *100% SECURE & PROTECTED LINK*\n\nHi, I am *Sai Charan*.\n\nI am trying to gather responses to make decisions regarding my startup. Kindly cooperate with me, and lastly, thank you so much for giving your valuable time!\n\n✅ _You are completely secured—please don't think of this link as malware._`
        
        await navigator.share({
          title: survey.title,
          text: `${customText ? customText : defaultText}\n\n👇 *Click below to start:*\n\n`,
          url: url,
        })
      } catch (err) {
        console.error('Share error:', err)
      }
    } else {
      copyToClipboard()
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Share Research</h3>
      <div className="flex items-center gap-2 border border-gray-200 dark:border-[#273244] rounded-xl px-3 py-2 bg-gray-50 dark:bg-[#0B0F14]">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate flex-1 select-all">
          {url}
        </span>
        <button
          onClick={copyToClipboard}
          className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"
          title="Copy Link"
        >
          <Copy size={15} />
        </button>
      </div>
      <div className="flex gap-2">
        <Button onClick={share} className="flex-1 text-xs" size="sm">
          Share Link
        </Button>
        <a href={url} target="_blank" rel="noreferrer" className="flex-1">
          <Button variant="secondary" className="w-full text-xs gap-1" size="sm">
            <ExternalLink size={13} /> Open Survey
          </Button>
        </a>
      </div>
    </Card>
  )
}

function QuestionChart({ question, tally = {} }) {
  // Format tally data into array for Recharts
  const data = (question.options || []).map((opt) => ({
    name: opt.label,
    count: tally[opt.label] || 0,
  }))

  // Add binary cases for yes_no
  if (question.type === 'yes_no') {
    data.push(
      { name: 'Yes', count: tally['Yes'] || 0 },
      { name: 'No', count: tally['No'] || 0 }
    )
  }

  // Fallback for rating charts if options is empty
  if (question.type === 'rating') {
    const scale = question.ratingScale || 5
    for (let i = 1; i <= scale; i++) {
      data.push({ name: String(i), count: tally[String(i)] || 0 })
    }
  }

  const hasData = data.some((d) => d.count > 0)

  if (!hasData) {
    return (
      <div className="text-center py-6 text-xs text-gray-400 italic">
        No answers collected for this question.
      </div>
    )
  }

  return (
    <div className="h-44 w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 10, top: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            dataKey="name"
            type="category"
            width={80}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#4b5563', fontSize: 11 }}
          />
          <Tooltip cursor={{ fill: 'rgba(99,102,241,0.05)' }} />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function ResultsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('summary') // 'summary' | 'responses'
  const [responsePage, setResponsePage] = useState(1)

  // Fetch Survey configuration
  const { data: surveyData, isLoading: isSurveyLoading } = useQuery({
    queryKey: ['survey', id],
    queryFn: () => getSurvey(id),
  })

  // Fetch Aggregated Analytics
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ['analytics', id],
    queryFn: () => getAnalytics(id),
  })

  // Fetch individual responses
  const { data: responsesData, isLoading: isResponsesLoading } = useQuery({
    queryKey: ['responses', id, responsePage],
    queryFn: () => getResponses(id, { page: responsePage, limit: 10 }),
  })

  // Close Survey Mutator
  const { mutate: doClose, isPending: isClosing } = useMutation({
    mutationFn: () => closeSurvey(id),
    onSuccess: (res) => {
      queryClient.setQueryData(['survey', id], res)
      toast.success('Survey closed to new responses.')
    },
    onError: (err) => toast.error(err.message),
  })

  // Re-publish Survey Mutator
  const { mutate: doPublish, isPending: isPublishing } = useMutation({
    mutationFn: () => publishSurvey(id),
    onSuccess: (res) => {
      queryClient.setQueryData(['survey', id], res)
      toast.success('Survey re-opened.')
    },
    onError: (err) => toast.error(err.message),
  })

  // CSV Export Download Trigger
  const handleExport = async () => {
    try {
      const blob = await exportCSV(id)
      const url = window.URL.createObjectURL(new Blob([blob]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${survey?.title || 'survey'}_responses.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      toast.error('Could not export CSV. Try again later.')
    }
  }

  const isLoading = isSurveyLoading || isAnalyticsLoading
  if (isLoading) return <CreatorLayout><div className="flex justify-center py-20"><Spinner size="lg" /></div></CreatorLayout>

  const survey = surveyData?.survey
  const analytics = analyticsData?.analytics
  const responses = responsesData?.responses || []
  const pagination = responsesData?.pagination

  if (!survey) return null

  return (
    <CreatorLayout>
      <div className="flex flex-col gap-6">
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-[#273244] pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{survey.title}</h1>
              <Badge variant={survey.status}>{survey.status}</Badge>
            </div>
            {survey.objective && (
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xl">{survey.objective}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/surveys/${id}/edit`}>
              <Button variant="secondary" size="sm">Edit Survey</Button>
            </Link>
            {survey.status === 'published' ? (
              <Button
                variant="danger"
                size="sm"
                className="gap-1.5"
                onClick={() => doClose()}
                loading={isClosing}
              >
                <Lock size={14} /> Close Survey
              </Button>
            ) : survey.status === 'closed' ? (
              <Button
                variant="primary"
                size="sm"
                className="gap-1.5"
                onClick={() => doPublish()}
                loading={isPublishing}
              >
                <Unlock size={14} /> Re-open Survey
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={handleExport} className="gap-1.5 text-gray-600 dark:text-gray-400">
              <Download size={14} /> Export CSV
            </Button>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main content tabs */}
          <div className="md:col-span-2 flex flex-col gap-6">
            <div className="flex gap-2 border-b border-gray-200 dark:border-[#273244] pb-px">
              <button
                onClick={() => setActiveTab('summary')}
                className={`pb-2.5 px-1 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'summary'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100'
                }`}
              >
                Analytics Summary
              </button>
              <button
                onClick={() => setActiveTab('responses')}
                className={`pb-2.5 px-1 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'responses'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-gray-100'
                }`}
              >
                Individual Responses ({analytics?.total || 0})
              </button>
            </div>

            {/* TAB: Summary */}
            {activeTab === 'summary' && (
              <div className="flex flex-col gap-6">
                {analytics?.total === 0 ? (
                  <Card className="text-center py-16 text-gray-500 dark:text-gray-400">
                    <Info className="mx-auto text-gray-300 mb-3" size={32} />
                    <h3 className="font-semibold text-gray-700 dark:text-gray-300">No responses collected yet</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                      Share the survey link to start gathering respondent entries.
                    </p>
                  </Card>
                ) : (
                  survey.questions
                    .filter((q) => q.type !== 'short_text')
                    .map((q) => (
                      <Card key={q._id}>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                          {q.text}
                        </h4>
                        {q.description && (
                          <p className="text-xs text-gray-400 mt-0.5">{q.description}</p>
                        )}
                        <QuestionChart question={q} tally={analytics?.questionTally?.[q._id]} />
                      </Card>
                    ))
                )}
                {/* Short text questions list */}
                {analytics?.total > 0 &&
                  survey.questions
                    .filter((q) => q.type === 'short_text')
                    .map((q) => (
                      <Card key={q._id}>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm mb-4">{q.text}</h4>
                        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                          {responses
                            .map((r) => r.answers.find((a) => a.questionId === q._id)?.value)
                            .filter(Boolean)
                            .map((ans, idx) => (
                              <div key={idx} className="bg-gray-50 dark:bg-[#0B0F14] border border-gray-100 dark:border-[#273244] rounded-xl p-3 text-sm text-gray-700 dark:text-gray-300">
                                "{ans}"
                              </div>
                            ))}
                        </div>
                      </Card>
                    ))}
              </div>
            )}

            {/* TAB: Individual Responses List */}
            {activeTab === 'responses' && (
              <div className="flex flex-col gap-4">
                {isResponsesLoading ? (
                  <div className="flex justify-center py-10"><Spinner /></div>
                ) : responses.length === 0 ? (
                  <Card className="text-center py-16 text-gray-500 dark:text-gray-400">No responses.</Card>
                ) : (
                  <div className="flex flex-col gap-2">
                    {responses.map((resp, idx) => (
                      <Card key={resp._id} className="flex items-center justify-between p-4 hover:border-indigo-100 transition-colors">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            Response #{(pagination?.total || 0) - (responsePage - 1) * 10 - idx}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Submitted: {new Date(resp.submittedAt || resp.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {resp.durationSeconds && (
                            <span className="text-xs text-gray-400">{resp.durationSeconds}s duration</span>
                          )}
                          <Link to={`/surveys/${id}/responses/${resp._id}`}>
                            <Button variant="ghost" size="sm" className="gap-1">
                              <Eye size={14} /> View
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    ))}

                    {/* Pagination */}
                    {pagination && pagination.pages > 1 && (
                      <div className="flex justify-between items-center mt-4">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={responsePage === 1}
                          onClick={() => setResponsePage((p) => p - 1)}
                        >
                          Previous
                        </Button>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Page {responsePage} of {pagination.pages}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={responsePage === pagination.pages}
                          onClick={() => setResponsePage((p) => p + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right sidebar: stats and sharing */}
          <div className="flex flex-col gap-6">
            {/* Overview Stats */}
            <Card className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 border-r border-gray-100 dark:border-[#273244] pr-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Entries</span>
                <span className="text-2xl font-bold text-gray-800 dark:text-gray-200">{analytics?.total || 0}</span>
              </div>
              <div className="flex flex-col gap-1 pl-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Completion</span>
                <span className="text-2xl font-bold text-indigo-600">{analytics?.completionRate || 0}%</span>
              </div>
              <div className="col-span-2 border-t border-gray-100 dark:border-[#273244] pt-4 flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Avg Duration</span>
                <span className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                  {analytics?.avgDurationSeconds ? `${analytics.avgDurationSeconds} seconds` : '--'}
                </span>
              </div>
            </Card>

            {/* Sharing widgets */}
            {survey.status === 'published' && <CopyLinkCard survey={survey} />}
          </div>
        </div>
      </div>
    </CreatorLayout>
  )
}
