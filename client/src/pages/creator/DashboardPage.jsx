import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import { getSurveys, deleteSurvey } from '../../api/surveys.api'
import CreatorLayout from '../../components/layout/CreatorLayout'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import { BarChart2, ExternalLink, Trash2, Edit2, Plus } from 'lucide-react'

const statusLabel = { draft: 'Draft', published: 'Published', closed: 'Closed' }

function SurveyCard({ survey, onDelete }) {
  return (
    <Card className="flex flex-col sm:flex-row sm:items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition duration-200">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100 truncate">{survey.title}</h2>
          <Badge variant={survey.status}>{statusLabel[survey.status]}</Badge>
        </div>
        <p className="text-xs text-gray-400">
          Created {formatDistanceToNow(new Date(survey.createdAt), { addSuffix: true })}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {survey.status === 'published' && (
          <a
            href={`/s/${survey.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-xs text-indigo-600 hover:underline"
          >
            <ExternalLink size={13} /> View survey
          </a>
        )}
        <Link to={`/surveys/${survey._id}/results`}>
          <Button variant="ghost" size="sm" className="gap-1">
            <BarChart2 size={14} /> Results
          </Button>
        </Link>
        <Link to={`/surveys/${survey._id}/edit`}>
          <Button variant="secondary" size="sm" className="gap-1">
            <Edit2 size={14} /> Edit
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="text-red-500 hover:bg-red-50 gap-1"
          onClick={() => onDelete(survey._id, survey.title)}
        >
          <Trash2 size={14} />
        </Button>
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['surveys'],
    queryFn: getSurveys,
  })

  const { mutate: doDelete } = useMutation({
    mutationFn: deleteSurvey,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] })
      toast.success('Survey deleted.')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleDelete = (id, title) => {
    if (window.confirm(`Delete "${title}"? This cannot be undone.`)) {
      doDelete(id)
    }
  }

  return (
    <CreatorLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Research</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">All your surveys in one place.</p>
        </div>
        <Link to="/surveys/new">
          <Button className="gap-1.5">
            <Plus size={16} /> New research
          </Button>
        </Link>
      </div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      )}

      {isError && (
        <Card className="text-center py-10 text-gray-500 dark:text-gray-400">
          Something went wrong. Please refresh the page.
        </Card>
      )}

      {!isLoading && data?.surveys?.length === 0 && (
        <Card className="text-center py-16">
          <p className="text-4xl mb-4">🔍</p>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">No research yet</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-xs mx-auto">
            Create your first survey and start collecting real opinions from real people.
          </p>
          <Link to="/surveys/new">
            <Button>Create first research</Button>
          </Link>
        </Card>
      )}

      {!isLoading && data?.surveys?.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.surveys.map((s) => (
            <SurveyCard key={s._id} survey={s} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </CreatorLayout>
  )
}
