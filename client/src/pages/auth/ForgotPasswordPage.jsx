import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import AuthLayout from '../../components/layout/AuthLayout'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { forgotPassword } from '../../api/auth.api'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isSent, setIsSent] = useState(false)

  const { mutate: doForgotPassword, isPending } = useMutation({
    mutationFn: forgotPassword,
    onSuccess: (data) => {
      // The API returns a generic success message even if the email doesn't exist
      toast.success(data.message || 'If an account exists, a reset link will be sent.')
      setIsSent(true)
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email) return toast.error('Email is required')
    doForgotPassword({ email })
  }

  return (
    <AuthLayout title="Reset your password">
      <Card className="p-6 sm:p-8 dark:bg-[#111827] dark:border-[#273244]">
        {isSent ? (
          <div className="text-center flex flex-col gap-4">
            <span className="text-4xl">📧</span>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Check your email</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              If an account exists with <strong>{email}</strong>, you will receive a password reset link shortly.
            </p>
            <Link to="/login">
              <Button variant="secondary" className="w-full mt-4">
                Back to login
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-2">
              Enter your email address and we'll send you a link to reset your password.
            </p>
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <Button type="submit" className="w-full" loading={isPending}>
              Send reset link
            </Button>
            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
              Remember your password?{' '}
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
                Log in
              </Link>
            </p>
          </form>
        )}
      </Card>
    </AuthLayout>
  )
}
