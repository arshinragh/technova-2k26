import { LegalPage, LegalSection } from '../legal-page';
import { SUPPORT_EMAIL } from '../../lib/site-navigation';
export const metadata = { title: 'Contact | TECHNOVA 2K26', description: 'Contact the TECHNOVA 2K26 organising team.' };
export default function ContactPage() { return <LegalPage title="Contact the organisers" eyebrow="We’re here to help" intro="Have a question about registration, your account, a booked slot or the event? Get in touch with the TECHNOVA 2K26 organising team.">
 <LegalSection title="Email"><p><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p><p>For account or booking questions, include your registration ID if available. Please do not email your password.</p></LegalSection>
 <LegalSection title="Privacy requests"><p>Contact the same email for questions or requests about your personal information. Read our <a href="/privacy">privacy policy</a> for more information.</p></LegalSection>
 </LegalPage>; }
