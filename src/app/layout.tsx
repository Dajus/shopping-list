// src/app/layout.tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import ThemeProvider from '@/components/ThemeProvider'
import AppFooter from '@/components/AppFooter'
import pkg from '../../package.json'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Nákupní seznam',
  description: 'Jednoduchý nákupní seznam pro sdílení',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="cs">
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <AppFooter version={`v${pkg.version}`} />
        </ThemeProvider>
      </body>
    </html>
  )
}
