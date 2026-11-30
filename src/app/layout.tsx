import './globals.css'
import type { Metadata } from 'next'
import BackButtonListener from '@/components/app/BackButtonListener'
import DatabaseProvider from '@/components/app/DatabaseProvider'
import LibraryUpdater from '@/components/app/LibraryUpdater'
import SettingsProvider from '@/components/app/SettingsProvider'
import SetupGate from '@/components/app/SetupGate'

export const metadata: Metadata = {
  title: 'Gymbuddy',
  description: 'Offline gym tracker for logging workouts',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <BackButtonListener />
        <DatabaseProvider>
          <LibraryUpdater />
          <SettingsProvider>
            <SetupGate>{children}</SetupGate>
          </SettingsProvider>
        </DatabaseProvider>
      </body>
    </html>
  )
}
