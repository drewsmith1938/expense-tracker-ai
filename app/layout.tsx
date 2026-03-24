import type { Metadata } from 'next';
import './globals.css';
import { Navigation } from '@/components/Navigation';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'ExpenseAI — Track Your Spending',
  description: 'A smart, beautiful expense tracking application',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-slate-50 antialiased">
        <ToastProvider>
          <Navigation />
          <main className="flex-1">{children}</main>
          <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-100 bg-white mt-auto">
            ExpenseAI &mdash; Built with Next.js 14
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
