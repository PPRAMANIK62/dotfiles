'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Header } from '@/components/common/header'
import { Sidebar } from '@/components/common/sidebar'
import { MobileNav } from '@/components/common/mobile-nav'

function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <motion.main
          className="flex-1 overflow-auto pb-20 md:pb-0"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {children}
        </motion.main>
      </div>

      {/* Mobile Navigation */}
      <MobileNav />
    </div>
  )
}

export default AppLayout
