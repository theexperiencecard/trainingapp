import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { messages } from '../locales/messages';
import { TrainingLab } from './TrainingLab';
import { App } from './App';

const catalogs = import.meta.glob<Record<string, string>>('../locales/*-*.json', {
  eager: true,
  import: 'default',
});

describe('application shell', () => {
  it.each(['it', 'de', 'en'] as const)('renders the welcome screen in %s', (locale) => {
    const html = renderToStaticMarkup(<App locale={locale} />);

    expect(html).toContain(messages[locale].language);
    const profile = catalogs[`../locales/profile-${locale}.json`]!;
    expect(html).toContain(profile.goal);
    expect(html).toContain(profile.next);
    expect(html).not.toContain('example-panel');
    expect(html).not.toContain('journal-history-heading');
    expect(html).not.toContain('role="timer"');
  });
});

describe('session preview', () => {
  const demo = (locale: string) => catalogs[`../locales/demo-${locale}.json`]!;

  it.each(['it', 'de', 'en'] as const)('renders the sample session in %s', (locale) => {
    const html = renderToStaticMarkup(<TrainingLab locale={locale} />);
    const text = demo(locale);
    expect(html).toContain(text.heading);
    expect(html).toContain(text.plan);
    expect(html).toContain(text.start);
    expect(html.indexOf('profile-questionnaire')).toBeLessThan(html.indexOf('example-panel'));
    expect(html).toContain('<details class="session-demo profile-questionnaire" open="">');
    expect(html).toContain('<details class="example-panel">');
  });

  it.each(Object.keys(catalogs).filter((path) => path.endsWith('-it.json')))(
    'has complete German and English translations for %s', (path) => {
      const reference = catalogs[path]!;
      for (const locale of ['it', 'de', 'en']) {
        const translated = catalogs[path.replace('-it.json', `-${locale}.json`)]!;
        expect(Object.keys(translated).sort()).toEqual(Object.keys(reference).sort());
        for (const value of Object.values(translated)) expect(value.trim()).not.toBe('');
      }
    },
  );
});
