import { env } from '@/lib/runtime-env';
import { tooManyPosts } from '@/lib/post-rate-limit';
import { getEventUser } from '../../event-auth';
import { registrations, questions, attempts, settings, syncQueue, getDb } from '../../../db/active-db';
import { debuggingQuestions } from '../../../lib/debug-questions';
import { isIdeathonOpen } from '../../../lib/ideathon-policy';
import { normalizeEmail, savePasswordRegistration, authenticate } from '../../../lib/password-auth';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { ROUND_ONE_SLOTS, SLOT_CAPACITY, roundOneSlot } from '../../../lib/round-one-slots';
import { categoryFor, semesters } from '../../../lib/event-program';
import { accessHash, createAccessCode, participantCookie, participantFromCookie, registrationData, sessionExpiry } from '../../../lib/participant-session';
export const dynamic='force-dynamic';
const PUBLIC_CACHE_MS=15_000;
const PUBLIC_CACHE_CONTROL='public, s-maxage=15, stale-while-revalidate=30';
let publicSummaryCache: { expiresAt:number; body:any } | undefined;
const cachedJson=(body:any)=>Response.json(body,{status:200,headers:{'Cache-Control':PUBLIC_CACHE_CONTROL}});
const subjects=['Mathematics','Programming','Analytical Thinking','PCB Designing'];
const limits=[10,10,5,5];
const json=(v:any,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
function fail(message: string): never { throw new Error(message); }
const safeAttempt=(a:any)=>({...a,data:JSON.stringify({answers:JSON.parse(a.data).answers,review:JSON.parse(a.data).review})});
async function config(){const rows=await getDb().select().from(settings);return Object.fromEntries(rows.map(x=>[x.key,x.value]));}
function isAdmin(u:any){return !!u?.email&&((env as any).ADMIN_EMAILS||'').split(',').map((x:string)=>x.trim().toLowerCase()).filter(Boolean).includes(u.email.toLowerCase());}
function visitorId(req:Request){const id=String(req.headers.get('x-technova-visitor')||'').trim();return /^[A-Za-z0-9_-]{8,80}$/.test(id)?id:'';}
async function getViewer(req:Request, allowVisitor=false){const user=await getEventUser();if(user&&isAdmin(user))return user;
const participant = await participantFromCookie(req);
if (participant) return {userId:participant.userId,displayName:'Participant',email:'',fullName:null};
if(user)return user;if(!allowVisitor)return null;const id=visitorId(req);if(!id)return null;return {userId:'visitor-'+id,displayName:'Event visitor',email:'',fullName:null};}
async function queue(type:string,id:string,data:any){await getDb().insert(syncQueue).values({id:crypto.randomUUID(),payload:JSON.stringify({type,id,data}),created:new Date().toISOString()});}
function isSheetsEndpoint(value: string) {
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(value);
}
async function sync(queueId?: string){const c=await config();const endpoint=c.sheetsWebhook || (env as any).SHEETS_WEBHOOK_URL;
const token=(env as any).SHEETS_SYNC_TOKEN;
if(!endpoint || !token)return {configured:false,synced:0};
if(!isSheetsEndpoint(endpoint))fail('Invalid Google Sheets endpoint.');const pending=await getDb().select().from(syncQueue).where(and(eq(syncQueue.synced,0),queueId ? eq(syncQueue.id,queueId) : undefined)).orderBy(syncQueue.created).limit(50);let count=0;for(const row of pending){const r=await fetch(endpoint,{signal:AbortSignal.timeout(5000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...JSON.parse(row.payload),token})});const b=await r.json() as any;if(!r.ok||!b.ok)throw new Error('Google Sheets did not confirm this sync. Records remain safely queued.');await getDb().update(syncQueue).set({synced:1}).where(eq(syncQueue.id,row.id));count++;}return {configured:true,synced:count};}
export async function GET(req:Request){try{const action=new URL(req.url).searchParams.get('view');const hasCookie=!!String(req.headers.get('cookie')||'').trim();const hasVisitor=!!String(req.headers.get('x-technova-visitor')||'').trim();const hasHostedUser=!!req.headers.get('oai-authenticated-user-id');const isPublicSummary=!action&&!hasCookie&&!hasVisitor&&!hasHostedUser;if(isPublicSummary&&publicSummaryCache&&publicSummaryCache.expiresAt>Date.now())return cachedJson(publicSummaryCache.body);const u=await getViewer(req);const db=getDb(),c=await config();const [{total}]=await db.select({total:count()}).from(registrations);const mine=u?(await db.select().from(registrations).where(eq(registrations.userId,u.userId)))[0]:null;
if(action==='admin'){if(!isAdmin(u))return json({error:'Administrator access required.'},403);return json({registrations:(await db.select().from(registrations)).map(row => ({...row,data:JSON.stringify(registrationData(row))})),questions:await db.select().from(questions),attempts:await db.select().from(attempts),settings:{...c,sheetsWebhook:c.sheetsWebhook || (env as any).SHEETS_WEBHOOK_URL || ''},pending:(await db.select().from(syncQueue).where(eq(syncQueue.synced,0))).length,sheetUrl:(env as any).SHEET_URL||'',script:script((env as any).SHEETS_SYNC_TOKEN||'')});}
if (action === 'roundOneSlots') {
    if (!mine) return json({error:'Participant login required.'},401);
    const booked = await (db as any).execute(sql`select data::jsonb->>'roundOneSlot' as slot, count(*)::integer as count from registrations where data::jsonb ? 'roundOneSlot' group by 1`);
    const rows = Array.from(booked as any) as Array<{slot:string;count:number}>;
    return json({slots:ROUND_ONE_SLOTS.map(slot=>({...slot,remaining:Math.max(0,SLOT_CAPACITY-Number(rows.find(row=>row.slot===slot.id)?.count ?? 0))})),selected:registrationData(mine).roundOneSlot ?? null});
}
if (action === 'participant') {
    if (!mine) return json({error:'Participant login required.'}, 401);
    const data = registrationData(mine);
    const category = categoryFor(data);
    const pending = await db.select({id:attempts.id, data:attempts.data, started:attempts.started, registrationId:registrations.id, registrationData:registrations.data})
        .from(attempts).innerJoin(registrations,eq(attempts.userId,registrations.userId)).where(eq(attempts.submitted,0));
    const pendingInCategory = pending.filter(row => categoryFor(JSON.parse(row.registrationData))?.id === category?.id);
    for (const row of pendingInCategory) {
        if (Date.now() < row.started + 3600000) continue;
        const saved = JSON.parse(row.data);
        const score = saved.questions.reduce((n:number,q:any) => n + (saved.answers[q.id] === q.correct ? q.marks : 0),0);
        const updated = await db.update(attempts).set({submitted:1, score}).where(and(eq(attempts.id,row.id),eq(attempts.submitted,0),eq(attempts.data,row.data))).returning({id:attempts.id});
        if(updated.length) await queue('Attempts',row.id,{registrationId:row.registrationId,status:'Submitted',started:new Date(row.started).toISOString(),submitted:new Date().toISOString(),score,answers:saved.answers,review:saved.review,questions:saved.questions.map((q:any)=>({id:q.id,subject:q.subject,text:q.text}))});
    }
    const remaining = await db.select({data:registrations.data}).from(attempts).innerJoin(registrations,eq(attempts.userId,registrations.userId)).where(eq(attempts.submitted,0));
    const resultsPending = remaining.some(row => categoryFor(JSON.parse(row.data))?.id === category?.id);
    const entries = await db.select({id:registrations.id,data:registrations.data,score:attempts.score})
        .from(attempts).innerJoin(registrations,eq(attempts.userId,registrations.userId))
        .where(eq(attempts.submitted,1)).orderBy(desc(attempts.score),registrations.id);
    const ranked = entries.filter(row => categoryFor(JSON.parse(row.data))?.id === category?.id);
    let rank = 0;
    const leaderboard = ranked.map((row, index) => {
        if (index === 0 || row.score !== ranked[index - 1].score) rank = index + 1;
        return {participant:'Entry ' + row.id.slice(-4),score:row.score,own:row.id===mine.id,rank};
    });
    const own = leaderboard.find(row => row.own);
    const opens: Record<string,string> = {senior:'2027-01-14T00:00:00+05:30',secondary:'2027-01-15T00:00:00+05:30',junior:'2027-01-15T00:00:00+05:30',engineering:'2027-02-06T00:00:00+05:30'};
    const opensAt = category ? opens[category.id] : undefined;
    const qualified = Boolean(own && own.rank <= 10000);
    const ideathonOpen = isIdeathonOpen(own?.rank ?? null, opensAt, resultsPending, Date.now());
    if (new URL(req.url).searchParams.get('ideathon') === '1' && !ideathonOpen) return json({error:'Ideathon is locked until your category date and qualification.'},403);
    return json({leaderboard, roundOneSubmitted:Boolean(own), ideathon:{qualified,open:ideathonOpen,opensAt,resultsPending,rank:own?.rank ?? null, cutoff:10000}});
}
const body={user:u?{email:u.email,name:u.displayName}:null,admin:isAdmin(u),registration:mine?{...mine,data:registrationData(mine)}:null,count:total,eventDate:c.eventDate||null,roundOpen:c.roundOpen==='true',registrationTemporaryUntil:c.registrationTemporaryUntil||null,announcement:c.announcement||''};if(isPublicSummary&&!u){publicSummaryCache={expiresAt:Date.now()+PUBLIC_CACHE_MS,body};return cachedJson(body);}return json(body);}catch(e:any){console.error('Database request failed', {name:e?.name, code:e?.code, causeName:e?.cause?.name, causeCode:e?.cause?.code});return json({error:'The service is temporarily unavailable. Please try again.'},500)}}
export async function POST(req:Request){const limited=await tooManyPosts(req);if(limited)return limited;try{const origin=req.headers.get('origin');const host=req.headers.get('x-forwarded-host')||req.headers.get('host')||'';const allowedOrigins=[new URL(req.url).origin,...(host?[`http://${host}`,`https://${host}`]:[])];if(!origin||!allowedOrigins.includes(origin))return json({error:'Invalid request origin.'},403);const raw=await req.text();if(raw.length>100000)fail('Request is too large.');const b=JSON.parse(raw) as any;
if (b.action === 'register' && b.company_website != null && (typeof b.company_website !== 'string' || b.company_website.trim() !== '')) return json({error:'Registration could not be completed.'},400);
const db=getDb();
if (b.action === 'participantLogin') {
    const email = normalizeEmail(typeof b.email === 'string' ? b.email : '');
    const password = typeof b.password === 'string' && b.password.length <= 128 ? b.password : '';
    if (!email || !password) return json({error:'Incorrect email or password.'},401);
    const id = await authenticate(email, password);
    if (!id) return json({error:'Incorrect email or password, or too many attempts. Please try again later.'},401);
    const row = (await db.select().from(registrations).where(eq(registrations.id,id)))[0];
    if (!row) return json({error:'Incorrect email or password.'},401);
    const code = createAccessCode();
    const hash = await accessHash(code);
    const expiresAt = sessionExpiry();
    await db.update(registrations).set({data:sql`jsonb_set(jsonb_set(${registrations.data}::jsonb, '{participantAccessHash}', to_jsonb(${hash}::text)), '{participantAccessExpiresAt}', to_jsonb(${expiresAt}::bigint))::text`}).where(eq(registrations.id,id));
    const response = json({signedIn:true});
    response.headers.set('Set-Cookie', participantCookie(req, id, code));
    return response;
}
if (b.action === 'participantLogout') {
    const session = await participantFromCookie(req);
    if (session) {
        const previousHash = JSON.parse(session.data).participantAccessHash;
        await db.update(registrations)
            .set({data:sql`(${registrations.data}::jsonb - 'participantAccessHash' - 'participantAccessExpiresAt')::text`})
            .where(and(eq(registrations.id,session.id),sql`${registrations.data}::jsonb->>'participantAccessHash' = ${previousHash}`));
    }
    const response = json({signedOut:true});
    response.headers.set('Set-Cookie', participantCookie(req));
    return response;
}
const u=await getViewer(req,b.action==='register');if(!u)return json({error:'Please refresh the page and try again.'},401);
const admin=isAdmin(u);
if (b.action === 'bookRoundOneSlot') {
    const slot = typeof b.slot === 'string' ? roundOneSlot(b.slot) : undefined;
    if (!slot) return json({error:'Please choose an available slot.'},400);
    const booking = await db.transaction(async tx => {
        await (tx as any).execute(sql`select pg_advisory_xact_lock(1730202701)`);
        const rows = await tx.select().from(registrations).where(eq(registrations.userId,u.userId));
        const registration = rows[0];
        if (!registration) return {error:'Participant login required.',status:401};
        const current = registrationData(registration).roundOneSlot;
        if (current) return current === slot.id ? {slot:current} : {error:'A slot has already been booked. Contact the organisers to change it.',status:409};
        const [taken] = await tx.select({total:count()}).from(registrations).where(sql`${registrations.data}::jsonb->>'roundOneSlot' = ${slot.id}`);
        if (Number(taken.total) >= SLOT_CAPACITY) return {error:'This slot is full. Please choose another.',status:409};
        await tx.update(registrations).set({data:sql`jsonb_set(${registrations.data}::jsonb, '{roundOneSlot}', to_jsonb(${slot.id}::text))::text`}).where(eq(registrations.id,registration.id));
        return {slot:slot.id};
    });
    if ('error' in booking) return json({error:booking.error},booking.status);
    return json(booking);
}

if(b.action==='register'){const password=typeof b.password==='string'?b.password:'';if(password.length<8||password.length>128)return json({error:'Choose a password between 8 and 128 characters.'},400);const now=Date.now();const currentConfig=await config();const temporaryUntil=Date.parse(currentConfig.registrationTemporaryUntil||'');const temporaryOpen=Number.isFinite(temporaryUntil)&&now<temporaryUntil;if(!temporaryOpen&&(now<Date.parse('2026-11-24T00:00:00+05:30') || now>=Date.parse('2027-01-01T00:00:00+05:30')))return json({error:now<Date.parse('2026-11-24T00:00:00+05:30')?'Registration opens on 24 November 2026.':'Registration closed on 31 December 2026.'},403);const allowed=['studentName','category','semester','department','class','school','studentEmail','studentPhone','parentName','relationship','parentPhone','address','city','district','state','pin','sameAddress','parentAddress','confirm','consent'];const d:any=Object.fromEntries(Object.entries(b.data||{}).filter(([k])=>allowed.includes(k)));for(const k of ['studentName','school','studentEmail','studentPhone','address','city','district','state','pin'])if(typeof d[k]!=='string'||!d[k].trim()||d[k].length>500)fail('Please complete all required fields.');const category=categoryFor(d);if(!category)fail('Select an event category.');d.category=category.id;
if(category.id==='engineering'){delete d.parentName;delete d.relationship;delete d.parentPhone;delete d.parentAddress;delete d.sameAddress;delete d.consent;
    if(!semesters.includes(d.semester)||typeof d.department!=='string'||!d.department.trim()||d.department.length>150)fail('Enter your semester and department.');
    d.department=d.department.trim();
    delete d.class;
}else{
    if(typeof d.sameAddress!=='boolean')fail('Please confirm the parent address.');for(const k of ['parentName','relationship','parentPhone'])if(typeof d[k]!=='string'||!d[k].trim()||d[k].length>500)fail('Please complete all required parent details.');
    if(!category.classes.includes(d.class))fail('Choose a class within your category.');
    delete d.semester;delete d.department;
}for(const k of ['studentEmail'])if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d[k]))fail('Enter valid email addresses.');for(const k of category.id==='engineering'?['studentPhone']:['studentPhone','parentPhone'])if(!/^[6-9]\d{9}$/.test(d[k]))fail('Enter valid 10-digit Indian mobile numbers.');if(category.id!=='engineering'&&d.studentPhone===d.parentPhone)fail('Parent and student phone numbers cannot be the same.');if(!/^\d{6}$/.test(d.pin))fail('Enter a 6-digit PIN code.');if(category.id!=='engineering'&&!d.sameAddress&&(!d.parentAddress||d.parentAddress.length>1500))fail('Enter the parent address.');if(d.confirm!==true||(category.id!=='engineering'&&d.consent!==true))fail('Please confirm the details and parent awareness.');d.studentEmail=normalizeEmail(d.studentEmail);const existing=(await db.select().from(registrations).where(eq(registrations.userId,u.userId)))[0];if(existing)return json({error:'This browser already has a registration. Please sign in.'},409);const id='UKF-'+crypto.randomUUID().slice(0,8).toUpperCase();const created=new Date().toISOString();const accessCode=createAccessCode();const privateData={...d,participantAccessHash:await accessHash(accessCode),participantAccessExpiresAt:sessionExpiry()};const queueId=crypto.randomUUID();try{await savePasswordRegistration({id,userId:u.userId,data:JSON.stringify(privateData),created},{id:queueId,payload:JSON.stringify({type:'Registrations',id,data:{...d,registeredAt:created}}),created},d.studentEmail,password)}catch(e:any){if(e?.code==='23505')return json({error:'An account with this email already exists. Please sign in.'},409);throw e;}publicSummaryCache=undefined;try{await sync(queueId)}catch{}
const response=json({id});
response.headers.set('Set-Cookie',participantCookie(req,id,accessCode));
return response;}
if(b.action==='start'){const r=(await db.select().from(registrations).where(eq(registrations.userId,u.userId)))[0];if(!r)fail('Register before starting Round 1.');let a=(await db.select().from(attempts).where(eq(attempts.userId,u.userId)))[0];if(a)return json({attempt:safeAttempt(a),questions:JSON.parse(a.data).questions.map(({correct,explanation,...q}:any)=>q),now:Date.now()});const c=await config();if(c.roundOpen!=='true')fail('Round 1 has not opened yet.');const selected=categoryFor(registrationData(r));if(!selected)fail('Your category could not be determined.');const dates:Record<string,string>={senior:'2027-01-14T00:00:00+05:30',secondary:'2027-01-15T00:00:00+05:30',junior:'2027-01-15T00:00:00+05:30',engineering:'2027-02-06T00:00:00+05:30'};if(Date.now()>=Date.parse(dates[selected.id]))fail('Round 1 has closed for your category.');const bookedSlot=roundOneSlot(registrationData(r).roundOneSlot);if(!bookedSlot)fail('Choose your Round 1 time slot in the participant dashboard first.');const slotStart=Date.parse(`2027-01-04T${bookedSlot.id.slice(0,2)}:00:00+05:30`),slotEnd=slotStart+3600000;if(Date.now()<slotStart||Date.now()>=slotEnd)fail('Round 1 is available only during your booked time slot on 4 January.');const ordered=debuggingQuestions(selected.id);const id=crypto.randomUUID(),started=slotStart;a={id,userId:u.userId,data:JSON.stringify({questions:ordered,answers:{},review:[]}),started,submitted:0,score:null};await db.insert(attempts).values(a);await queue('Attempts',id,{registrationId:r.id,status:'Started',started:new Date(started).toISOString()});return json({attempt:safeAttempt(a),questions:ordered.map(({correct,explanation,...q}:any)=>q),now:Date.now()});}
if(['saveAnswer','submit'].includes(b.action)){const a=(await db.select().from(attempts).where(eq(attempts.userId,u.userId)))[0];if(!a)fail('No attempt found.');if(a.submitted)return json({submitted:true,score:a.score});const d=JSON.parse(a.data);const expired=Date.now()>=a.started+3600000;if(!expired&&b.action==='saveAnswer'){if(!d.questions.some((q:any)=>q.id===b.id)||![null,0,1,2,3].includes(b.answer))fail('Invalid answer.');d.answers[b.id]=b.answer;d.review=Array.isArray(b.review)?b.review.filter((id:any)=>d.questions.some((q:any)=>q.id===id)):[];await db.update(attempts).set({data:JSON.stringify(d)}).where(eq(attempts.id,a.id));return json({saved:true});}const score=d.questions.reduce((n:number,q:any)=>n+(d.answers[q.id]===q.correct?q.marks:0),0);await db.update(attempts).set({data:JSON.stringify(d),submitted:1,score}).where(eq(attempts.id,a.id));const reg=(await db.select().from(registrations).where(eq(registrations.userId,u.userId)))[0];await queue('Attempts',a.id,{registrationId:reg.id,status:'Submitted',started:new Date(a.started).toISOString(),submitted:new Date().toISOString(),score,answers:d.answers,review:d.review,questions:d.questions.map((q:any)=>({id:q.id,subject:q.subject,text:q.text}))});try{await sync()}catch{}return json({submitted:true,score});}
if(!admin)return json({error:'Administrator access required.'},403);
if(b.action==='question'){const q=b.data;if(!subjects.includes(q.subject)||typeof q.text!=='string'||!q.text.trim()||q.text.length>10000||!Array.isArray(q.options)||q.options.length!==4||q.options.some((x:any)=>typeof x!=='string'||!x.trim()||x.length>3000)||![0,1,2,3].includes(q.correct)||!Number.isInteger(q.marks)||q.marks<1||q.marks>100)fail('Complete the question, all four answers, a correct answer, and valid marks.');const c=await config();if(c.roundOpen==='true'||(await db.select({id:attempts.id}).from(attempts)).length)fail('Questions are locked while the round is open or attempts exist.');const id=q.id||crypto.randomUUID();await db.insert(questions).values({id,subject:q.subject,data:JSON.stringify(q),published:q.published?1:0}).onConflictDoUpdate({target:questions.id,set:{subject:q.subject,data:JSON.stringify(q),published:q.published?1:0}});await queue('Questions',id,{...q,id});return json({id});}
if(b.action==='settings'){const c=b.data;for(const key of ['eventDate','roundOpen','announcement','sheetsWebhook'])if(key in c){let v=String(c[key]);if(key==='eventDate'&&v&&!/[Zz]|[+-]\d\d:\d\d$/.test(v))v=v+':00+05:30';if(v.length>5000)fail('Value too long.');if(key==='sheetsWebhook'&&v&&!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(v))fail('Enter the deployed Google Apps Script /exec URL.');if(key==='eventDate'&&v&&!Number.isFinite(Date.parse(v)))fail('Enter a valid event date.');await db.insert(settings).values({key,value:v}).onConflictDoUpdate({target:settings.key,set:{value:v}});}return json({saved:true});}
if(b.action==='sync')return json(await sync());
return json({error:'Unknown action.'},400);
}catch(e:any){if(e?.code || e?.cause?.code){console.error('Request database failure', {code:e?.code, causeCode:e?.cause?.code});return json({error:'The service is temporarily unavailable. Please try again.'},500)}return json({error:e.message||'Request failed.'},400)}}
function script(token:string){return `// Paste into Extensions > Apps Script in your Google Sheet.\n// Deploy > New deployment > Web app > Execute as Me > Access Anyone.\n// This endpoint accepts only requests signed by your site's secret.\nconst TOKEN = ${JSON.stringify(token)};\nfunction doPost(e) {\n const lock = LockService.getScriptLock(); lock.waitLock(30000);\n try {\n  const p = JSON.parse(e.postData.contents);\n  if (p.token !== TOKEN || !['Registrations','Attempts','Questions'].includes(p.type)) throw new Error('Unauthorized');\n  const ss = SpreadsheetApp.getActiveSpreadsheet();\n  let sh = ss.getSheetByName(p.type) || ss.insertSheet(p.type);\n  const fields = Object.keys(p.data);\n  let headers = sh.getLastRow() ? sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0] : ['Record ID'];\n  fields.forEach(k => { if (!headers.includes(k)) headers.push(k); });\n  sh.getRange(1,1,1,headers.length).setValues([headers]); sh.setFrozenRows(1);\n  const ids = sh.getLastRow()>1 ? sh.getRange(2,1,sh.getLastRow()-1,1).getValues().flat() : [];\n  const pos = ids.indexOf(p.id);\n  const row = headers.map(k => { const v = k==='Record ID'?p.id:p.data[k]; const s = typeof v==='object'?JSON.stringify(v):String(v==null?'':v); return /^[=+@\\-]/.test(s) ? "'"+s : s; });\n  sh.getRange(pos<0?sh.getLastRow()+1:pos+2,1,1,headers.length).setValues([row]);\n  return ContentService.createTextOutput(JSON.stringify({ok:true})).setMimeType(ContentService.MimeType.JSON);\n } catch(err) { return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err)})).setMimeType(ContentService.MimeType.JSON); } finally { lock.releaseLock(); }\n}`;}
