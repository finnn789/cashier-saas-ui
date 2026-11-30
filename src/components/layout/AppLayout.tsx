import React from 'react'
import { Outlet } from 'react-router-dom'
import {
  SidebarProvider,
  SidebarInset,
} from '@/components/animate-ui/components/radix/sidebar'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { PageTransition } from './PageTransition'

export const AppLayout: React.FC = () => {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen bg-surface text-on-surface antialiased transition-colors flex w-full">
        <Sidebar />
        <SidebarInset className="bg-surface flex flex-col min-h-screen flex-1 w-full transition-all">
          <Header />
          <main className="relative flex-1 bg-surface overflow-x-hidden">
            <div className="p-6 md:p-8 max-w-[1400px] w-full mx-auto">
              <PageTransition>
                <Outlet />
              </PageTransition>
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}

export default AppLayout
