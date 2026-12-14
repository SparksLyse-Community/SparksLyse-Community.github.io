import fr from './translations/fr.json';
import en from './translations/en.json';

export const languages = { fr: 'Français', en: 'English' } as const;
export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];
export const defaultLang: Lang = 'fr';

const ui = { fr, en } as const;
export type Key = keyof typeof fr;

export const isLang = (value: string): value is Lang => value in languages;

export function useTranslations(lang: Lang) {
  return (key: Key, params?: Record<string, string | number>): string => {
    let text: string = ui[lang][key] ?? ui[defaultLang][key];
    for (const [name, value] of Object.entries(params ?? {})) text = text.replace(`{${name}}`, String(value));
    return text;
  };
}

/** Chemin localisé avec la barre finale que produit le build statique : path('chat', 'fr') → /fr/chat/ */
export const path = (lang: Lang, page = '') => `/${lang}/${page ? `${page.replace(/^\/|\/$/g, '')}/` : ''}`;
