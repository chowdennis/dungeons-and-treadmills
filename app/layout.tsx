import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './styles.css'

export const metadata: Metadata = {
  title: 'Dungeons & Treadmills',
  description: 'Your family guild, heroes, and treadmill sessions.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer'
}

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
