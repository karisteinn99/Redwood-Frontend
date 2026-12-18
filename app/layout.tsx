import ToastProvider from './components/ui/toast';
import './globals.css';

import type { Metadata } from 'next';
import { Atkinson_Hyperlegible, Cinzel, Monoton, Neonderthaw, Tilt_Neon } from 'next/font/google';

// The house's families (the neon look, Dec 2026): `read` for anything people
// read or type, `display` (Tilt Neon) for headings, `logo` (Monoton's striped
// tubes) for the sign, `script` (Neonderthaw) for the hand-bent neon words.
// Exposed as CSS variables so Tailwind and globals.css share them.
const read = Atkinson_Hyperlegible({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--font-read' });
const display = Tilt_Neon({ subsets: ['latin', 'latin-ext'], variable: '--font-display' });
const logo = Monoton({ subsets: ['latin'], weight: '400', variable: '--font-logo' });
const script = Neonderthaw({ subsets: ['latin'], weight: '400', variable: '--font-script' });
// Carved Roman capitals for the temple's inscriptions and numerals.
const roman = Cinzel({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-roman' });

export const metadata: Metadata = {
  title: 'Go Home Games · the Cup',
  description: 'Minigames on your TV, phones as controllers. Win the Cup.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${read.variable} ${display.variable} ${logo.variable} ${script.variable} ${roman.variable}`}>
      <body className="relative min-h-screen bg-gray-50">
        {/* Toast Provider - Layer 50 */}
        <ToastProvider />

        {/* Page Content - Layer 10 */}
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
