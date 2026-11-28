export const categories = [
    { id: 'senior', name: '11th – 12th', classes: ['11', '12'], colour: 'red', registration: '24 Nov – 31 Dec 2026', round1: '4 January 2027', round2: '14 January 2027' },
    { id: 'secondary', name: '9th – 10th', classes: ['9', '10'], colour: 'blue', registration: 'Until 31 Dec 2026', round1: '4 January 2027', round2: '15 January 2027' },
    { id: 'junior', name: '7th – 8th', classes: ['7', '8'], colour: 'green', registration: 'Until 31 Dec 2026', round1: '4 January 2027', round2: '15 January 2027' },
    { id: 'engineering', name: 'Engineering', classes: [], colour: 'violet', registration: 'To be announced', round1: '4 January 2027', round2: '6 February 2027' }
];

export const semesters = Array.from({ length: 8 }, (_, index) => String(index + 1));

export const rounds = [
    { name: 'Applied Coding and Innovation Task', description: 'Solve a real-world problem using computational thinking, logic and creativity.' },
    { name: 'Idea Presentation', description: 'Present your solution, its approach and real-world impact to the jury.' },
    { name: 'Practical Solution Building Exercise', description: 'Build a working prototype or demonstration of your proposed solution.' }
];

export function categoryFor(data: { category?: string; class?: string }) {
    return categories.find(category => category.id === data.category || (!data.category && category.classes.includes(data.class ?? '')));
}
