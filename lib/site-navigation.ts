export const informationPages = {
    about: 'About',
    categories: 'Categories',
    prizes: 'Prizes',
    schedule: 'Schedule',
    faq: 'FAQ'
} as const;

export type InformationPage = keyof typeof informationPages;

export function isInformationPage(value: string): value is InformationPage {
    return Object.hasOwn(informationPages, value);
}

export const SUPPORT_EMAIL = 'ananthajeethd4@gmail.com';
