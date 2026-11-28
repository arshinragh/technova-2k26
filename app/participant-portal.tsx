'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { QRCodeCanvas } from '../vendor/qrcode-react/index.js';
import { ArrowRight, Download, Mail, Printer, Ticket, LockKeyhole, Sparkles } from 'lucide-react';
import { categoryFor, rounds } from '../lib/event-program';
import { ROUND_ONE_DATE, roundOneSlot } from '../lib/round-one-slots';

type Registration = {
    id: string;
    data: { studentName: string; school: string; category?: string; class?: string; semester?: string; department?: string; roundOneSlot?: string };
};
type Standing = { participant: string; score: number; own: boolean; rank: number };
type PortalData = { leaderboard: Standing[]; roundOneSubmitted: boolean; ideathon: { qualified: boolean; open: boolean; opensAt?: string; rank: number | null; cutoff: number } };

type Props = {
    registration?: Registration;
    busy: boolean;
    roundOpen: boolean;
    supportEmail: string;
    getStandings: () => Promise<PortalData>;
    onLogin: (id: string, code: string) => void;
    onLogout: () => void;
    onRegister: () => void;
    onQuiz: () => void;
    getIdeathon: () => Promise<PortalData>;
};

async function getSlots(): Promise<{slots:Array<{id:string;label:string;remaining:number}>;selected:string|null}> {
    const response = await fetch('/api/data?view=roundOneSlots');
    if (!response.ok) throw new Error('Slots could not be loaded.');
    return response.json();
}
async function bookSlot(slot: string): Promise<{slot:string}> {
    const response = await fetch('/api/data', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'bookRoundOneSlot',slot})});
    const result = await response.json() as {slot:string;error?:string};
    if (!response.ok) throw new Error(result.error || 'Could not book this slot.');
    return result;
}
export default function ParticipantPortal(props: Props) {
    const { registration, busy, roundOpen, supportEmail, getStandings } = props;
    const [results, setResults] = useState<PortalData>();
    const [error, setError] = useState('');
    const [showTicket, setShowTicket] = useState(false);
    const ticketQR = useRef<HTMLCanvasElement>(null);
    const [ticketError, setTicketError] = useState('');
    const [slotInfo, setSlotInfo] = useState<{slots:Array<{id:string;label:string;remaining:number}>;selected:string|null}>();
    const [slotChoice, setSlotChoice] = useState('');
    const [slotBusy, setSlotBusy] = useState(false);
    const [slotError, setSlotError] = useState('');
    const [showIdeathon, setShowIdeathon] = useState(false);
    const [ideathonError, setIdeathonError] = useState('');

    useEffect(() => {
        if (!registration?.id) return;
        let current = true;
        getSlots().then(data => { if (current) setSlotInfo(data); }).catch(() => { if (current) setSlotError('Slots could not be loaded. Refresh the page to try again.'); });
        getStandings().then(data => {
            if (current) setResults(data);
        }).catch(() => {
            if (current) setError('Leaderboard could not be loaded. Open the dashboard again to retry.');
        });
        return () => { current = false; };
    }, [registration?.id, getStandings]);

    function login(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        props.onLogin(String(form.get('email')), String(form.get('password')));
    }

    if (!registration) {
        return (
            <main className="participant-portal">
                <form className="participant-login card" onSubmit={login}>
                    <h1>Participant login</h1>
                    <p>Enter the email address and password you used when registering.</p>
                    <label>Email address<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
                    <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
                    <button className="primary" disabled={busy}>Log in <ArrowRight size={17} /></button>
                    <button type="button" onClick={props.onRegister}>Register for TECHNOVA</button>
                </form>
            </main>
        );
    }

    const { id, data } = registration;
    const category = categoryFor(data);
    const selectedSlot = roundOneSlot(slotInfo?.selected ?? data.roundOneSlot);
    const academic = data.semester ? `Semester ${data.semester} · ${data.department}` : `Class ${data.class}`;
    const dates = [category?.round1 ?? 'To be announced', category?.round2 ?? 'To be announced', 'March 2027'];

    async function downloadTicket() {
        try {
            const qr = ticketQR.current;
            if (!qr) throw new Error('QR code is not ready');
            const canvas = document.createElement('canvas');
            canvas.width = 1600; canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas unavailable');
            const gradient = ctx.createLinearGradient(0, 0, 1150, 900);
            gradient.addColorStop(0, '#370714'); gradient.addColorStop(.55, '#800d20'); gradient.addColorStop(1, '#b42629');
            ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1600, 900);
            ctx.fillStyle = '#f9e9d4'; ctx.fillRect(1170, 0, 430, 900);
            ctx.strokeStyle = '#d8a077'; ctx.setLineDash([12, 12]); ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(1170, 35); ctx.lineTo(1170, 865); ctx.stroke(); ctx.setLineDash([]);
            const text = (value: string, x: number, y: number, font: string, color: string, width?: number) => {
                ctx.font = font; ctx.fillStyle = color; ctx.fillText(value, x, y, width);
            };
            text('UKF COLLEGE OF ENGINEERING & TECHNOLOGY', 72, 85, '700 21px Arial', '#f7c29d', 1020);
            text('TECHNOVA', 68, 205, '900 98px Arial', '#fff8ef', 1040);
            text('2K26', 70, 300, '900 92px Arial', '#ffbd73');
            text('LEARN  /  BUILD  /  LEVEL UP', 76, 358, '700 22px Arial', '#ffd4b2');
            ctx.fillStyle = '#ffbb72'; ctx.fillRect(76, 402, 65, 4);
            text('ROUND 1 QUIZ BOARDING PASS', 76, 458, '700 23px Arial', '#ffcfac');
            const field = (label: string, value: string, x: number, y: number, width: number) => {
                text(label, x, y, '700 18px Arial', '#f4bca6');
                text(value || '—', x, y + 43, '700 30px Arial', '#ffffff', width);
            };
            field('PARTICIPANT', data.studentName, 76, 530, 970);
            field('INSTITUTION', data.school, 76, 632, 970);
            field('CATEGORY', `${category?.name ?? 'Participant'} · ${academic}`, 76, 734, 970);
            text('Your quiz starts during the time slot shown on this pass.', 76, 840, '20px Arial', '#ffe3d3', 1000);
            text('ROUND 01', 1220, 100, '700 22px Arial', '#98162a');
            text('DEBUGGING QUIZ', 1220, 145, '900 35px Arial', '#4c101b', 340);
            text('04 JAN 2027', 1220, 185, '700 23px Arial', '#9c3c3a');
            ctx.fillStyle = '#ffffff'; ctx.fillRect(1230, 240, 310, 310);
            ctx.imageSmoothingEnabled = false; ctx.drawImage(qr, 1245, 255, 280, 280); ctx.imageSmoothingEnabled = true;
            text(selectedSlot?.label ?? '', 1220, 590, '700 18px Arial', '#98162a', 340);
            text('REGISTRATION ID', 1220, 635, '700 18px Arial', '#9c3c3a');
            text(id, 1220, 675, '700 25px monospace', '#4c101b', 340);
            text('Present this pass for Round 1', 1220, 740, '19px Arial', '#733e3e', 340);
            text('TECHNOVAUKFCET.IN', 1220, 840, '700 18px Arial', '#98162a', 340);
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .94));
            if (!blob) throw new Error('JPEG creation failed');
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a'); link.href = url; link.download = `technova-ticket-${id.replace(/[^a-zA-Z0-9_-]/g, '')}.jpg`;
            document.body.appendChild(link); link.click(); link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 10000);
            setTicketError('');
        } catch { setTicketError('The ticket could not be downloaded. Please try again or use Print.'); }
    }


    if (showIdeathon) return (
        <main className="participant-portal">
            <section className="card ideathon-page" aria-labelledby="ideathon-title">
                <div className="ideathon-eyebrow"><Sparkles size={17} /> ROUND 2 · IDEATHON</div>
                <h2 id="ideathon-title">Turn your idea into impact.</h2>
                <p>You have qualified for the Ideathon. Develop a clear idea, explain the problem it solves, and prepare to present your approach to the organisers.</p>
                <p>Round instructions and submission details will be shared by the organisers.</p>
                <button onClick={() => setShowIdeathon(false)}>Back to dashboard</button>
            </section>
            <section className="card"><h2>Category leaderboard</h2><p>Top 10,000 qualify, including ties at the cutoff.</p>
                <table><thead><tr><th>Rank</th><th>Participant</th><th>Score</th></tr></thead><tbody>{results?.leaderboard.map((entry,index)=><tr key={index}><td>{entry.rank}</td><td>{entry.own ? 'You' : entry.participant}</td><td>{entry.score}</td></tr>)}</tbody></table>
            </section>
        </main>
    );

    return (
        <main className="participant-portal">
            <header className="participant-header">
                <div><p>TECHNOVA 2K26 · {category?.name ?? 'Participant'}</p><h1>{data.studentName}</h1><p>{academic} · {data.school}</p></div>
                <div className="participant-actions">
                    <button className="primary" disabled={!selectedSlot} onClick={() => setShowTicket(visible => !visible)}><Ticket size={18} />{showTicket ? 'Hide ticket' : 'View quiz ticket'}</button>
                    <button onClick={props.onLogout} disabled={busy}>Sign out</button>
                </div>
            </header>

            <section className="card slot-card" aria-labelledby="slot-heading">
                <div><p className="slot-eyebrow">ROUND 01 · DEBUGGING QUIZ</p><h2 id="slot-heading">Choose your quiz slot</h2><p>4 January 2027 · India Standard Time · 5,000 participants per slot</p></div>
                {selectedSlot ? <div className="slot-confirmed"><strong>Booking confirmed</strong><span>{ROUND_ONE_DATE} · {selectedSlot.label}</span><button type="button" className="primary" onClick={() => setShowTicket(true)}>View boarding pass</button><small>Contact the organisers if you need to change your slot.</small></div> : !slotInfo ? <p>Loading available slots…</p> : <form onSubmit={async event => {event.preventDefault(); if(!slotChoice) return; setSlotBusy(true); setSlotError(''); try {const result=await bookSlot(slotChoice); setSlotInfo({...slotInfo,selected:result.slot}); setShowTicket(true);} catch (error) {setSlotError(error instanceof Error ? error.message : 'Could not book this slot.'); try {setSlotInfo(await getSlots());} catch {}} finally {setSlotBusy(false);}}}>
                    <div className="slot-grid">{slotInfo.slots.map(slot => <label key={slot.id} className={`slot-option ${slotChoice===slot.id ? 'selected' : ''}`}><input type="radio" name="quiz-slot" value={slot.id} checked={slotChoice===slot.id} onChange={() => setSlotChoice(slot.id)} disabled={slot.remaining===0 || slotBusy} /><span><strong>{slot.label.replace(' IST','')}</strong><small>{slot.remaining ? `${slot.remaining.toLocaleString('en-IN')} places available` : 'Full'}</small></span></label>)}</div>
                    <button className="primary" type="submit" disabled={!slotChoice || slotBusy}>{slotBusy ? 'Booking…' : 'Confirm slot and generate ticket'}</button><p className="slot-footnote">Your booking is final. Contact the organisers if you need a change.</p>
                </form>}
                {slotError && <p role="alert">{slotError}</p>}
            </section>

            {showTicket && selectedSlot && (
                <section className="participant-ticket-area" aria-label="Round 1 quiz boarding pass">
                    <div className="participant-ticket">
                        <div className="participant-ticket-main">
                            <div className="ticket-brand">UKF COLLEGE OF ENGINEERING &amp; TECHNOLOGY <span>PARTICIPANT PASS</span></div>
                            <div className="ticket-title"><h2>TECHNOVA</h2><div>2K26</div></div>
                            <p className="ticket-tagline">LEARN / BUILD / LEVEL UP</p>
                            <div className="ticket-rule" />
                            <p className="ticket-type">ROUND 1 QUIZ BOARDING PASS</p>
                            <dl><div><dt>PARTICIPANT</dt><dd>{data.studentName}</dd></div><div><dt>INSTITUTION</dt><dd>{data.school}</dd></div><div><dt>CATEGORY</dt><dd>{category?.name ?? 'Participant'} · {academic}</dd></div></dl>
                            <small className="ticket-notice">Your quiz starts during the time slot shown on this pass.</small>
                        </div>
                        <div className="participant-ticket-stub">
                            <p className="ticket-round">ROUND 01</p><strong className="ticket-event">DEBUGGING QUIZ</strong><p className="ticket-date">04 JANUARY 2027</p>
                            <div className="ticket-qr"><QRCodeCanvas ref={ticketQR} value={`TECHNOVA 2K26 | Registration ID: ${id}`} size={220} level="M" marginSize={4} aria-label={`QR code for registration ID ${id}`} /></div>
                            <p className="ticket-slot">{selectedSlot.label}</p>
                            <p className="ticket-id-label">REGISTRATION ID</p><code>{id}</code>
                            <small>Present this pass for Round 1</small><strong className="ticket-url">technovaukfcet.in</strong>
                        </div>
                    </div>
                    <div className="ticket-actions"><button className="primary" onClick={downloadTicket}><Download size={17} /> Download JPEG</button><button onClick={() => window.print()}><Printer size={17} /> Print or save as PDF</button></div>
                    {ticketError && <p role="alert">{ticketError}</p>}
                </section>
            )}


            <section className="card participant-access">
                <h2>Registration and access</h2>
                <p>Registration ID <strong>{id}</strong></p>
                <p>Use your registered email and password to sign in.</p>
            </section>

            <section className="participant-rounds" aria-labelledby="participant-rounds-title">
                <h2 id="participant-rounds-title">Rounds and challenges</h2>
                <ol>{rounds.map((round, index) => (
                    <li className="card" key={round.name}>
                        <small>Round {index + 1} · {dates[index]}</small>
                        <h3>{round.name}</h3><p>{round.description}</p>
                        {index === 0 && (results?.roundOneSubmitted ? <strong>Submitted</strong> : roundOpen
                            ? <button className="primary" onClick={props.onQuiz}>Open debugging quiz <ArrowRight size={16} /></button>
                            : <strong>Awaiting opening</strong>)}
                        {index === 1 && <div className="ideathon-gate">{results?.ideathon?.open ? <button className="primary" onClick={async () => { try { await props.getIdeathon(); setIdeathonError(''); setShowIdeathon(true); } catch { setIdeathonError('Ideathon is currently locked.'); } }}>Open Ideathon <ArrowRight size={16} /></button> : <p><LockKeyhole size={15} /> Locked until your category date. The top 10,000 in your category, including cutoff ties, qualify.</p>}{ideathonError && <p role="alert">{ideathonError}</p>}</div>}
                    </li>
                ))}</ol>
            </section>

            <div className="participant-details">
                <section className="card">
                    <h2>Round 1 leaderboard</h2>
                    <p>{category?.name ?? 'Your category'} · Submitted scores. Rankings can change as results are submitted. Ties at rank 10,000 qualify.</p>
                    {error ? <p role="alert">{error}</p> : !results ? <p>Loading scores…</p> : results.leaderboard.length === 0 ? <p>No scores yet.</p> :
                        <table><thead><tr><th scope="col">Rank</th><th scope="col">Participant</th><th scope="col">Score</th></tr></thead>
                            <tbody>{results.leaderboard.map(({ participant, score, own, rank }, index) => (
                                <tr key={index}><td>{rank}</td><td>{own ? 'You' : participant}</td><td>{score}</td></tr>
                            ))}</tbody>
                        </table>}
                </section>
                <section className="card">
                    <h2>Contact the organisers</h2>
                    <p>UKF College of Engineering &amp; Technology</p>
                    <a href={`mailto:${supportEmail}`}><Mail size={16} /> {supportEmail}</a>
                </section>
            </div>
        </main>
    );
}
