import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#111827] flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-[#273244]">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💬</span>
          <span className="font-bold text-gray-900 dark:text-gray-100 text-lg">Researchly</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
          <Link to="/register">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="max-w-2xl">
          <div className="inline-block bg-indigo-50 text-indigo-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            Mobile-first research surveys
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-gray-100 leading-tight mb-6">
            Don't make people<br />
            <span className="text-indigo-600">fill forms.</span> Make them<br />
            answer questions.
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 mb-10 max-w-lg mx-auto">
            Create short conversational surveys. Share a link. Collect real opinions from real people — without them needing an account.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/register">
              <Button size="xl" className="w-full sm:w-auto">
                Create your first research →
              </Button>
            </Link>
          </div>
        </div>

        {/* Feature trio */}
        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full text-left">
          {[
            { icon: '📱', title: 'Mobile-first', desc: 'One question at a time. Large buttons. No tiny checkboxes.' },
            { icon: '🔀', title: 'Smart branching', desc: 'Respondents only see questions relevant to their answers.' },
            { icon: '📊', title: 'Instant analytics', desc: 'See response patterns and export your data as CSV.' },
          ].map((f) => (
            <div key={f.title} className="bg-gray-50 dark:bg-[#0B0F14] rounded-2xl p-5 border border-gray-100 dark:border-[#273244]">
              <span className="text-2xl block mb-3">{f.icon}</span>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{f.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-gray-400 border-t border-gray-100 dark:border-[#273244]">
        Built for fast research. Not for filling forms.
      </footer>
    </div>
  )
}
