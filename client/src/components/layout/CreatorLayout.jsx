import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { logout } from '../../api/auth.api'
import { useAuthStore } from '../../store/authStore'
import { LayoutDashboard, LogOut, Plus } from 'lucide-react'

export default function CreatorLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout: clearUser } = useAuthStore()
  const queryClient = useQueryClient()

  const { mutate: doLogout } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearUser()
      queryClient.clear()
      navigate('/login')
      toast.success('Logged out.')
    },
  })

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-6">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-1 sm:gap-2 shrink-0">
              <span className="text-xl">💬</span>
              <span className="font-bold text-gray-900 hidden sm:inline">Researchly</span>
            </Link>
            {/* Nav */}
            <nav className="flex items-center gap-1">
              {navItems.map(({ label, to, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === to
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/surveys/new">
              <button className="flex items-center gap-1.5 bg-indigo-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors">
                <Plus size={15} />
                <span className="hidden sm:inline">New research</span>
              </button>
            </Link>
            <div className="flex items-center gap-2 pl-2 border-l border-gray-200 ml-1">
              <span className="text-xs text-gray-500 hidden sm:inline truncate max-w-[120px]">
                {user?.name}
              </span>
              <button
                onClick={() => doLogout()}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                title="Log out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        {children}
      </main>
    </div>
  )
}
