import de from '../locales/profile-de.json';
import en from '../locales/profile-en.json';
import it from '../locales/profile-it.json';
import type { Locale } from '../locales/messages';

export const profileCatalog = { it, de, en } satisfies Record<Locale, typeof it>;
export const profileText: Record<Locale, Record<string, string>> = profileCatalog;
