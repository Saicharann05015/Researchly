import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import AuthLayout from '../../components/layout/AuthLayout'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { resetPassword } from '../../api/auth.api'

export default function ResetPasswordPage() {
  const { token } = useParams()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  })

  const { mutate: doResetPassword, isPending } = useMutation({
    mutationFn: (passwords) => resetPassword(token, passwords),
    onSuccess: () => {
      toast.success('Password reset successfully. Please log in.')
      navigate('/login')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (form.newPassword.length < 8) return toast.error('Password must be at least 8 characters')
    if (form.newPassword !== form.confirmPassword) return toast.error('Passwords do not match')
    doResetPassword({ newPassword: form.newPassword })
  }

  return (
    <AuthLayout title="Create new password">
      <Card className="p-6 sm:p-8 dark:bg-[#111827] dark:border-[#273244]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input
            label="New password"
            type="password"
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            required
            hint="Must be at least 8 characters long."
          />
          <Input
            label="Confirm new password"
            type="password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />
          <Button type="submit" className="w-full" loading={isPending}>
            Reset password
          </Button>
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Remember your old password?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
              Log in
            </Link>
          </p>
        </form>
      </Card>
    </AuthLayout>
  )
}
