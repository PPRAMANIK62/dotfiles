'use client'

import {
  ChevronLeft,
  FileText,
  HelpCircle,
  Home,
  Plus,
  Settings,
  Target,
} from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'

interface SidebarProps {
  isCollapsed: boolean
  onToggle: () => void
  activePath?: string
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/dashboard' },
  { id: 'resumes', label: 'My Resumes', icon: FileText, path: '/resumes' },
  { id: 'ats-score', label: 'ATS Score', icon: Target, path: '/ats-score' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
  { id: 'help', label: 'Help & Support', icon: HelpCircle, path: '/help' },
]

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggle,
  activePath = 'dashboard',
}) => {
  const router = useRouter()

  return (
    <aside
      className={`
        bg-white border-r border-neutral-100 flex flex-col
        transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-16' : 'w-64'}
      `}
    >
      {/* Header */}
      <div className="p-4 border-b border-neutral-100">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">R</span>
              </div>
              <span className="font-semibold text-neutral-900">ResumeAI</span>
            </div>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="rounded-full"
          >
            <ChevronLeft
              size={16}
              className={`transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>
      </div>

      {/* Create Resume Button */}
      <div className="p-4">
        <Button
          variant="primary"
          size={isCollapsed ? 'sm' : 'md'}
          className={`w-full ${isCollapsed ? 'px-2' : ''}`}
          onClick={() => router.push('/builder')}
        >
          <Plus size={16} />
          {!isCollapsed && <span>New Resume</span>}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-2">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activePath === item.path

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => router.push(item.path)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2 rounded-lg
                    transition-all duration-150 text-left
                    ${isActive
                ? 'bg-blue-50 text-blue-600 font-medium'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              }
                    ${isCollapsed ? 'justify-center' : ''}
                  `}
                >
                  <Icon size={18} className="flex-shrink-0" />
                  {!isCollapsed && <span>{item.label}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>
  )
}
