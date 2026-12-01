import type { ComponentType } from 'react';
import { describe, it, expect } from 'vite-plus/test';
import { render, screen } from '@/test/test-utils';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import resources from 'virtual:i18next-loader';
import { Home } from '../home';
import { OpenSource } from '../open-source';
import { PrivacyPolicy } from '../privacy-policy';
import { TermsAndConditions } from '../terms-and-conditions';
import { SharedFooter } from '@/components/shared/footer';

const pages: [string, ComponentType, string, string?][] = [
  ['Home', Home, 'home', 'features'],
  ['SharedFooter', SharedFooter, 'home', 'footer'],
  ['OpenSource', OpenSource, 'open-source'],
  ['PrivacyPolicy', PrivacyPolicy, 'privacy-policy'],
  ['TermsAndConditions', TermsAndConditions, 'terms-and-conditions'],
];

const linkTextsIn = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return [...value.matchAll(/<(\w+Link)>(.*?)<\/\1>/g)].map((match) => match[2]);
  }
  if (value && typeof value === 'object') return Object.values(value).flatMap(linkTextsIn);
  return [];
};

const renderIn = async (language: string, Page: ComponentType) => {
  const i18n = i18next.createInstance();
  await i18n.use(initReactI18next).init({ lng: language, resources });
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <Page />
      </MemoryRouter>
    </I18nextProvider>,
  );
};

describe.each(['en', 'pt'])('translated links (%s)', (language) => {
  it.each(pages)(
    '%s renders every translated link as a link',
    async (_, Page, namespace, section) => {
      const { container } = await renderIn(language, Page);
      const translations = resources[language][namespace] as Record<string, unknown>;

      for (const text of linkTextsIn(section ? translations[section] : translations)) {
        expect(screen.getAllByRole('link', { name: text }).length).toBeGreaterThan(0);
      }
      expect(container.textContent).not.toMatch(/<\/?\w+\/?>/);
    },
  );
});
