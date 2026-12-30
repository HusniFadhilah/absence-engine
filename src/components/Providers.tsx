'use client';
import type { ReactNode } from 'react';
import { LangProvider } from '@/lib/i18n';
import Nav from './Nav';

export default function Providers({ children }: { children: ReactNode }) {
  return <LangProvider><Nav /><main id="main">{children}</main></LangProvider>;
}
