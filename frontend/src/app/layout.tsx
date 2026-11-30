import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { Inter } from 'next/font/google';
import { parseThemeId, THEME_COOKIE } from '@/lib/themes';
import './globals.css';

/**
 * Inter: the single typeface for the whole application. Self-hosted by
 * Next.js at build time, so no request goes to Google from the browser.
 */
const plexSans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: {
    default: 'Kenzo Infosystems',
    template: '%s | Kenzo Infosystems',
  },
  description: 'Kenzo Infosystems Business Management Software.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

/**
 * Every page depends on the signed-in user and on live settings.
 * Rendering them at build time baked in the state of the build machine, so
 * each route is rendered per request.
 */
export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The theme is read on the server so the first paint already uses it.
  const theme = parseThemeId((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" className={plexSans.variable} data-theme={theme}>
      <body className="min-h-screen bg-canvas font-sans text-base text-ink">
        {children}
      </body>
    </html>
  );
}
