import { ArrowLeft, ArrowRight } from 'lucide-react';
import { categories, rounds } from '../lib/event-program';
import { prizeAmounts, prizePlacements, rupees } from '../lib/event-prizes';

const photoDescriptions: Record<string, string> = {
    senior: 'Rocket prototype and electronics on a workbench',
    secondary: 'Robot rover and circuits on a workbench',
    junior: 'Science and engineering prototypes on a workbench',
    engineering: 'Microchip and robotic engineering equipment'
};

export default function CategoryDetails({ category }: { category: (typeof categories)[number] }) {
    const { id, classes, registration, round1, round2 } = category;
    const prizes = prizeAmounts[categories.indexOf(category)];
    const dates = [round1, round2, 'March 2027'];

    return (
        <div className="nova-category-page">
            <a className="nova-category-back" href="/categories"><ArrowLeft size={16} /> All categories</a>
            <div className="nova-category-overview">
                <img src={`/assets/categories/${id}.webp`} alt={photoDescriptions[id]} width={720} height={480} />
                <div className="nova-category-info">
                    <h2>Who can take part?</h2>
                    <p>{classes.length ? `Students in Classes ${classes.join(' and ')}.` : 'Engineering students in Semesters 1–8. Choose your semester and department when registering.'}</p>
                    <h2>Registration period</h2>
                    <p>{registration}</p>
                    <a className="nova-cta" href={`/?category=${id}#register`}>Register for this category <ArrowRight size={17} /></a>
                </div>
            </div>

            <div className="nova-category-facts">
                <section>
                    <h2>Competition rounds</h2>
                    <ol>{rounds.map(({ name, description }, index) => (
                        <li key={name}>
                            <p className="nova-category-date">Round {index + 1} · {dates[index]}</p>
                            <h3>{name}</h3>
                            <p>{description}</p>
                        </li>
                    ))}</ol>
                </section>
                <section>
                    <h2>Prizes and certificates</h2>
                    {prizes ? (
                        <dl className="nova-category-prizes">{prizes.map((amount, index) => (
                            <div key={prizePlacements[index]}>
                                <dt>{prizePlacements[index]}</dt>
                                <dd>{amount === null ? 'To be announced' : rupees(amount) + (index === 5 ? ' each' : '')}</dd>
                            </div>
                        ))}</dl>
                    ) : <p>Prize details to be announced.</p>}
                    {id === 'senior' && <p>The top 50 are eligible for consolation prizes. 200 students receive a certificate and memento.</p>}
                    <p>Every participant receives a participation certificate.</p>
                </section>
            </div>
        </div>
    );
}
