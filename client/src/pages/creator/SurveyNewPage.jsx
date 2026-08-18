import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { createSurvey } from '../../api/surveys.api'
import CreatorLayout from '../../components/layout/CreatorLayout'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

export default function SurveyNewPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    objective: '',
    description: '',
    estimatedTime: 60,
  })
  const [errors, setErrors] = useState({})

  const { mutate, isPending } = useMutation({
    mutationFn: createSurvey,
    onSuccess: (data) => {
      toast.success('Survey created! Now add your questions.')
      navigate(`/surveys/${data.survey._id}/edit`)
    },
    onError: (err) => toast.error(err.message),
  })

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'A title is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (validate()) mutate(form)
  }

  const handle = (field) => (e) => {
    const val = field === 'estimatedTime' ? Number(e.target.value) : e.target.value
    setForm((p) => ({ ...p, [field]: val }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  return (
    <CreatorLayout>
      <div className="max-w-xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">New research</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Define what you want to learn first.</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Input
              label="Research title"
              placeholder="e.g. Online Application Experience"
              value={form.title}
              onChange={handle('title')}
              error={errors.title}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                What are you trying to learn?
                <span className="text-gray-400 font-normal ml-1">(optional)</span>
              </label>
              <textarea
                className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-4 py-3 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-gray-400 transition-colors resize-none"
                rows={3}
                placeholder="e.g. I want to understand why people still visit Internet Centres for online applications."
                value={form.objective}
                onChange={handle('objective')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Short description
                <span className="text-gray-400 font-normal ml-1">(shown to respondents)</span>
              </label>
              <textarea
                className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-4 py-3 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-gray-400 transition-colors resize-none"
                rows={2}
                placeholder="e.g. We'd like to understand your experience with online applications."
                value={form.description}
                onChange={handle('description')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Estimated time (seconds)</label>
              <select
                className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-4 py-3 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-[#111827]"
                value={form.estimatedTime}
                onChange={handle('estimatedTime')}
              >
                <option value={30}>~30 seconds</option>
                <option value={60}>~1 minute</option>
                <option value={120}>~2 minutes</option>
                <option value={180}>~3 minutes</option>
                <option value={300}>~5 minutes</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-gray-100 dark:border-[#273244]">
              <Button variant="secondary" type="button" onClick={() => navigate('/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Create and add questions →
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </CreatorLayout>
  )
}
