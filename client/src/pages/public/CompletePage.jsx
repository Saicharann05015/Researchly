import { useEffect } from 'react'
import { Check } from 'lucide-react'
import Button from '../../components/ui/Button'

export default function CompletePage() {
  // Force light mode for respondents
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    return () => {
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F14] flex items-center justify-center p-4">
      <div className="max-w-sm w-full flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-8 shadow-sm">
          <Check className="w-8 h-8 text-green-600" strokeWidth={3} />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 tracking-tight">
          Thank you!
        </h1>
        
        <p className="text-base text-gray-600 dark:text-gray-400 mb-2 px-4">
          Thanks for being a part of my research. We truly appreciate your time and input!
        </p>
        
        <p className="text-sm text-gray-400 mb-10">
          Your response has been securely recorded.
        </p>
        
        <Button 
          variant="secondary" 
          className="px-10 shadow-sm"
          onClick={() => {
            window.close()
            // Fallback for browsers that block window.close()
            setTimeout(() => {
              window.location.href = '/'
            }, 100)
          }}
        >
          Exit Survey
        </Button>
      </div>
    </div>
  )
}
