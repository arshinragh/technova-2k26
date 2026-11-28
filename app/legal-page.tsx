import type { ReactNode } from 'react';
import { SUPPORT_EMAIL } from '../lib/site-navigation';

type LegalPageProps = { title: string; eyebrow: string; intro: string; children: ReactNode };
export function LegalPage({ title, eyebrow, intro, children }: LegalPageProps) {
    return <div className="legal-site">
        <header className="legal-header"><a href="/" className="legal-brand" aria-label="TECHNOVA home">UKF <span>TECHNOVA 2K26</span></a><a className="legal-home" href="/">Back to home</a></header>
        <main className="legal-main"><p className="legal-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="legal-intro">{intro}</p><div className="legal-content">{children}</div><aside className="legal-contact"><strong>Need help?</strong><p>Contact the TECHNOVA 2K26 organising team at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p></aside></main>
        <footer className="legal-footer"><span>TECHNOVA 2K26</span><nav aria-label="Policy and contact links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/cookies">Cookies</a><a href="/contact">Contact</a></nav></footer>
    </div>;
}
export function LegalSection({ title, children }: { title: string; children: ReactNode }) { return <section><h2>{title}</h2>{children}</section>; }
