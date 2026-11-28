'use client';
import { useEffect, useState } from 'react';
import TechnovaHome from './technova-home';
import dynamic from 'next/dynamic';

// The dashboard and its QR encoder are only needed after a participant opens it.
const ParticipantPortal = dynamic(() => import('./participant-portal'), {
    loading: () => <main className="participant-portal" aria-live="polite"><p>Loading participant dashboard…</p></main>
});
import { categories, categoryFor, semesters } from '../lib/event-program';
import { isInformationPage, SUPPORT_EMAIL } from '../lib/site-navigation';
import {
    ArrowRight,
    ArrowLeft,
    Clock,
    Check,
    Bookmark,
    Users,
    LayoutDashboard,
    BookOpen,
    Settings,
    BarChart3,
    FileSpreadsheet,
    Menu,
    X,
    Search,
    Plus,
    Download,
    ShieldCheck,
    CheckCircle2,
    Monitor,
    RefreshCw,
    BrainCircuit,
    Lightbulb,
    Code2,
    Sparkles
} from 'lucide-react';

const ENQUIRY_URL = 'https://wa.me/1234567890';

const subjects = ['Mathematics', 'Programming', 'Analytical Thinking', 'PCB Designing'];
const limits = [10, 10, 5, 5];
const quizSubjects = ['Syntax', 'Logic', 'Types', 'Data'];
const quizLimits = [8, 8, 7, 7];

const EVENT_VIEWS = ['home', 'register', 'quiz', 'admin', 'events', 'participant'];
const getStandings = () => getData('/api/data?view=participant');

const CORE_EVENTS = [
    {
        id: 'quiz',
        level: 1,
        name: 'Quiz',
        kicker: 'The opening round',
        description:
            'A high-energy battle of wits spanning mathematics, programming, analytical thinking and electronics. Bring your sharpest instincts and race through every challenge.',
        icon: BrainCircuit,
        status: 'To be concluded'
    },
    {
        id: 'ideathon',
        level: 2,
        name: 'Ideathon',
        kicker: 'The idea round',
        description:
            'Turn a real-world problem into a pitch-ready concept. Build a compelling story around your idea and present it to a panel of innovators.',
        icon: Lightbulb,
        status: 'To be concluded'
    },
    {
        id: 'hackathon',
        level: 3,
        name: 'Hackathon',
        kicker: 'The build round',
        description:
            'The flagship build sprint. Choose a challenge, turn your concept into a working technology solution and make it real.',
        icon: Code2,
        status: 'To be concluded'
    }
];

function WhatsAppIcon({ size = 18 }: { size?: number }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
        >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

const VISITOR_KEY = 'technova-visitor-id';

function getVisitorId() {
    if (typeof window === 'undefined') return '';
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
        id =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
}

const emptyQ = {
    subject: 'Mathematics',
    text: '',
    options: ['', '', '', ''],
    correct: 0,
    marks: 1,
    difficulty: 'Medium',
    explanation: '',
    published: false
};

function requestError(message: unknown) {
    if (typeof message !== 'string' || !message) return 'Request failed. Please try again.';
    if (message.startsWith('Failed query:')) {
        return 'Registration services are temporarily unavailable. Please try again later.';
    }
    return message;
}

async function api(action: string, data: any = {}) {
    const r = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-technova-visitor': getVisitorId() },
        body: JSON.stringify({ action, ...data })
    });
    const b: any = await r.json();
    if (!r.ok) throw new Error(requestError(b.error));
    return b;
}

async function getData(url: string) {
    const r = await fetch(url, { headers: { 'x-technova-visitor': getVisitorId() } });
    const b: any = await r.json();
    if (!r.ok) throw new Error(requestError(b.error));
    return b;
}

