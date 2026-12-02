import { ReactNode } from 'react'
import BottomNav from './BottomNav'

interface Props {
  children: ReactNode
  title?: string
  headerRight?: ReactNode
  noPadding?: boolean
}

export default function AppShell({ children, title, headerRight, noPadding }: Props) {
  return (
    <div className="min-h-screen bg-cream-50 flex flex-col max-w-lg mx-auto">
      {title && (
        <header className="sticky top-0 z-30 bg-cream-50 border-b border-cream-200 px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-sage-900">{title}</h1>
          {headerRight}
        </header>
      )}
      <main className={`flex-1 pb-24 ${noPadding ? '' : 'px-4 py-4'}`}>
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
