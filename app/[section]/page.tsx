import { notFound } from 'next/navigation';
import TechnovaHome from '../technova-home';
import { informationPages, isInformationPage, SUPPORT_EMAIL } from '../../lib/site-navigation';

type Props = { params: Promise<{ section: string }> };

export function generateStaticParams() {
    return Object.keys(informationPages).map(section => ({ section }));
}

export async function generateMetadata({ params }: Props) {
    const { section } = await params;
    if (!isInformationPage(section)) notFound();
    return { title: `${informationPages[section]} | TECHNOVA 2K26` };
}

export default async function InformationPage({ params }: Props) {
    const { section } = await params;
    if (!isInformationPage(section)) notFound();
    return <TechnovaHome section={section} now={0} supportEmail={SUPPORT_EMAIL} />;
}