export default function App() {
    const [page, setPage] = useState('home');
    const [info, setInfo] = useState<any>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const [menu, setMenu] = useState(false);
    const [admin, setAdmin] = useState<any>(null);
    const [tab, setTab] = useState('Overview');
    const [q, setQ] = useState<any>(emptyQ);
    const [search, setSearch] = useState('');
    const [reg, setReg] = useState<any>({
        category: '',
        class: '',
        relationship: '',
        state: 'Kerala',
        sameAddress: true,
        confirm: false,
        consent: false
    });
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const selectedCategory = categoryFor(reg);
    const engineering = selectedCategory?.id === 'engineering';
    const [attempt, setAttempt] = useState<any>(null);
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<any>({});
    const [savedAnswers, setSavedAnswers] = useState<any>({});
    const [review, setReview] = useState<string[]>([]);
    const [secs, setSecs] = useState(3600);
    const [finish, setFinish] = useState(false);
    const [now, setNow] = useState(Date.now());
    const temporaryRegistrationOpen = Number.isFinite(Date.parse(info?.registrationTemporaryUntil || '')) && now < Date.parse(info.registrationTemporaryUntil);

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
    const studentPhoneDigits = String(reg.studentPhone || '').replace(/\D/g, '');
    const parentPhoneDigits = String(reg.parentPhone || '').replace(/\D/g, '');
    const phoneError =
        !engineering && studentPhoneDigits.length === 10 &&
        parentPhoneDigits.length === 10 &&
        studentPhoneDigits === parentPhoneDigits
            ? 'Parent / guardian phone number must be different from the student phone number.'
            : '';

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
        setToast({ message, type });
        setTimeout(() => {
            setToast(cur => cur?.message === message ? null : cur);
        }, 5000);
    };

    async function load() {
        const d = await getData('/api/data');
        setInfo(d);
    }

    async function loadAdmin() {
        const d = await getData('/api/data?view=admin');
        setAdmin(d);
    }

    useEffect(() => {
        const draft = sessionStorage.getItem('ukf-registration-draft');
        let savedDraft = {};
        if (draft) {
            try {
                savedDraft = JSON.parse(draft);
            } catch { }
        }
        const requestedCategory = categories.find(
            ({ id }) => id === new URLSearchParams(window.location.search).get('category')
        );
        if (draft || requestedCategory) {
            setReg((current: typeof reg) => {
                const restored = { ...current, ...savedDraft };
                if (!requestedCategory || categoryFor(restored)?.id === requestedCategory.id) return restored;
                return { ...restored, category: requestedCategory.id, class: '', semester: '', department: '' };
            });
        }
        load().catch(e => setError(e.message));

        const p = location.hash.slice(1);
        if (EVENT_VIEWS.includes(p)) setPage(p);
        else if (isInformationPage(p)) window.location.replace('/' + p);

        const handleHash = () => {
            const h = location.hash.slice(1);
            if (EVENT_VIEWS.includes(h)) {
                setPage(h);
                window.scrollTo(0, 0);
            } else if (isInformationPage(h)) {
                window.location.replace('/' + h);
            } else {
                setPage('home');
            }
        };
        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, []);

    useEffect(() => {
        const titles: Record<string, string> = {
            home: 'TECHNOVA 2K26 | UKFCET',
            events: 'Events | TECHNOVA 2K26',
            register: 'Register | TECHNOVA 2K26',
            quiz: 'Round 1 | TECHNOVA 2K26',
            participant: 'Participant dashboard | TECHNOVA 2K26',
            admin: 'Organiser Console | TECHNOVA 2K26'
        };
        document.title = titles[page] || 'TECHNOVA 2K26 | UKFCET';
    }, [page]);

    useEffect(() => {
        setError('');
        setNotice('');
        setMenu(false);
        if (page === 'admin' && info?.admin) loadAdmin().catch(e => setError(e.message));
    }, [page, info?.admin]);

    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(t);
    }, []);

    async function run(fn: () => Promise<any>) {
        setError('');
        setNotice('');
        setBusy(true);
        try {
            await fn();
        } catch (e: any) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    useEffect(() => {
        if (!attempt || attempt.submitted) return;
        setSecs(Math.max(0, Math.ceil((attempt.started + 3600000 - now) / 1000)));
        if (now >= attempt.started + 3600000) {
            api('submit')
                .then(r => setAttempt({ ...attempt, submitted: true, score: r.score }))
                .catch(e => setError(e.message));
        }
    }, [now, attempt]);

    async function start() {
        const r = await api('start');
        setAttempt({ ...r.attempt, questions: r.questions });
        const data = typeof r.attempt.data === 'string' ? JSON.parse(r.attempt.data) : r.attempt;
        setAnswers(data.answers || {});
        setSavedAnswers(data.answers || {});
        setReview(data.review || []);
    }

    async function save(next = true, marks = review) {
        const cur = attempt.questions[index];
        const r = await api('saveAnswer', {
            id: cur.id,
            answer: answers[cur.id] ?? null,
            review: marks
        });
        if (r.submitted) {
            setAttempt({ ...attempt, submitted: true, score: r.score });
            return;
        }
        setSavedAnswers({ ...savedAnswers, [cur.id]: answers[cur.id] ?? null });
        setNotice('Answer saved');
        if (next) setIndex(Math.min(index + 1, 29));
    }

    const go = (p: string) => {
        setPage(p);
        if (location.hash !== '#' + p) {
            location.hash = p;
        }
        window.scrollTo(0, 0);
    };

    const download = (name: string, data: any[]) => {
        if (!data.length) {
            setNotice('No records to export yet.');
            return;
        }
        const keys = Array.from(new Set(data.flatMap(Object.keys)));
        const cell = (v: any) => {
            let s = typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
            if (/^[=+@-]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
        };
        const blob = new Blob(
            ['\ufeff' + [keys.map(cell).join(','), ...data.map(r => keys.map(k => cell(r[k])).join(','))].join('\n')],
            { type: 'text/csv' }
        );
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    if (page === 'home') {
        return <TechnovaHome count={info?.count} eventDate={info?.eventDate} announcement={info?.announcement}
            isAdmin={info?.admin} now={now} supportEmail={SUPPORT_EMAIL} temporaryUntil={info?.registrationTemporaryUntil} />;
    }

    return (
        <div className={'site-shell view-' + page}>
            {toast && (
                <div className={'toast-popup toast-' + toast.type} role="status">
                    <span>{toast.message}</span>
                    <button type="button" onClick={() => setToast(null)} aria-label="Close notification">
                        <X size={15} />
                    </button>
                </div>
            )}

            <header className="topbar">
                <button className="brand" onClick={() => go('home')} aria-label="Home">
                    {page === 'admin' ? (
                        <>
                            <span className="college-logo">
                                <span className="college-crest" />
                                <span className="college-name">
                                    UKF COLLEGE<small>OF ENGINEERING & TECHNOLOGY</small>
                                </span>
                            </span>
                        </>
                    ) : (
                        <img src="/1.png" alt="UKFCET" className="h-16 md:h-20 w-auto" />
                    )}
                </button>

                {page === 'quiz' && attempt && !attempt.submitted ? (
                    <div className="quiz-header-right">
                        <strong>Round 1 • Qualifier</strong>
                        <span>{info?.registration?.data.studentName?.slice(0, 1) || 'P'}</span>
                    </div>
                ) : (
                    <>
                        <nav className={menu ? 'open' : ''}>
                            <button onClick={() => go('home')}>Home</button>
                            <button onClick={() => go('participant')}>Participant Login</button>
                            <button className={page === 'events' ? 'active' : ''} onClick={() => go('events')}>
                                Events
                            </button>
                            <button onClick={() => go('quiz')}>Schedule</button>
                            <button
                                onClick={() =>
                                    setNotice(
                                        'Registration is open to student innovators. Create your entry, then access Round 1 during your booked time slot.'
                                    )
                                }
                            >
                                FAQ
                            </button>
                            <a
                                href={ENQUIRY_URL}
                                className="enquiry-nav-btn"
                                aria-label="WhatsApp Enquiry"
                                title="WhatsApp Enquiry"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <WhatsAppIcon size={18} />
                                <span>Enquiry</span>
                            </a>
                            <button
                                className="primary"
                                onClick={() => (page === 'events' ? go('register') : go('home'))}
                            >
                                {page === 'events' ? 'Register Now' : 'Back to event'}
                            </button>
                            {info?.admin && (
                                <button className="admin-shortcut" onClick={() => go('admin')}>
                                    Admin
                                </button>
                            )}
                        </nav>
                        <button className="hamburger" onClick={() => setMenu(!menu)} aria-label="Menu">
                            {menu ? <X /> : <Menu />}
                        </button>
                    </>
                )}
            </header>

            {error && (
                <div className="alert error" role="alert">
                    {error}
                    <button onClick={() => setError('')}>
                        <X size={16} />
                    </button>
                </div>
            )}
            {notice && (
                <div className="alert success" role="status">
                    {notice}
                </div>
            )}

            {page === 'participant' && (
                <ParticipantPortal key={info?.registration?.id ?? 'login'}
                    registration={info?.registration} busy={busy}
                    roundOpen={Boolean(info?.roundOpen)} supportEmail={SUPPORT_EMAIL}
                    getStandings={getStandings} getIdeathon={() => getData('/api/data?view=participant&ideathon=1')}
                    onRegister={() => go('register')} onQuiz={() => go('quiz')}
                    onLogin={(email, password) => run(async () => {
                        await api('participantLogin', { email, password });
                        await load();
                    })}
                    onLogout={() => run(async () => {
                        await api('participantLogout');
                        localStorage.removeItem(VISITOR_KEY);
                        setAttempt(null);
                        await load();
                    })}
                />
            )}

            {page === 'events' && (
                <main className="events-page">
                    <section className="events-hero">
                        <div className="events-hero-copy">
                            <span className="events-eyebrow">
                                <Sparkles size={14} />
                                TECHNOVA 2K26 · EVENT LINE-UP
                            </span>
                            <h1>
                                Three levels.
                                <br />
                                <em>One fest.</em>
                            </h1>
                            <p>
                                Start with the quiz, sharpen your idea at the ideathon, then bring it to life at the
                                hackathon. Three levels, one progression, endless ways to make your mark.
                            </p>
                            <div className="events-hero-actions">
                                <button className="primary" onClick={() => go('register')}>
                                    Register for TECHNOVA
                                    <ArrowRight size={17} />
                                </button>
                                <a
                                    className="events-quiet-link"
                                    href={ENQUIRY_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <WhatsAppIcon size={16} />
                                    Talk to the team
                                </a>
                            </div>
                        </div>
                        <aside className="events-hero-card" aria-label="TECHNOVA 2K26 event highlights">
                            <span className="events-card-label">UKFCET PRESENTS</span>
                            <strong>
                                TECHNOVA
                                <br />
                                <b>2K26</b>
                            </strong>
                            <div className="events-hero-pills">
                                {CORE_EVENTS.map(event => (
                                    <span key={event.id}>
                                        Level {event.level} · {event.name}
                                    </span>
                                ))}
                            </div>
                            <small>Three levels. One unforgettable fest.</small>
                        </aside>
                    </section>

                    <section className="events-lineup">
                        <div className="events-section-head">
                            <div>
                                <span className="events-eyebrow">THE LINE-UP</span>
                                <h2>Climb the levels.</h2>
                            </div>
                            <p>
                                Each level builds on the last: reasoning first, imagination next, execution to finish.
                                Take them in order, or jump in wherever you feel ready.
                            </p>
                        </div>
                        <div className="events-grid">
                            {CORE_EVENTS.map(event => {
                                const Icon = event.icon;
                                return (
                                    <article className={'event-detail-card event-' + event.id} key={event.id}>
                                        <div className="event-detail-top">
                                            <span className="event-detail-number">Level {event.level}</span>
                                            <span className="event-detail-icon">
                                                <Icon size={28} />
                                            </span>
                                        </div>
                                        <span className="event-detail-kicker">{event.kicker}</span>
                                        <h3>{event.name}</h3>
                                        <p>{event.description}</p>
                                        <div className="event-status">
                                            <Clock size={15} />
                                            <span>{event.status}</span>
                                        </div>
                                        <button className="event-register-link" onClick={() => go('register')}>
                                            Register interest
                                            <ArrowRight size={16} />
                                        </button>
                                    </article>
                                );
                            })}
                        </div>
                    </section>

                    <section className="events-cta">
                        <div>
                            <span className="events-eyebrow">REGISTRATION OPEN</span>
                            <h2>Your next big idea starts with one entry.</h2>
                            <p>Pick your level, bring your sharpest idea and meet us at TECHNOVA 2K26.</p>
                        </div>
                        <button className="primary" onClick={() => go('register')}>
                            Registration Starts Now
                            <ArrowRight size={17} />
                        </button>
                    </section>
                </main>
            )}

            {page === 'register' && (
                <div className="registration-shell">
                    <aside className="promo">
                        <h2>
                            Your next
                            <br />
                            big idea
                            <br />
                            starts
                            <br />
                            here.
                            <br />
                            <span>—</span>
                        </h2>
                        <div className="promo-event">
                            <strong className="text-2xl sm:text-3xl font-bold tracking-tight">TECHNOVA 2K26</strong>
                            <span>Where student ideas take the stage</span>
                        </div>
                        <div className="promo-icon" role="img" aria-label="Paper-cut laptop and lightbulb" />
                        <p className="promo-cert">
                            <ShieldCheck />
                            Certificates for all participants
                        </p>
                    </aside>

                    <main className="register-form">
                        <h1>Register for TECHNOVA 2K26</h1>
                        <p className="muted">Tell us about yourself and your parent or guardian.</p>

                        {info?.registration ? (
                            <div className="card signin">
                                <CheckCircle2 size={48} color="#087e78" />
                                <h2>You’re registered, {info.registration.data.studentName}.</h2>
                                <p>Your registration ID</p>
                                <code className="reg-id">{info.registration.id}</code>
                                <p>Your details are securely saved. Round 1 will become available when the organisers open it.</p>
                                <button className="primary" onClick={() => go('participant')}>
                                    Open participant dashboard <ArrowRight size={18} />
                                </button>
                            </div>
                        ) : (
                            <form
                                onSubmit={e => {
                                    e.preventDefault();
                                    const website = String(new FormData(e.currentTarget).get('company_website') || '');
                                    const studentPhoneNum = String(reg.studentPhone || '').replace(/\D/g, '');
                                    const parentPhoneNum = String(reg.parentPhone || '').replace(/\D/g, '');
                                    if (
                                        !engineering && studentPhoneNum.length === 10 &&
                                        parentPhoneNum.length === 10 &&
                                        studentPhoneNum === parentPhoneNum
                                    ) {
                                        document.getElementById('parentPhone')?.focus();
                                        return;
                                    }
                                    run(async () => {
                                        if (password !== confirmPassword) throw new Error('Passwords do not match.');
                                        await api('register', { data: reg, password, company_website: website });
                                        setPassword(''); setConfirmPassword('');

                                        sessionStorage.removeItem('ukf-registration-draft');
                                        await load();
                                        go('participant');
                                    });
                                }}
                            >
                                <div className="registration-honeypot" aria-hidden="true">
                                    <label htmlFor="company_website">Leave this field empty</label>
                                    <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" />
                                </div>
                                <small className="muted">Fields marked * are required.</small>

                                <FormSection n="01" title="Student details">
                                    <Field name="Student full name" id="studentName" reg={reg} set={setReg} />
                                    <label>
                                        Category *
                                        <select name="category" required value={selectedCategory?.id ?? ''}
                                            onChange={e => setReg({ ...reg, category: e.target.value, class: '', semester: '', department: '', parentName: '', relationship: '', parentPhone: '', parentAddress: '', sameAddress: true, consent: false })}>
                                            <option value="">Select category</option>
                                            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                                        </select>
                                    </label>
                                    {selectedCategory && (engineering ? <>
                                        <label>
                                            Semester *
                                            <select name="semester" required value={reg.semester ?? ''}
                                                onChange={e => setReg({ ...reg, semester: e.target.value })}>
                                                <option value="">Select semester</option>
                                                {semesters.map(semester => <option key={semester} value={semester}>Semester {semester}</option>)}
                                            </select>
                                        </label>
                                        <Field name="Department" id="department" reg={reg} set={setReg} />
                                    </> : <label>
                                        Class *
                                        <select name="class" required value={reg.class}
                                            onChange={e => setReg({ ...reg, class: e.target.value })}>
                                            <option value="">Select class</option>
                                            {selectedCategory.classes.map(level => <option key={level} value={level}>Class {level}</option>)}
                                        </select>
                                    </label>)}
                                    <Field name={engineering ? 'College name' : 'School name'} id="school" reg={reg} set={setReg} />
                                    <Field name="Student email address" id="studentEmail" type="email" reg={reg} set={setReg} />
                                    <label>Password *<input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} /></label>
                                    <label>Confirm password *<input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
                                    <Field
                                        name="Student phone number"
                                        id="studentPhone"
                                        type="tel"
                                        reg={reg}
                                        set={setReg}
                                        error={phoneError}
                                    />
                                </FormSection>

                                {!engineering && <FormSection n="02" title="Parent / guardian details">
                                    <Field name="Parent / guardian full name" id="parentName" reg={reg} set={setReg} />
                                    <label>
                                        Relationship to student *
                                        <select
                                            required
                                            value={reg.relationship}
                                            onChange={e => setReg({ ...reg, relationship: e.target.value })}
                                        >
                                            <option value="">Select relationship</option>
                                            {['Father', 'Mother', 'Guardian'].map(x => (
                                                <option key={x}>{x}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <Field
                                        name="Parent / guardian phone"
                                        id="parentPhone"
                                        type="tel"
                                        reg={reg}
                                        set={setReg}
                                        error={phoneError}
                                    />
                                </FormSection>}

                                <FormSection n={engineering ? "02" : "03"} title="Address details">
                                    <Field name="House / flat, street and locality" id="address" full reg={reg} set={setReg} />
                                    {[
                                        ['City / town', 'city'],
                                        ['District', 'district'],
                                        ['State', 'state'],
                                        ['PIN code', 'pin']
                                    ].map(([n, id]) => (
                                        <Field key={id} name={n} id={id} reg={reg} set={setReg} />
                                    ))}
                                    {!engineering && <><label className="check full">
                                        <input
                                            type="checkbox"
                                            checked={reg.sameAddress}
                                            onChange={e => setReg({ ...reg, sameAddress: e.target.checked })}
                                        />
                                        Parent / guardian address is the same as the student’s
                                    </label>
                                    <small className="address-helper full">Uncheck to enter a different address.</small>
                                    {!reg.sameAddress && (
                                        <Field
                                            name="Parent / guardian complete address"
                                            id="parentAddress"
                                            full
                                            reg={reg}
                                            set={setReg}
                                        />
                                    )}</>}
                                </FormSection>

                                <FormSection n={engineering ? "03" : "04"} title="Consent">
                                    <label className="check full">
                                        <input
                                            type="checkbox"
                                            required
                                            checked={reg.confirm}
                                            onChange={e => setReg({ ...reg, confirm: e.target.checked })}
                                        />
                                        I confirm that the details entered are correct.
                                    </label>
                                    {!engineering && <label className="check full">
                                        <input
                                            type="checkbox"
                                            required
                                            checked={reg.consent}
                                            onChange={e => setReg({ ...reg, consent: e.target.checked })}
                                        />
                                        My parent / guardian is aware of my participation and agrees to be contacted about this event.
                                    </label>}
                                </FormSection>

                                <p className="privacy">
                                    Contact details are used for registration and event communication.{' '}
                                    <a className="privacy-link" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a>{' · '}
                                    <a className="privacy-link" href="/terms" target="_blank" rel="noopener noreferrer">Terms of participation</a>.{' '}
                                    For privacy requests, write to{' '}
                                    <a className="privacy-link" href={`mailto:${SUPPORT_EMAIL}`}>
                                        {SUPPORT_EMAIL}
                                    </a>
                                    .
                                </p>

                                <p className="registration-status">{temporaryRegistrationOpen ? `Registration is temporarily open until ${new Date(info.registrationTemporaryUntil).toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'})} IST.` : 'Registration: 24 November–31 December 2026 (IST).'}</p>
                                <button className="primary wide" disabled={busy || (!temporaryRegistrationOpen && (now < Date.parse("2026-11-24T00:00:00+05:30") || now >= Date.parse("2027-01-01T00:00:00+05:30")))}>
                                    {busy ? 'Saving registration…' : temporaryRegistrationOpen ? 'Submit registration' : now < Date.parse("2026-11-24T00:00:00+05:30") ? 'Registration opens 24 November' : now >= Date.parse("2027-01-01T00:00:00+05:30") ? 'Registration closed' : 'Submit registration'}
                                    <ArrowRight size={18} />
                                </button>

                                <p className="registration-status">
                                    Already registered?{' '}
                                    <button type="button" onClick={() => go('participant')}>
                                        Log in to your dashboard.
                                    </button>
                                </p>
                            </form>
                        )}
                    </main>
                </div>
            )}

            {page === 'quiz' && (
                <main className="quiz-page">
                    <div className="desktop-quiz">
                        <div className="page-title">
                            <div>
                                <h1>Round 1 Assessment</h1>
                                <p className="muted">30 questions • 60 minutes • Single-choice questions</p>
                            </div>
                            {attempt && !attempt.submitted && (
                                <div className={'timer ' + (secs < 300 ? 'urgent' : '')}>
                                    <Clock />
                                    <span className="time-label">Time remaining</span>
                                    <b>
                                        {Math.floor(secs / 60).toString().padStart(2, '0')}:
                                        {(secs % 60).toString().padStart(2, '0')}
                                    </b>
                                </div>
                            )}
                        </div>

                        {!attempt ? (
                            <div className="card quiz-intro">
                                <div className="eyebrow">THE QUALIFIER</div>
                                <h2>Ready to put your ideas to the test?</h2>
                                <p>
                                    Complete 30 Python debugging questions for your category. The timer follows your booked one-hour slot and continues if you close the browser. Saved answers are submitted when time expires.
                                </p>
                                <div className="subject-cards">
                                    {quizSubjects.map((s, i) => (
                                        <article key={s}>
                                            <b>{quizLimits[i]}</b>
                                            <h3>{s}</h3>
                                        </article>
                                    ))}
                                </div>
                                <p>
                                    Save each answer before moving on. You can revisit questions and mark them for review. One attempt
                                    per registered account.
                                </p>
                                {!info?.registration ? (
                                    <button className="primary" onClick={() => go('register')}>
                                        Complete registration
                                    </button>
                                ) : (
                                    <button className="primary" disabled={busy} onClick={() => run(start)}>
                                        {busy ? 'Loading…' : 'Start / resume assessment'}
                                        <ArrowRight size={18} />
                                    </button>
                                )}
                                <p className="muted">
                                    {info?.roundOpen
                                        ? 'Round 1 is open.'
                                        : 'Round 1 has not opened yet. Existing attempts can still be resumed.'}
                                </p>
                            </div>
                        ) : attempt.submitted ? (
                            <div className="card signin">
                                <CheckCircle2 size={54} color="#087e78" />
                                <h2>Assessment submitted.</h2>
                                <p>Your saved answers have been recorded. Thank you for taking part.</p>
                                <p className="reg-id">Score: {attempt.score}</p>
                                <button onClick={() => go('home')}>Back to home</button>
                            </div>
                        ) : (
                            <>
                                <div className="quiz-layout">
                                    <section>
                                        <div className="quiz-tabs">
                                            {quizSubjects.map((s, i) => (
                                                <button
                                                    className={attempt.questions[index].subject === s ? 'active' : ''}
                                                    key={s}
                                                    onClick={() => setIndex(attempt.questions.findIndex((x: any) => x.subject === s))}
                                                >
                                                    {s}
                                                    <span>{quizLimits[i]}</span>
                                                </button>
                                            ))}
                                        </div>

                                        <div className="card question-card">
                                            <div className="question-meta">
                                                <span className="question-subject">{attempt.questions[index].subject.toUpperCase()}</span>
                                                <span className="question-index">Question {index + 1} of 30</span>
                                                <button
                                                    onClick={() =>
                                                        setReview(
                                                            review.includes(attempt.questions[index].id)
                                                                ? review.filter(x => x !== attempt.questions[index].id)
                                                                : [...review, attempt.questions[index].id]
                                                        )
                                                    }
                                                >
                                                    <Bookmark size={17} />
                                                    {review.includes(attempt.questions[index].id) ? 'Marked for review' : 'Mark for review'}
                                                </button>
                                            </div>

                                            <h2>{attempt.questions[index].text}</h2>

                                            <div className="options">
                                                {attempt.questions[index].options.map((a: string, i: number) => (
                                                    <button
                                                        key={i}
                                                        className={answers[attempt.questions[index].id] === i ? 'selected' : ''}
                                                        onClick={() => setAnswers({ ...answers, [attempt.questions[index].id]: i })}
                                                    >
                                                        <span className="radio" />
                                                        <span className="option-letter">{'ABCD'[i]}.</span>
                                                        <span>{a}</span>
                                                    </button>
                                                ))}
                                            </div>

                                            <button
                                                className="text-button"
                                                onClick={() => setAnswers({ ...answers, [attempt.questions[index].id]: null })}
                                            >
                                                Clear response
                                            </button>

                                            <div className="question-actions">
                                                <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
                                                    <ArrowLeft size={17} />
                                                    Previous
                                                </button>
                                                <button
                                                    disabled={busy}
                                                    onClick={() =>
                                                        run(async () => {
                                                            const marks = Array.from(new Set([...review, attempt.questions[index].id]));
                                                            setReview(marks);
                                                            await save(true, marks);
                                                        })
                                                    }
                                                >
                                                    Mark & Next
                                                </button>
                                                <button className="primary" disabled={busy} onClick={() => run(() => save())}>
                                                    Save & Next
                                                    <ArrowRight size={17} />
                                                </button>
                                            </div>

                                            <small className="muted">Your answers are saved when you select Save & Next.</small>
                                        </div>
                                    </section>

                                    <aside className="card navigator">
                                        <h2>Question navigator</h2>
                                        <p className="muted">Round 1</p>
                                        {quizSubjects.map(s => (
                                            <div key={s}>
                                                <h4>
                                                    {s} <span>({quizLimits[quizSubjects.indexOf(s)]} questions)</span>
                                                </h4>
                                                <div className="number-grid">
                                                    {attempt.questions.map(
                                                        (x: any, i: number) =>
                                                            x.subject === s && (
                                                                <button
                                                                    key={x.id}
                                                                    className={[
                                                                        i === index ? 'current' : '',
                                                                        review.includes(x.id) ? 'review' : '',
                                                                        savedAnswers[x.id] != null ? 'answered' : ''
                                                                    ].join(' ')}
                                                                    onClick={() => setIndex(i)}
                                                                >
                                                                    {i + 1}
                                                                </button>
                                                            )
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        <div className="legend">
                                            <span>
                                                <i className="answered" />
                                                Answered
                                            </span>
                                            <span>
                                                <i className="review" />
                                                For review
                                            </span>
                                            <span>
                                                <i className="not-answered" />
                                                Not answered
                                            </span>
                                            <span>
                                                <i className="current" />
                                                Current
                                            </span>
                                        </div>

                                        <div className="quiz-progress">
                                            <b>{Object.values(savedAnswers).filter(x => x != null).length} / 30 answered</b>
                                            <div>
                                                <i
                                                    style={{
                                                        width: (Object.values(savedAnswers).filter(x => x != null).length / 30) * 100 + '%'
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <button className="outline-crimson wide" onClick={() => setFinish(true)}>
                                            Submit assessment
                                        </button>
                                    </aside>
                                </div>

                                {finish && (
                                    <div className="modal-backdrop">
                                        <div className="card modal">
                                            <h2>Submit your assessment?</h2>
                                            <p>Save the current answer before final submission. You cannot edit answers after submitting.</p>
                                            <div className="row">
                                                <button onClick={() => setFinish(false)}>Keep working</button>
                                                <button
                                                    className="primary"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        run(async () => {
                                                            await save(false);
                                                            const r = await api('submit');
                                                            setAttempt({ ...attempt, submitted: true, score: r.score });
                                                            setFinish(false);
                                                        })
                                                    }
                                                >
                                                    Save & submit
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </main>
            )}

            {page === 'admin' &&
                (!info?.admin ? (
                    <main className="card signin">
                        <ShieldCheck size={44} />
                        <h2>Administrator access</h2>
                        <p>
                            This console is restricted to the TECHNOVA organising team. For access, contact{' '}
                            <a className="privacy-link" href={`mailto:${SUPPORT_EMAIL}`}>
                                {SUPPORT_EMAIL}
                            </a>
                            .
                        </p>
                    </main>
                ) : (
                    <div className="admin-layout">
                        <aside className="admin-sidebar">
                            <div className="eyebrow">ADMIN CONSOLE</div>
                            {[
                                ['Overview', LayoutDashboard],
                                ['Registrations', Users],
                                ['Question bank', BookOpen],
                                ['Rounds & timing', Clock],
                                ['Live attempts', Monitor],
                                ['Results & rankings', BarChart3],
                                ['Google Sheets', FileSpreadsheet],
                                ['Announcements', Settings]
                            ].map(([name, Icon]: any) => (
                                <button key={name} onClick={() => setTab(name)} className={tab === name ? 'active' : ''}>
                                    <Icon size={19} />
                                    {name}
                                </button>
                            ))}
                            <div className="sidebar-bottom">
                                <ShieldCheck size={18} />
                                Administrator
                            </div>
                        </aside>

                        <main className="admin-main">
                            <div className="page-title">
                                <div>
                                    <div className="eyebrow">ADMIN / {tab.toUpperCase()}</div>
                                    <h1>{tab}</h1>
                                    <p className="muted">Manage your tech fest, from first idea to final result.</p>
                                </div>
                                <button disabled={busy} onClick={() => run(loadAdmin)}>
                                    <RefreshCw size={16} />
                                    Refresh
                                </button>
                            </div>

                            {!admin ? (
                                <p>Loading dashboard…</p>
                            ) : (
                                <>
                                    <div className="admin-stats">
                                        {[
                                            [admin.registrations.length, 'Registrations'],
                                            [admin.questions.length, 'Questions'],
                                            [admin.attempts.length, 'Attempts'],
                                            [admin.pending, 'Awaiting Sheets sync']
                                        ].map(([n, s]) => (
                                            <div className="card" key={s}>
                                                <span>{s}</span>
                                                <strong>{n}</strong>
                                            </div>
                                        ))}
                                    </div>

                                    {tab === 'Overview' && (
                                        <>
                                            <div className="admin-two">
                                                <div className="card">
                                                    <div className="eyebrow">ROUND 1 READINESS</div>
                                                    <h2>Build a great first round.</h2>
                                                    {subjects.map((s, i) => {
                                                        const n = admin.questions.filter((x: any) => x.subject === s && x.published).length;
                                                        return (
                                                            <div className="readiness" key={s}>
                                                                <span>{s}</span>
                                                                <b>
                                                                    {n} / {limits[i]} published
                                                                </b>
                                                            </div>
                                                        );
                                                    })}
                                                    <button className="primary" onClick={() => setTab('Question bank')}>
                                                        Manage questions
                                                        <ArrowRight size={17} />
                                                    </button>
                                                </div>

                                                <div className="card">
                                                    <FileSpreadsheet color="#087e78" size={32} />
                                                    <h2>Your data, connected.</h2>
                                                    <p>
                                                        Registrations and attempts are saved in the database. A durable queue keeps Google Sheets
                                                        updates ready until syncing is connected.
                                                    </p>
                                                    <span className="badge">
                                                        {admin.settings.sheetsWebhook ? 'Endpoint configured' : 'Google Sheets setup required'}
                                                    </span>
                                                    <p>
                                                        <button onClick={() => setTab('Google Sheets')}>
                                                            Set up Google Sheets
                                                            <ArrowRight size={17} />
                                                        </button>
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="card">
                                                <h2>Recent registrations</h2>
                                                {admin.registrations.length ? (
                                                    admin.registrations
                                                        .slice(-5)
                                                        .reverse()
                                                        .map((r: any) => (
                                                            <div className="readiness" key={r.id}>
                                                                <span>{JSON.parse(r.data).studentName}</span>
                                                                <span>{r.id}</span>
                                                            </div>
                                                        ))
                                                ) : (
                                                    <Empty
                                                        title="Your next generation of builders will appear here."
                                                        text="Share registration once the event is ready. This dashboard uses real records, not sample student data."
                                                    />
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {tab === 'Question bank' && (
                                        <>
                                            <div className="row space">
                                                <div className="subject-filter">
                                                    {subjects.map((s, i) => (
                                                        <span className="badge" key={s}>
                                                            {s} {admin.questions.filter((x: any) => x.subject === s).length}/{limits[i]}
                                                        </span>
                                                    ))}
                                                </div>
                                                <button className="primary" onClick={() => setQ({ ...emptyQ, options: ['', '', '', ''] })}>
                                                    <Plus size={17} />
                                                    Create question
                                                </button>
                                            </div>

                                            <div className="editor-layout">
                                                <div className="card">
                                                    <h2>Round 1 questions</h2>
                                                    <div className="searchbox">
                                                        <Search size={16} />
                                                        <input
                                                            aria-label="Search questions"
                                                            placeholder="Search questions…"
                                                            value={search}
                                                            onChange={e => setSearch(e.target.value)}
                                                        />
                                                    </div>
                                                    {admin.questions
                                                        .filter((x: any) =>
                                                            JSON.parse(x.data).text.toLowerCase().includes(search.toLowerCase())
                                                        )
                                                        .map((x: any) => (
                                                            <button
                                                                className={'question-list-row ' + (q.id === x.id ? 'active' : '')}
                                                                key={x.id}
                                                                onClick={() =>
                                                                    setQ({ ...JSON.parse(x.data), id: x.id, published: !x.published })
                                                                }
                                                            >
                                                                <span>{JSON.parse(x.data).text}</span>
                                                                <small>{x.subject}</small>
                                                                <span className={'badge ' + (x.published ? 'green' : '')}>
                                                                    {x.published ? 'Published' : 'Draft'}
                                                                </span>
                                                            </button>
                                                        ))}
                                                    {!admin.questions.length && (
                                                        <Empty
                                                            title="Start with your first question."
                                                            text="Add a question, four options and the correct answer. Publish exactly 10 / 10 / 5 / 5 to open Round 1."
                                                        />
                                                    )}
                                                    <details className="import-help">
                                                        <summary>Bulk import questions</summary>
                                                        <p>
                                                            Upload a JSON array with subject, text, options (4 strings), correct (0–3), marks,
                                                            difficulty, explanation and published. Imports are validated individually; successful
                                                            rows are retained if a later row fails.
                                                        </p>
                                                        <input
                                                            type="file"
                                                            accept="application/json,.json"
                                                            onChange={e =>
                                                                run(async () => {
                                                                    const file = e.target.files?.[0];
                                                                    if (!file) return;
                                                                    const rows = JSON.parse(await file.text());
                                                                    if (!Array.isArray(rows) || rows.length > 100) {
                                                                        throw new Error('Upload an array of up to 100 questions.');
                                                                    }
                                                                    for (const data of rows) await api('question', { data });
                                                                    await loadAdmin();
                                                                    setNotice('Questions imported.');
                                                                })
                                                            }
                                                        />
                                                    </details>
                                                </div>

                                                <form
                                                    className="card editor"
                                                    onSubmit={e => {
                                                        e.preventDefault();
                                                        run(async () => {
                                                            await api('question', { data: q });
                                                            await loadAdmin();
                                                            setNotice('Question saved.');
                                                            setQ({ ...emptyQ, options: ['', '', '', ''] });
                                                        });
                                                    }}
                                                >
                                                    <div className="row space">
                                                        <h2>{q.id ? 'Edit question' : 'Create question'}</h2>
                                                        <span className="badge">Round 1</span>
                                                    </div>
                                                    <div className="form-grid">
                                                        <label>
                                                            Subject
                                                            <select value={q.subject} onChange={e => setQ({ ...q, subject: e.target.value })}>
                                                                {subjects.map(s => (
                                                                    <option key={s}>{s}</option>
                                                                ))}
                                                            </select>
                                                        </label>
                                                        <label>
                                                            Question type
                                                            <input readOnly value="Single choice" />
                                                        </label>
                                                        <label className="full">
                                                            Question text *
                                                            <textarea
                                                                required
                                                                rows={4}
                                                                value={q.text}
                                                                onChange={e => setQ({ ...q, text: e.target.value })}
                                                                placeholder="Write your question here…"
                                                            />
                                                        </label>
                                                    </div>
                                                    <label>Answer options *</label>
                                                    <p className="muted small">Select the circle beside the correct answer.</p>
                                                    {q.options.map((o: string, i: number) => (
                                                        <div className="admin-option" key={i}>
                                                            <input
                                                                aria-label={'Correct answer ' + 'ABCD'[i]}
                                                                type="radio"
                                                                name="correct"
                                                                checked={q.correct === i}
                                                                onChange={() => setQ({ ...q, correct: i })}
                                                            />
                                                            <span>{'ABCD'[i]}</span>
                                                            <input
                                                                required
                                                                aria-label={'Option ' + 'ABCD'[i]}
                                                                placeholder={'Option ' + 'ABCD'[i]}
                                                                value={o}
                                                                onChange={e =>
                                                                    setQ({
                                                                        ...q,
                                                                        options: q.options.map((x: string, n: number) => (n === i ? e.target.value : x))
                                                                    })
                                                                }
                                                            />
                                                            {q.correct === i && <Check size={17} color="#087e78" />}
                                                        </div>
                                                    ))}
                                                    <div className="form-grid">
                                                        <label>
                                                            Marks
                                                            <input
                                                                required
                                                                type="number"
                                                                min="1"
                                                                max="100"
                                                                value={q.marks}
                                                                onChange={e => setQ({ ...q, marks: Number(e.target.value) })}
                                                            />
                                                        </label>
                                                        <label>
                                                            Difficulty
                                                            <select
                                                                value={q.difficulty}
                                                                onChange={e => setQ({ ...q, difficulty: e.target.value })}
                                                            >
                                                                {['Easy', 'Medium', 'Hard'].map(s => (
                                                                    <option key={s}>{s}</option>
                                                                ))}
                                                            </select>
                                                        </label>
                                                        <label className="full">
                                                            Explanation (optional)
                                                            <textarea
                                                                value={q.explanation}
                                                                onChange={e => setQ({ ...q, explanation: e.target.value })}
                                                            />
                                                        </label>
                                                    </div>
                                                    <label className="check">
                                                        <input
                                                            type="checkbox"
                                                            checked={q.published}
                                                            onChange={e => setQ({ ...q, published: e.target.checked })}
                                                        />
                                                        Publish this question
                                                    </label>
                                                    <button className="primary wide" disabled={busy}>
                                                        Save question
                                                        <Check size={17} />
                                                    </button>
                                                    <p className="muted small">
                                                        Questions are locked once a round is open or any attempt exists.
                                                    </p>
                                                </form>
                                            </div>
                                        </>
                                    )}

                                    {tab === 'Registrations' && (
                                        <div className="card">
                                            <div className="row space">
                                                <h2>Student registrations</h2>
                                                <button
                                                    onClick={() =>
                                                        download(
                                                            'registrations.csv',
                                                            admin.registrations.map((r: any) => ({
                                                                id: r.id,
                                                                ...JSON.parse(r.data),
                                                                registeredAt: r.created
                                                            }))
                                                        )
                                                    }
                                                >
                                                    <Download size={16} />
                                                    Export CSV
                                                </button>
                                            </div>
                                            <div className="searchbox">
                                                <Search size={16} />
                                                <input
                                                    aria-label="Search registrations"
                                                    placeholder="Search student, school or registration ID…"
                                                    value={search}
                                                    onChange={e => setSearch(e.target.value)}
                                                />
                                            </div>
                                            <div className="table-scroll">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Registration</th>
                                                            <th>Student</th>
                                                            <th>School / Class</th>
                                                            <th>Student contact</th>
                                                            <th>Parent contact</th>
                                                            <th>Address</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {admin.registrations
                                                            .filter((r: any) =>
                                                                (r.id + r.data).toLowerCase().includes(search.toLowerCase())
                                                            )
                                                            .map((r: any) => {
                                                                const d = JSON.parse(r.data);
                                                                return (
                                                                    <tr key={r.id}>
                                                                        <td>{r.id}</td>
                                                                        <td>
                                                                            <b>{d.studentName}</b>
                                                                        </td>
                                                                        <td>
                                                                            {d.school}
                                                                            <br />
                                                                            {categoryFor(d)?.name}
                                                                            {' · '}
                                                                            {d.semester ? `Semester ${d.semester}, ${d.department}` : `Class ${d.class}`}
                                                                        </td>
                                                                        <td>
                                                                            {d.studentEmail}
                                                                            <br />
                                                                            {d.studentPhone}
                                                                        </td>
                                                                        <td>
                                                                            <b>{d.parentName}</b>
                                                                            <br />
                                                                            {d.parentEmail}
                                                                            <br />
                                                                            {d.parentPhone}
                                                                        </td>
                                                                        <td>
                                                                            {d.address}, {d.city}, {d.district}, {d.state} {d.pin}
                                                                            <br />
                                                                            {!d.sameAddress && 'Parent: ' + d.parentAddress}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                    </tbody>
                                                </table>
                                            </div>
                                            {!admin.registrations.length && (
                                                <Empty
                                                    title="No registrations yet."
                                                    text="Submitted registrations will appear here automatically."
                                                />
                                            )}
                                        </div>
                                    )}

                                    {['Live attempts', 'Results & rankings'].includes(tab) && (
                                        <div className="card">
                                            <div className="row space">
                                                <h2>{tab}</h2>
                                                <button
                                                    onClick={() =>
                                                        download(
                                                            'attempts.csv',
                                                            admin.attempts.map((a: any) => ({
                                                                id: a.id,
                                                                registrationId: admin.registrations.find((r: any) => r.userId === a.userId)?.id,
                                                                status: a.submitted ? 'Submitted' : 'In progress',
                                                                score: a.score,
                                                                started: new Date(a.started).toISOString(),
                                                                answers: JSON.parse(a.data).answers
                                                            }))
                                                        )
                                                    }
                                                >
                                                    <Download size={16} />
                                                    Export CSV
                                                </button>
                                            </div>
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Student</th>
                                                        <th>Status</th>
                                                        <th>Started</th>
                                                        <th>Score</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {[...admin.attempts]
                                                        .filter((a: any) => tab === 'Live attempts' || a.submitted)
                                                        .sort((a: any, b: any) => (b.score ?? -1) - (a.score ?? -1))
                                                        .map((a: any) => (
                                                            <tr key={a.id}>
                                                                <td>
                                                                    {JSON.parse(
                                                                        admin.registrations.find((r: any) => r.userId === a.userId)?.data || '{}'
                                                                    ).studentName || 'Participant'}
                                                                </td>
                                                                <td>
                                                                    <span className="badge">
                                                                        {a.submitted
                                                                            ? 'Submitted'
                                                                            : Date.now() > a.started + 3600000
                                                                                ? 'Time expired • awaiting finalisation'
                                                                                : 'In progress'}
                                                                    </span>
                                                                </td>
                                                                <td>{new Date(a.started).toLocaleString('en-IN')}</td>
                                                                <td>{a.score ?? '—'}</td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </table>
                                            {!admin.attempts.length && (
                                                <Empty
                                                    title="No attempts yet."
                                                    text="Attempts will appear as registered students start Round 1. Refresh for the latest status."
                                                />
                                            )}
                                        </div>
                                    )}

                                    {tab === 'Rounds & timing' && (
                                        <form
                                            className="card settings-card"
                                            onSubmit={e => {
                                                e.preventDefault();
                                                run(async () => {
                                                    await api('settings', { data: admin.settings });
                                                    await loadAdmin();
                                                    setNotice('Round settings saved.');
                                                });
                                            }}
                                        >
                                            <h2>Round 1 configuration</h2>
                                            <p>30 questions. 60 minutes. One attempt per account.</p>
                                            <label>
                                                Event date and time (IST)
                                                <input
                                                    type="datetime-local"
                                                    value={admin.settings.eventDate ? admin.settings.eventDate.slice(0, 16) : ''}
                                                    onChange={e =>
                                                        setAdmin({
                                                            ...admin,
                                                            settings: { ...admin.settings, eventDate: e.target.value }
                                                        })
                                                    }
                                                />
                                            </label>
                                            <p className="muted small">Enter the event time in India Standard Time.</p>
                                            <label className="check">
                                                <input
                                                    type="checkbox"
                                                    checked={admin.settings.roundOpen === 'true'}
                                                    onChange={e =>
                                                        setAdmin({
                                                            ...admin,
                                                            settings: { ...admin.settings, roundOpen: String(e.target.checked) }
                                                        })
                                                    }
                                                />
                                                Open Round 1 to registered participants
                                            </label>
                                            <p>
                                                Publish exactly 10 Mathematics, 10 Programming, 5 Analytical Thinking and 5 PCB Designing
                                                questions before opening the round.
                                            </p>
                                            <button className="primary" disabled={busy}>
                                                Save configuration
                                            </button>
                                        </form>
                                    )}

                                    {tab === 'Announcements' && (
                                        <form
                                            className="card settings-card"
                                            onSubmit={e => {
                                                e.preventDefault();
                                                run(async () => {
                                                    await api('settings', {
                                                        data: { announcement: admin.settings.announcement || '' }
                                                    });
                                                    setNotice('Announcement saved.');
                                                });
                                            }}
                                        >
                                            <h2>Event announcement</h2>
                                            <p>This notice appears on the homepage.</p>
                                            <textarea
                                                rows={5}
                                                value={admin.settings.announcement || ''}
                                                onChange={e =>
                                                    setAdmin({
                                                        ...admin,
                                                        settings: { ...admin.settings, announcement: e.target.value }
                                                    })
                                                }
                                            />
                                            <button className="primary" disabled={busy}>
                                                Save announcement
                                            </button>
                                        </form>
                                    )}

                                    {tab === 'Google Sheets' && (
                                        <div className="card settings-card">
                                            <div className="eyebrow">DATABASE → GOOGLE SHEETS</div>
                                            <h2>Keep your event records in sync.</h2>
                                            <p>
                                                The database is your primary store. Every registration, question change and submitted
                                                attempt enters a durable queue. Syncing uses record IDs to avoid duplicate rows.
                                            </p>
                                            <span className="badge">{admin.pending} updates waiting</span>
                                            {admin.sheetUrl && (
                                                <p>
                                                    <a className="text-button" href={admin.sheetUrl} target="_blank" rel="noreferrer">
                                                        Open event spreadsheet ↗
                                                    </a>
                                                </p>
                                            )}
                                            <ol className="setup-list">
                                                <li>
                                                    Open the event spreadsheet, then <b>Extensions → Apps Script</b>.
                                                </li>
                                                <li>
                                                    Paste the script below. It contains a private signing token; keep it within the organiser
                                                    account.
                                                </li>
                                                <li>
                                                    Select <b>Deploy → New deployment → Web app</b>. Execute as yourself and allow anyone to
                                                    call it. The script verifies the signing token on every request.
                                                </li>
                                                <li>
                                                    Paste the deployed <b>/exec</b> URL below and save. Use “Sync pending records” to verify the
                                                    connection.
                                                </li>
                                            </ol>
                                            <details className="import-help">
                                                <summary>Show Google Sheets bridge script</summary>
                                                <textarea aria-label="Google Apps Script" className="script" readOnly value={admin.script} />
                                                <button
                                                    onClick={() =>
                                                        navigator.clipboard
                                                            .writeText(admin.script)
                                                            .then(() => setNotice('Script copied.'))
                                                            .catch(() => setError('Select and copy the script manually.'))
                                                    }
                                                >
                                                    Copy script
                                                </button>
                                            </details>
                                            <form
                                                onSubmit={e => {
                                                    e.preventDefault();
                                                    run(async () => {
                                                        await api('settings', {
                                                            data: { sheetsWebhook: admin.settings.sheetsWebhook || '' }
                                                        });
                                                        await loadAdmin();
                                                        setNotice('Endpoint saved. Run a sync to verify it.');
                                                    });
                                                }}
                                            >
                                                <label>
                                                    Google Apps Script web app URL
                                                    <input
                                                        type="url"
                                                        placeholder="https://script.google.com/macros/s/…/exec"
                                                        value={admin.settings.sheetsWebhook || ''}
                                                        onChange={e =>
                                                            setAdmin({
                                                                ...admin,
                                                                settings: { ...admin.settings, sheetsWebhook: e.target.value }
                                                            })
                                                        }
                                                    />
                                                </label>
                                                <button className="primary" disabled={busy}>
                                                    Save connection
                                                </button>
                                            </form>
                                            <button
                                                className="outline-crimson"
                                                disabled={busy || !admin.settings.sheetsWebhook}
                                                onClick={() =>
                                                    run(async () => {
                                                        const r = await api('sync');
                                                        await loadAdmin();
                                                        setNotice(
                                                            r.configured
                                                                ? `${r.synced} records confirmed in Google Sheets.`
                                                                : 'Configure the Sheets connection first.'
                                                        );
                                                    })
                                                }
                                            >
                                                <RefreshCw size={17} />
                                                Sync pending records
                                            </button>
                                            <p className="muted small">
                                                New submissions try to sync automatically. Failed updates remain queued; retry here. Setup
                                                requires the spreadsheet owner to authorise the Apps Script deployment.
                                            </p>
                                        </div>
                                    )}
                                </>
                            )}
                        </main>
                    </div>
                ))}

            <footer>
                <span>{page === 'quiz' ? 'Round 1 assessment' : 'TECHNOVA 2K26'}</span>
                <span>
                    {page === 'quiz' ? (
                        'Review your answers before final submission.'
                    ) : (
                        <>
                            Built for the next generation of innovators.{' '}
                            <a className="footer-mail" href={`mailto:${SUPPORT_EMAIL}`}>
                                {SUPPORT_EMAIL}
                            </a>
                        </>
                    )}
                </span>
                <nav className="policy-footer-links" aria-label="Policies"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/cookies">Cookies</a><a href="/contact">Contact</a></nav>
                <button onClick={() => go('admin')}>Organiser login</button>
            </footer>
        </div>
    );
}

function FormSection({ n, title, children }: any) {
    return (
        <section className="form-section">
            <h2>
                <span>{n}</span>
                {title}
            </h2>
            <div className="form-grid">{children}</div>
        </section>
    );
}

function Field({
    name,
    id,
    type = 'text',
    reg,
    set,
    full = false,
    error,
}: any) {
    const placeholders: any = {
        studentName: 'As per school records',
        school: 'Enter your school name',
        studentEmail: 'student@example.com',
        parentName: 'Enter full name',
        parentEmail: 'parent@example.com',
        address: 'Enter house / flat, street and locality',
        city: 'Enter city or town',
        district: 'Enter district',
        pin: '6-digit PIN code'
    };

    const input =
        id === 'state' ? (
            <select
                required
                id={id}
                name={id}
                value={reg[id] || 'Kerala'}
                onChange={e => set({ ...reg, [id]: e.target.value })}
            >
                {['Kerala', 'Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'Delhi', 'Other'].map(
                    v => (
                        <option key={v}>{v}</option>
                    )
                )}
            </select>
        ) : (
            <input
                required
                id={id}
                name={id}
                type={type}
                value={reg[id] || ''}
                maxLength={id === 'parentAddress' ? 1500 : 500}
                pattern={type === 'tel' ? '[6-9][0-9]{9}' : id === 'pin' ? '[0-9]{6}' : undefined}
                placeholder={type === 'tel' ? '10-digit mobile number' : placeholders[id] || `Enter ${name.toLowerCase()}`}
                onChange={e => set({ ...reg, [id]: e.target.value })}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
            />
        );

    const control =
        type === 'tel' ? (
            <span className={'phone-field' + (error ? ' has-error' : '')}>
                <b>+91</b>
                {input}
            </span>
        ) : (
            input
        );

    const errorNode = error ? (
        <span className="field-error" id={`${id}-error`} role="alert">
            {error}
        </span>
    ) : null;

    return (
        <label className={full ? 'full' : ''}>
            {name} *
            {control}
            {errorNode}
        </label>
    );
}

function Empty({ title, text }: any) {
    return (
        <div className="empty">
            <BookOpen size={30} />
            <h3>{title}</h3>
            <p>{text}</p>
        </div>
    );
}
