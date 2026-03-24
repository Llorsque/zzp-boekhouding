import { NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/facturen', label: 'Facturen', icon: '🧾' },
  { to: '/offertes', label: 'Offertes', icon: '📋' },
  { to: '/klanten', label: 'Klanten', icon: '👥' },
  { to: '/uitgaven', label: 'Uitgaven', icon: '💸' },
  null, // divider
  { to: '/btw-aangifte', label: 'BTW Aangifte', icon: '🏛️' },
  { to: '/jaaroverzicht', label: 'Jaaroverzicht', icon: '📈' },
  null,
  { to: '/instellingen', label: 'Instellingen', icon: '⚙️' },
]

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-56'} bg-primary-900 flex flex-col transition-all duration-200 shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-primary-800">
          <span className="text-2xl">💼</span>
          {!collapsed && <span className="text-white font-bold text-lg leading-tight">ZZP<br/>Boekhouding</span>}
          <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-primary-300 hover:text-white text-lg">
            {collapsed ? '→' : '←'}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-0.5 px-2 overflow-y-auto">
          {nav.map((item, i) => {
            if (!item) return <div key={i} className="my-2 border-t border-primary-800 mx-2" />
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-primary-600 text-white font-medium'
                      : 'text-primary-200 hover:bg-primary-800 hover:text-white'
                  }`
                }
              >
                <span className="text-base shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
