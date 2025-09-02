'use client'

import { Home, FileText, Target, Settings, Plus } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'

const navItems = [
  { id: 'dashboard', label: 'Home', icon: Home, path: '/dashboard' },
  { id: 'resumes', label: 'Resumes', icon: FileText, path: '/resumes' },
  { id: 'ats-score', label: 'ATS Score', icon: Target, path: '/ats-score' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
]

export function MobileNav() {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/80 backdrop-blur-xl border-t border-border"
    >
      <div className="flex items-center justify-around px-4 py-2">
        {navItems.map((item, index) => {
          const Icon = item.icon
          const isActive = pathname === item.path

          return (
            <motion.button
              key={item.id}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'text-primary bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              <Icon size={20} />
              <span className="text-xs font-medium">{item.label}</span>
              {isActive && (
                <motion.div
                  className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"
                  layoutId="activeIndicator"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </motion.button>
          )
        })}

        {/* Floating Action Button for Mobile */}
        <motion.div
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="relative"
        >
          <Button
            size="icon"
            className="w-12 h-12 rounded-full bg-gradient-to-r from-primary to-accent shadow-lg hover:shadow-xl"
            onClick={() => router.push('/builder')}
          >
            <Plus className="w-6 h-6" />
          </Button>
        </motion.div>
      </div>
    </motion.div>
  )
}
