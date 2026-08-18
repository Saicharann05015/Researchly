import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import CreatorLayout from '../../components/layout/CreatorLayout'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { updateProfile, updatePassword, logoutAll } from '../../api/auth.api'
import { useAuthStore } from '../../store/authStore'

export default function SettingsPage() {
  const navigate = useNavigate()
  const { user, setUser, logout } = useAuthStore()

  // Profile Form
  const [profileForm, setProfileForm] = useState({ name: user?.name || '' })
  const { mutate: doUpdateProfile, isPending: isUpdatingProfile } = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      setUser(data.user)
      toast.success('Profile updated successfully.')
    },
    onError: (err) => toast.error(err.message),
  })

  // Password Form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const { mutate: doUpdatePassword, isPending: isUpdatingPassword } = useMutation({
    mutationFn: updatePassword,
    onSuccess: () => {
      toast.success('Password changed successfully. Please log in again.')
      logout()
      navigate('/login')
    },
    onError: (err) => toast.error(err.message),
  })

  // Global Logout Form
  const { mutate: doLogoutAll, isPending: isLoggingOutAll } = useMutation({
    mutationFn: logoutAll,
    onSuccess: () => {
      toast.success('Successfully logged out of all devices.')
      logout()
      navigate('/login')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleProfileSubmit = (e) => {
    e.preventDefault()
    if (!profileForm.name.trim()) return toast.error('Name cannot be empty')
    doUpdateProfile(profileForm)
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    if (!passwordForm.currentPassword) return toast.error('Current password is required')
    if (passwordForm.newPassword.length < 8) return toast.error('New password must be at least 8 characters')
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New passwords do not match')
    }
    doUpdatePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    })
  }

  return (
    <CreatorLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your profile and security preferences.</p>
        </div>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Profile</h2>
          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
            <Input
              label="Name"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ name: e.target.value })}
              hint="This is your creator profile name. (The product name remains Researchly)"
              required
            />
            <div className="flex justify-end">
              <Button type="submit" loading={isUpdatingProfile}>Save changes</Button>
            </div>
          </form>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Change Password</h2>
          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <Input
              label="Current password"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
            <Input
              label="New password"
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
              hint="Must be at least 8 characters long."
            />
            <Input
              label="Confirm new password"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
            />
            <div className="flex justify-end">
              <Button type="submit" loading={isUpdatingPassword}>Change password</Button>
            </div>
          </form>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Global Session Management</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            If you've lost a device or noticed suspicious activity, you can securely log out of your account on all devices simultaneously.
          </p>
          <Button variant="danger" loading={isLoggingOutAll} onClick={() => doLogoutAll()}>
            Log out of all devices
          </Button>
        </Card>
      </div>
    </CreatorLayout>
  )
}
