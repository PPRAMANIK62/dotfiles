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
}) => {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <motion.aside
      className={`
        bg-sidebar/80 backdrop-blur-xl border-r border-sidebar-border flex flex-col
        transition-all duration-300 ease-in-out relative
        ${isCollapsed ? 'w-16' : 'w-64'}
        hidden md:flex
      `}
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* Glassmorphic overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-sidebar-accent/20 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="p-4 border-b border-sidebar-border relative z-10">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-primary-foreground font-bold text-sm">R</span>
              </div>
              <span className="font-semibold text-sidebar-foreground">ResumeAI</span>
            </motion.div>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="rounded-full hover:bg-sidebar-accent/50 text-sidebar-foreground"
          >
            <ChevronLeft
              size={16}
              className={`transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>
      </div>

      {/* Create Resume Button */}
      <div className="p-4 relative z-10">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button
            variant="default"
            size={isCollapsed ? 'sm' : 'lg'}
            className={`w-full ${isCollapsed ? 'px-2' : ''} bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-lg hover:shadow-xl transition-all duration-300`}
            onClick={() => router.push('/builder')}
          >
            <Plus size={16} />
            {!isCollapsed && <span>New Resume</span>}
          </Button>
        </motion.div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-2 relative z-10">
        <ul className="space-y-1">
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isActive = pathname === item.path

            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 + 0.2 }}
              >
                <motion.button
                  type="button"
                  onClick={() => router.push(item.path)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2 rounded-lg
                    transition-all duration-300 text-left relative overflow-hidden
                    ${isActive
                ? 'bg-sidebar-accent text-primary font-medium shadow-lg border border-primary/20'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              }
                    ${isCollapsed ? 'justify-center' : ''}
                  `}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isActive && (
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10"
                      layoutId="activeTab"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <Icon size={18} className="flex-shrink-0 relative z-10" />
                  {!isCollapsed && <span className="relative z-10">{item.label}</span>}
                </motion.button>
              </motion.li>
            )
          })}
        </ul>
      </nav>
    </motion.aside>
  )
}
