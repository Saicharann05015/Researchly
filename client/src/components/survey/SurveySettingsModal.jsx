import { useState, useEffect } from 'react'
import Button from '../../components/ui/Button'
import { X } from 'lucide-react'

export default function SurveySettingsModal({ isOpen, onClose, initialSettings, onSave }) {
  const [settings, setSettings] = useState({
    responseCollection: 'anonymous',
    identifyRequirements: { name: 'required', email: 'required', mobile: 'optional' },
    responseLimit: 'unlimited',
    ...initialSettings,
  })

  // Keep state synced if initialSettings change while modal is open (unlikely but good practice)
  useEffect(() => {
    if (isOpen) {
      setSettings(prev => ({ ...prev, ...initialSettings }))
    }
  }, [isOpen, initialSettings])

  if (!isOpen) return null

  const handleCollectionChange = (e) => {
    const value = e.target.value
    setSettings((prev) => {
      const next = { ...prev, responseCollection: value }
      // If switching to anonymous, disable per_email limit
      if (value === 'anonymous' && prev.responseLimit === 'per_email') {
        next.responseLimit = 'unlimited'
      }
      return next
    })
  }

  const handleReqChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      identifyRequirements: { ...prev.identifyRequirements, [field]: value },
    }))
  }

  const handleSave = () => {
    onSave(settings)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-gray-900/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#111827] w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:rounded-2xl sm:max-w-lg shadow-xl overflow-hidden flex flex-col transition-transform">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 dark:border-[#273244] flex items-center justify-between sticky top-0 bg-white dark:bg-[#111827] z-10">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Survey Settings</h2>
          <button onClick={onClose} className="p-2 -mr-2 text-gray-400 hover:text-gray-600 dark:text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6 overflow-y-auto flex-1 flex flex-col gap-8">
          
          {/* Response Collection Section */}
          <section className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">Response Privacy</h3>
            
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-[#273244] hover:bg-gray-50 dark:bg-[#0B0F14] transition-colors">
                <input 
                  type="radio" 
                  name="responseCollection" 
                  value="anonymous" 
                  checked={settings.responseCollection === 'anonymous'} 
                  onChange={handleCollectionChange}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-[#273244] focus:ring-indigo-600"
                />
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900 dark:text-gray-100">Anonymous responses</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Respondents don't need to provide personal details.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-[#273244] hover:bg-gray-50 dark:bg-[#0B0F14] transition-colors">
                <input 
                  type="radio" 
                  name="responseCollection" 
                  value="identify" 
                  checked={settings.responseCollection === 'identify'} 
                  onChange={handleCollectionChange}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-[#273244] focus:ring-indigo-600"
                />
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900 dark:text-gray-100">Collect respondent details</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Ask for name, email, or mobile before starting.</span>
                </div>
              </label>
            </div>

            {/* Sub-options for Identification */}
            {settings.responseCollection === 'identify' && (
              <div className="ml-7 flex flex-col gap-3 p-4 bg-gray-50 dark:bg-[#0B0F14] rounded-xl border border-gray-100 dark:border-[#273244]">
                {['name', 'email', 'mobile'].map((field) => (
                  <div key={field} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700 dark:text-gray-300 capitalize w-16">{field}</span>
                    <select 
                      value={settings.identifyRequirements[field]}
                      onChange={(e) => handleReqChange(field, e.target.value)}
                      className="text-sm rounded-lg border-gray-300 dark:border-[#273244] py-1.5 px-2 bg-white dark:bg-[#111827] focus:ring-indigo-500 outline-none"
                    >
                      <option value="required">Required</option>
                      <option value="optional">Optional</option>
                      <option value="off">Off</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Response Limit Section */}
          <section className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">Response Limit</h3>
            
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-[#273244] hover:bg-gray-50 dark:bg-[#0B0F14] transition-colors">
                <input 
                  type="radio" 
                  name="responseLimit" 
                  value="unlimited" 
                  checked={settings.responseLimit === 'unlimited'} 
                  onChange={(e) => setSettings(prev => ({ ...prev, responseLimit: e.target.value }))}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-[#273244] focus:ring-indigo-600"
                />
                <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">Unlimited responses</span>
              </label>

              <label className={`flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-[#273244] transition-colors ${settings.responseCollection === 'anonymous' ? 'opacity-50 bg-gray-50 dark:bg-[#0B0F14]' : 'hover:bg-gray-50 dark:bg-[#0B0F14]'}`}>
                <input 
                  type="radio" 
                  name="responseLimit" 
                  value="per_email" 
                  disabled={settings.responseCollection === 'anonymous'}
                  checked={settings.responseLimit === 'per_email'} 
                  onChange={(e) => setSettings(prev => ({ ...prev, responseLimit: e.target.value }))}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-[#273244] focus:ring-indigo-600 disabled:opacity-50"
                />
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">One response per email</span>
                  {settings.responseCollection === 'anonymous' && (
                    <span className="text-xs text-amber-600">Requires collecting respondent details.</span>
                  )}
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-[#273244] hover:bg-gray-50 dark:bg-[#0B0F14] transition-colors">
                <input 
                  type="radio" 
                  name="responseLimit" 
                  value="per_browser" 
                  checked={settings.responseLimit === 'per_browser'} 
                  onChange={(e) => setSettings(prev => ({ ...prev, responseLimit: e.target.value }))}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-[#273244] focus:ring-indigo-600"
                />
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">One response per browser/device</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">(Best-effort prevention)</span>
                </div>
              </label>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-[#273244] bg-gray-50 dark:bg-[#0B0F14] flex justify-end gap-3 rounded-b-2xl">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Settings</Button>
        </div>
        
      </div>
    </div>
  )
}
