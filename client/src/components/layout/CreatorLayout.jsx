import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { logout } from '../../api/auth.api'
import { useAuthStore } from '../../store/authStore'
import { useThemeStore } from '../../store/themeStore'
import { LayoutDashboard, LogOut, Plus, Settings, Moon, Sun, MoreVertical } from 'lucide-react'

export default function CreatorLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout: clearUser } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  const queryClient = useQueryClient()
  
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const { mutate: doLogout } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearUser()
      queryClient.clear()
      navigate('/login')
      toast.success('Logged out.')
    },
  })

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex flex-col transition-colors duration-200">
      {/* Top bar */}
      <header className="bg-white dark:bg-[#111827] border-b border-gray-100 dark:border-[#273244] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-6">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-1 sm:gap-2 shrink-0">
              <span className="text-xl">💬</span>
              <span className="font-bold text-gray-900 dark:text-gray-100 hidden sm:inline">Researchly</span>
            </Link>
            
            {/* Nav - Desktop */}
            <nav className="hidden sm:flex items-center gap-1">
              <Link
                to="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === '/dashboard'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                    : 'text-gray-600 dark:text-gray-400 dark:text-gray-300 hover:text-gray-900 dark:text-gray-100 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
            </nav>
            {/* Nav - Mobile Dashboard Link */}
            <nav className="flex sm:hidden items-center gap-1">
              <Link
                to="/dashboard"
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === '/dashboard'
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : 'text-gray-600 dark:text-gray-400 dark:text-gray-300'
                }`}
              >
                <LayoutDashboard size={18} />
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/surveys/new">
              <button className="flex items-center gap-1.5 bg-indigo-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors">
                <Plus size={15} />
                <span className="hidden sm:inline">New research</span>
              </button>
            </Link>
            
            <div className="flex items-center gap-1 pl-2 border-l border-gray-200 dark:border-[#273244] dark:border-gray-700 ml-1">
              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Toggle dark mode"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              {/* Desktop User Menu */}
              <div className="hidden sm:flex items-center gap-1 ml-1">
                <Link to="/settings" className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Settings">
                  <Settings size={16} />
                </Link>
                <button
                  onClick={() => doLogout()}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  title="Log out"
                >
                  <LogOut size={16} />
                </button>
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-1 truncate max-w-[120px]">
                  {user?.name}
                </span>
              </div>

              {/* Mobile User Menu Toggle */}
              <div className="sm:hidden relative">
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <MoreVertical size={18} />
                </button>
                
                {isMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)}></div>
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#111827] rounded-xl shadow-lg border border-gray-100 dark:border-[#273244] overflow-hidden z-20">
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-[#273244]">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 dark:text-white truncate">{user?.name}</p>
                      </div>
                      <Link
                        to="/settings"
                        onClick={() => setIsMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:bg-[#0B0F14] dark:hover:bg-gray-800"
                      >
                        <Settings size={15} /> Settings
                      </Link>
                      <button
                        onClick={() => {
                          setIsMenuOpen(false)
                          doLogout()
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-gray-50 dark:bg-[#0B0F14] dark:hover:bg-gray-800 text-left"
                      >
                        <LogOut size={15} /> Log out
                      </button>
                    </div>
                  </>
                )}
              </div>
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
