'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useI18n, type Key } from '@/lib/i18n';

const LINKS: [string, Key][] = [['/', 'home'], ['/scenarios/', 'explore'], ['/lab/', 'lab'], ['/worlds/', 'worlds'], ['/reconstruct/', 'reconstruct'], ['/builder/', 'builder'], ['/saved/', 'saved'], ['/methodology/', 'method'], ['/about/', 'about']];

export default function Nav() {
  const { t, lang, setLang } = useI18n();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <a className="skip" href="#main">{lang === 'id' ? 'Lompat ke konten' : 'Skip to content'}</a>
      <Link href="/" className="brand" onClick={() => setOpen(false)}>The Absence Engine</Link>
      <nav aria-label="Main" className={open ? 'open' : ''} id="menu">
        {LINKS.map(([href, key]) => {
          const active = href === '/' ? path === '/' : path.startsWith(href.slice(0, -1));
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} onClick={() => setOpen(false)}>{t(key)}</Link>;
        })}
      </nav>
      <div className="navright">
        <div className="lang" role="group" aria-label="Language / Bahasa">
          {(['en', 'id'] as const).map((x) => <button key={x} aria-pressed={lang === x} onClick={() => setLang(x)}>{x.toUpperCase()}</button>)}
        </div>
        <button className="menubtn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>☰<span className="sr">Menu</span></button>
      </div>
    </header>
  );
}
