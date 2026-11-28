import {
    ArrowRight, Award, BookOpen, Boxes, CalendarDays, ChartNoAxesCombined,
    Check, ChevronRight, GraduationCap, Landmark, Menu, Monitor, Settings, Trophy, Users
} from 'lucide-react';

import CategoryDetails from './category-details';
import { prizeAmounts, prizePlacements, rupees } from '../lib/event-prizes';
import { categories, rounds } from '../lib/event-program';
import { informationPages, type InformationPage } from '../lib/site-navigation';

const categoryIcons = [GraduationCap, BookOpen, Users, Settings];
const roundIcons = [Monitor, ChartNoAxesCombined, Boxes];

const benefits = [
    'Build real-world problem-solving skills',
    'Present your ideas to experts and mentors',
    'Gain exposure and meet other student innovators',
    'Earn certificates, prizes and recognition'
];

const highlights = [
    { name: 'Cash Prizes', description: 'See the prize breakdown for each category.', icon: Trophy },
    { name: 'Participation Certificates', description: 'For every participant.', icon: Award },
    { name: 'Champion Institution Award', description: 'Powered by TCS and awarded to schools with at least 50% student participation based on total school strength, across all categories.', icon: Landmark }
];

type HomeProps = {
    section?: InformationPage;
    category?: (typeof categories)[number];
    count?: number;
    eventDate?: string | null;
    announcement?: string;
    isAdmin?: boolean;
    now: number;
    supportEmail: string;
    temporaryUntil?: string | null;
};

const nav = Object.entries(informationPages);

