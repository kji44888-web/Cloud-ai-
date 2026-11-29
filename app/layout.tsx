import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cloud AI',
  description: 'AI-powered digital automation platform'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
