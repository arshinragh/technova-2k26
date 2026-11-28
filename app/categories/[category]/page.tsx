import { notFound } from 'next/navigation';
import TechnovaHome from '../../technova-home';
import { categories } from '../../../lib/event-program';
import { SUPPORT_EMAIL } from '../../../lib/site-navigation';

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
    return categories.map(({ id }) => ({ category: id }));
}

export async function generateMetadata({ params }: Props) {
    const { category: id } = await params;
    const category = categories.find(candidate => candidate.id === id);
    if (!category) notFound();
    return { title: `${category.name} Students | TECHNOVA 2K26` };
}

export default async function CategoryPage({ params }: Props) {
    const { category: id } = await params;
    const category = categories.find(candidate => candidate.id === id);
    if (!category) notFound();
    return <TechnovaHome section="categories" category={category} now={0} supportEmail={SUPPORT_EMAIL} />;
}
