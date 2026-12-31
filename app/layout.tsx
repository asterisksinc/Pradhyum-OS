import '../ui/app.css'; import type { Metadata, Viewport } from 'next'; import type { ReactNode } from 'react';
export const metadata: Metadata = { title: 'Pradhyumn OS', robots: { index: false, follow: false } }; export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f4f4f3' };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en"><body data-mode="light" suppressHydrationWarning>{children}</body></html>; }