function RegisterLink({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
    return (
        <a className={`nova-cta ${light ? 'nova-cta-light' : ''}`} href="/#register" aria-label="Register now for TECHNOVA">
            Register Now {!compact && <ChevronRight size={21} strokeWidth={3} aria-hidden="true" />}
        </a>
    );
}

function HeroRibbon() {
    return (
        <svg className="nova-ribbon" viewBox="0 0 720 600" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id="nova-ribbon-outer" x2="1" y2="1">
                    <stop stopColor="#93000d" />
                    <stop offset=".44" stopColor="#e52326" />
                    <stop offset="1" stopColor="#f14637" />
                </linearGradient>
                <linearGradient id="nova-ribbon-inner" x1=".1" x2=".9" y2="1">
                    <stop stopColor="#a20010" />
                    <stop offset=".58" stopColor="#8a0010" />
                    <stop offset="1" stopColor="#680009" />
                </linearGradient>
            </defs>
            <path fill="url(#nova-ribbon-outer)" d="M0 0H710C663 102 548 41 491 141C454 205 387 232 380 296C370 380 505 467 421 600H0Z" />
            <path fill="#bd081a" d="M0 0H681C642 96 528 43 467 137C418 211 367 231 367 298C367 383 475 454 403 600H0Z" />
            <path fill="url(#nova-ribbon-inner)" d="M0 0H655C621 91 506 45 447 139C401 212 354 244 354 304C354 383 446 459 381 600H0Z" />
        </svg>
    );
}

export default function TechnovaHome({ section, category, count, eventDate, announcement, isAdmin, now, supportEmail, temporaryUntil }: HomeProps) {
    const timestamp = eventDate ? Date.parse(eventDate) : NaN;
    const hasDate = Number.isFinite(timestamp);
    const registrationOpens = Date.parse("2026-11-24T00:00:00+05:30");
    const registrationCloses = Date.parse("2027-01-01T00:00:00+05:30");
    const temporaryTimestamp = Date.parse(temporaryUntil || "");
    const temporaryOpen = Number.isFinite(temporaryTimestamp) && now < temporaryTimestamp;
    const registrationTarget = temporaryOpen ? temporaryTimestamp : now < registrationOpens ? registrationOpens : registrationCloses;
    const seconds = Math.max(0, Math.floor((registrationTarget - now) / 1000));
    const timeValues = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];

    return (
        <div className={section ? "nova-home nova-detail" : "nova-home"} id="home">
            {!section && <><link rel="preload" as="image" href="/assets/technova-hero-mobile.webp" type="image/webp" media="(max-width: 650px)" fetchPriority="high" /><link rel="preload" as="image" href="/assets/technova-hero-desktop.webp" type="image/webp" media="(min-width: 651px)" fetchPriority="high" /></>}
            <header className="nova-hero">
                {!section && <div className="nova-hero-art" role="img" aria-label="Student teammates working on a laptop beside a rover, with a drone and Kerala backwaters behind them" />}
                {!section && <HeroRibbon />}
                <div className="nova-nav">
                    <a className="nova-brand" href="/" aria-label="UKF, TECHNOVA home">UKF</a>
                    <nav aria-label="Event navigation">
                        {nav.map(([id, label]) => <a href={'/' + id} key={id} aria-current={section === id ? 'page' : undefined}>{label}</a>)}
                        <a href="/#participant">Participant Login</a>
                        {isAdmin && <a href="/#admin">Admin</a>}
                    </nav>
                    <RegisterLink light compact />
                    <details className="nova-mobile-menu">
                        <summary aria-label="Open navigation menu"><Menu size={24} aria-hidden="true" /></summary>
                        <nav aria-label="Mobile event navigation">
                            {nav.map(([id, label]) => <a href={'/' + id} key={id} aria-current={section === id ? 'page' : undefined}>{label}</a>)}
                            <a href="/#participant">Participant Login</a>
                            {isAdmin && <a href="/#admin">Admin</a>}
                        </nav>
                    </details>
                </div>
                {!section && <div className="nova-hero-copy">
                    <h1>Technova<span>2k26</span></h1>
                    <p className="nova-tagline">Learn Build Level Up</p>
                    <p className="nova-intro">
                        UKF’s innovation competition for school and engineering students. Take on real-world challenges and connect with TCS.
                    </p>
                    <RegisterLink light />
                    <p className="nova-event-date">
                        <CalendarDays size={19} aria-hidden="true" />
                        {hasDate
                            ? <time dateTime={new Date(timestamp).toISOString()}>{new Date(timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST</time>
                            : 'Event date to be announced'}
                    </p>
                    <p className="nova-event-date">Registration: 24 November–31 December 2026 (IST)</p>
                    <p>{temporaryOpen ? 'Temporary registration closes in' : now < registrationOpens ? 'Registration opens in' : now < registrationCloses ? 'Registration closes in' : 'Registration closed'}</p>
                    {now < registrationCloses && <div className="nova-countdown" aria-label="Registration countdown">
                        {['Days', 'Hours', 'Minutes', 'Seconds'].map((label, index) => (
                            <span key={label}><strong>{String(timeValues[index]).padStart(2, '0')}</strong>{label}</span>
                        ))}
                    </div>}
                </div>}
            </header>

            <main>
                {!section && <>
                <section className="nova-prizes" aria-label="Registrations and featured prizes">
                    <div className="nova-stats">
                        <div><strong>{count?.toLocaleString('en-IN') ?? '—'}</strong><span>Students registered</span></div>
                        <div><strong>{rupees(prizeAmounts[0][0]!)}</strong><span>First prize</span></div>
                        <div><strong>{rupees(prizeAmounts[0][1]!)}</strong><span>Second prize</span></div>
                        <div><strong>{rupees(prizeAmounts[0][2]!)}</strong><span>Third prize</span></div>
                    </div>
                    <p><a href="/prizes">Featured prizes for Classes 11–12</a></p>
                    <p className="nova-certificates"><Award size={19} aria-hidden="true" /> Certificates for every participant</p>
                </section>
                {announcement && <p className="nova-announcement">{announcement}</p>}
                </>}

                {section && (

                <div className={`nova-paper nova-paper-${section} ${section === 'categories' && !category ? 'nova-category-index' : ''}`}>
                    {section === 'categories' && !category && <section className="nova-category-hero" aria-labelledby="category-page-title">
                        <div className="nova-category-hero-copy">
                            <p className="nova-category-eyebrow">TECHNOVA<span>2K26</span></p>
                            <h1 id="category-page-title">Categories</h1>
                            <span className="nova-category-hero-rule" aria-hidden="true" />
                            <p>Choose your category and be part of<br className="nova-category-desktop-break" /> TECHNOVA 2K26.</p>
                        </div>
                    </section>}
                    <div className="nova-content">
                        {(section !== 'categories' || category) && <h1 className="nova-detail-title">{category ? category.name + ' Students' : informationPages[section]}</h1>}
                        {category && <CategoryDetails category={category} />}
                        {section === 'about' && (<section className="nova-about" id="about">
                            <div className="nova-about-copy">
                                <h2>Learn. Build. Level up.</h2>
                                <p>A multi-level innovation competition by UKF that brings school and college students together to solve real-world challenges and connect with industry through TCS.</p>
                            </div>
                            <figure className="nova-campus">
                                <img src="/assets/ukf-campus-about.jpg" alt="UKF College of Engineering and Technology campus" width={516} height={387} />
                                <figcaption>UKF College of Engineering and Technology</figcaption>
                            </figure>
                        </section>)}

                        {section === 'categories' && !category && (<section id="categories" className="nova-section">
                            <ul className="nova-categories">
                                {categories.map(({ id, name, colour }, index) => {
                                    const Icon = categoryIcons[index];
                                    return (
                                    <li key={id}>
                                        <a className={`nova-category nova-category-link nova-${colour}`} href={`/categories/${id}`}>
                                            <img src={`/assets/categories/${id}.webp`} alt="" width={720} height={480} />
                                            <span className="nova-category-caption"><Icon size={27} aria-hidden="true" /><span>{name} Students</span><ArrowRight size={18} aria-hidden="true" /></span>
                                        </a>
                                    </li>
                                    );
                                })}
                            </ul>
                        </section>)}

                        {section === 'schedule' && (<section className="nova-section" aria-labelledby="journey-title">
                            <h2 className="nova-rule-title" id="journey-title"><span className="nova-pill">The Competition Journey</span></h2>
                            <ol className="nova-journey">
                                {rounds.map(({ name, description }, index) => {
                                    const Icon = roundIcons[index];
                                    return (
                                    <li key={name}>
                                        <Icon size={34} aria-hidden="true" />
                                        <article>
                                            <span className="nova-pill">Round {index + 1}</span>
                                            <h3>{name}</h3>
                                            <p>{description}</p>
                                        </article>
                                        {index < rounds.length - 1 && <ArrowRight className="nova-round-arrow" size={24} aria-hidden="true" />}
                                    </li>
                                    );
                                })}
                            </ol>
                        </section>)}

                        {section === 'schedule' && (<section className="nova-section" id="schedule" aria-labelledby="schedule-title">
                            <h2 className="nova-rule-title" id="schedule-title"><span className="nova-pill">Important Dates</span></h2>
                            <div className="nova-schedule" tabIndex={0} role="region" aria-labelledby="schedule-title">
                                <table aria-labelledby="schedule-title">
                                    <thead><tr>{['Category', 'Registration Period', 'Round 1', 'Round 2', 'Round 3'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                                    <tbody>
                                        {categories.map(({ name, colour, registration, round1, round2 }, index) => {
                                            const Icon = categoryIcons[index];
                                            return (
                                            <tr key={name}>
                                                <th className={`nova-${colour}`} scope="row"><span><Icon size={22} aria-hidden="true" />{name === 'Engineering' ? 'Engineering Students' : name}</span></th>
                                                <td>{registration}</td><td>{round1}</td><td>{round2}</td><td>March 2027</td>
                                            </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </section>)}

                        {section === 'prizes' && (<section className="nova-section" id="prizes" aria-labelledby="prize-title">
                            <h2 className="nova-rule-title" id="prize-title"><span className="nova-pill">Category Prizes</span></h2>
                            <div className="nova-schedule" tabIndex={0} role="region" aria-labelledby="prize-title">
                                <table aria-labelledby="prize-title">
                                    <thead><tr><th scope="col">Placement</th>{categories.slice(0, 3).map(({ name }) => <th key={name} scope="col">{name}</th>)}</tr></thead>
                                    <tbody>{prizePlacements.map((placement, index) => (
                                        <tr key={placement}>
                                            <th scope="row">{placement}</th>
                                            {prizeAmounts.map((amounts, category) => {
                                                const amount = amounts[index];
                                                return <td key={categories[category].name}>{amount === null ? 'To be announced' : rupees(amount) + (index === 5 ? ' each' : '')}</td>;
                                            })}
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                            <ul className="nova-prize-notes">
                                <li><strong>Classes 11–12</strong> The top 50 are eligible for consolation prizes. 200 students receive a certificate and memento.</li>
                                <li><strong>Engineering students</strong> Prize details to be announced.</li>
                                <li><strong>All categories</strong> Every participant receives a participation certificate.</li>
                            </ul>
                        </section>)}

                        {section === 'about' && (<div className="nova-perks nova-section">
                            <section>
                                <h2 className="nova-pill">Why Participate?</h2>
                                <ul>{benefits.map(benefit => <li key={benefit}><Check size={17} aria-hidden="true" />{benefit}</li>)}</ul>
                            </section>
                            <section>
                                <h2 className="nova-pill">Highlights</h2>
                                <ul>{highlights.map(({ name, description, icon: Icon }) => (
                                    <li key={name}><Icon size={25} aria-hidden="true" /><span><strong>{name}</strong><small>{description}</small></span></li>
                                ))}</ul>
                            </section>
                        </div>)}

                        {section === 'faq' && (<section className="nova-section nova-faq" id="faq">
                            <details><summary>Who can use the registration form?</summary><p>Choose your category and enter your class or engineering semester and department. For registration enquiries, <a href={`mailto:${supportEmail}`}>email the organisers</a>.</p></details>
                            <details><summary>Do participants get certificates?</summary><p>Yes. Every participant receives a certificate.</p></details>
                            <details><summary>How do I access the online qualifier?</summary><p>Open the <a href="/#quiz">Round 1 assessment</a> on a desktop or laptop. The assessment has 30 questions and a 60-minute time limit.</p></details>
                        </section>)}

                        {!category && <div className="nova-closing"><RegisterLink /></div>}
                    </div>
                </div>
                )}
            </main>
            <footer className="nova-footer">
                <span>TECHNOVA 2K26</span>
                <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
                <a href="/events">Events</a>
                <a href="/privacy">Privacy</a>
                <a href="/terms">Terms</a>
                <a href="/cookies">Cookies</a>
                <a href="/contact">Contact</a>
                <a href="/#admin">Organiser login</a>
            </footer>
        </div>
    );
}
