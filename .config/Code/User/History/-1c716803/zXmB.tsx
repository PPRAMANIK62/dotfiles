import { Sidebar } from 'lucide-react'
import React from 'react'
import { Header } from './header'

function AppLayout() {
  return (
    <div>
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}

export default AppLayout
