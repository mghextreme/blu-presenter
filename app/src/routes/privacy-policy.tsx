import { Trans, useTranslation } from 'react-i18next';
import { TextLink } from '@/components/shared/text-link';

export function PrivacyPolicy() {
  const { t } = useTranslation('privacy-policy');

  return (
    <>
      <title>{t('title') + ' - BluPresenter'}</title>
      <div className="flex flex-col items-center justify-center py-12 px-4 bg-gray-200 dark:bg-gray-900">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-center">{t('hero.title')}</h1>
        <p className="text-gray-500 dark:text-gray-400 max-w-lg text-center">
          {t('hero.description')}
        </p>
      </div>
      <div className="flex flex-col items-center py-16 text-left gap-y-12">
        <div className="w-full max-w-4xl px-2 sm:px-4 prose prose-gray dark:prose-invert">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <strong>{t('lastUpdated')}</strong>{' '}
            {new Date('2026-11-20T12:00:00-03:00').toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('intro.title')}</h2>
            <p>{t('intro.p1')}</p>
            <p>
              <Trans
                t={t}
                i18nKey="intro.p2"
                components={{
                  githubLink: <TextLink to="https://github.com/mghextreme/blu-presenter" newTab />,
                }}
              />
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('informationWeCollect.title')}</h2>
            <p>{t('informationWeCollect.p1')}</p>
            <ul className="list-disc pl-6 space-y-2 pt-2">
              {(t('informationWeCollect.list', { returnObjects: true }) as string[]).map(
                (_, index) => (
                  <li key={index}>
                    <Trans t={t} i18nKey={`informationWeCollect.list.${index}`} />
                  </li>
                ),
              )}
            </ul>
            <p className="mt-4">
              <Trans t={t} i18nKey="informationWeCollect.p2" />
            </p>
            <p className="mt-4">{t('informationWeCollect.p3')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">
              {t('howWeUseYourInformation.title')}
            </h2>
            <p>{t('howWeUseYourInformation.p1')}</p>
            <ul className="list-disc pl-6 space-y-2 pt-2">
              {(t('howWeUseYourInformation.list', { returnObjects: true }) as string[]).map(
                (_, index) => (
                  <li key={index}>{t(`howWeUseYourInformation.list.${index}`)}</li>
                ),
              )}
            </ul>
            <p className="mt-4">
              <Trans t={t} i18nKey="howWeUseYourInformation.p2" />
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('thirdPartyServices.title')}</h2>
            <p>{t('thirdPartyServices.p1')}</p>

            <div className="ml-4 mt-4">
              <h3 className="text-lg font-medium mb-2">{t('thirdPartyServices.supabase.title')}</h3>
              <p>
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.supabase.p1"
                  components={{ supabaseLink: <TextLink to="https://supabase.com" newTab /> }}
                />
              </p>
              <p className="mt-2">
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.supabase.p2"
                  components={{
                    privacyLink: <TextLink to="https://supabase.com/privacy" newTab />,
                  }}
                />
              </p>
            </div>

            <div className="ml-4 mt-4">
              <h3 className="text-lg font-medium mb-2">
                {t('thirdPartyServices.googleAuthentication.title')}
              </h3>
              <p>
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.googleAuthentication.p1"
                  components={{
                    privacyLink: <TextLink to="https://policies.google.com/privacy" newTab />,
                  }}
                />
              </p>
            </div>

            <div className="ml-4 mt-4">
              <h3 className="text-lg font-medium mb-2">{t('thirdPartyServices.spotify.title')}</h3>
              <p>
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.spotify.p1"
                  components={{
                    apiLink: (
                      <TextLink to="https://developer.spotify.com/documentation/web-api" newTab />
                    ),
                  }}
                />
              </p>
              <p className="mt-2">
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.spotify.p2"
                  components={{
                    settingsLink: <TextLink to="https://www.spotify.com/account/apps/" newTab />,
                    privacyLink: (
                      <TextLink to="https://www.spotify.com/legal/privacy-policy/" newTab />
                    ),
                  }}
                />
              </p>
            </div>

            <div className="ml-4 mt-4">
              <h3 className="text-lg font-medium mb-2">{t('thirdPartyServices.youtube.title')}</h3>
              <p>
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.youtube.p1"
                  components={{
                    apiLink: <TextLink to="https://developers.google.com/youtube" newTab />,
                  }}
                />
              </p>
              <p className="mt-2">
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.youtube.p2"
                  components={{
                    termsLink: <TextLink to="https://www.youtube.com/t/terms" newTab />,
                    privacyLink: <TextLink to="https://policies.google.com/privacy" newTab />,
                  }}
                />
              </p>
              <p className="mt-2">
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.youtube.p3"
                  components={{
                    permissionsLink: (
                      <TextLink
                        to="https://security.google.com/settings/security/permissions"
                        newTab
                      />
                    ),
                  }}
                />
              </p>
              <p className="mt-2">
                <Trans
                  t={t}
                  i18nKey="thirdPartyServices.youtube.p4"
                  components={{
                    policyLink: (
                      <TextLink
                        to="https://developers.google.com/terms/api-services-user-data-policy"
                        newTab
                      />
                    ),
                  }}
                />
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('cookiesAndLocalStorage.title')}</h2>
            <p>{t('cookiesAndLocalStorage.p1')}</p>
            <ul className="list-disc pl-6 space-y-2 pt-2">
              {(t('cookiesAndLocalStorage.list', { returnObjects: true }) as string[]).map(
                (_, index) => (
                  <li key={index}>
                    <Trans t={t} i18nKey={`cookiesAndLocalStorage.list.${index}`} />
                  </li>
                ),
              )}
            </ul>
            <p className="mt-4">{t('cookiesAndLocalStorage.p2')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('dataSecurity.title')}</h2>
            <p>{t('dataSecurity.p1')}</p>
            <p className="mt-4">
              <Trans
                t={t}
                i18nKey="dataSecurity.p2"
                components={{ supabaseLink: <TextLink to="https://supabase.com" newTab /> }}
              />
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">
              {t('dataRetentionAndDeletion.title')}
            </h2>
            <p>{t('dataRetentionAndDeletion.p1')}</p>
            <p className="mt-4">
              <Trans
                t={t}
                i18nKey="dataRetentionAndDeletion.p2"
                components={{
                  issuesLink: (
                    <TextLink to="https://github.com/mghextreme/blu-presenter/issues" newTab />
                  ),
                }}
              />
            </p>
            <p className="mt-4">{t('dataRetentionAndDeletion.p3')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('yourRights.title')}</h2>
            <p>{t('yourRights.p1')}</p>
            <ul className="list-disc pl-6 space-y-2 pt-2">
              {(t('yourRights.list', { returnObjects: true }) as string[]).map((_, index) => (
                <li key={index}>{t(`yourRights.list.${index}`)}</li>
              ))}
            </ul>
            <p className="mt-4">
              <Trans
                t={t}
                i18nKey="yourRights.p2"
                components={{
                  issuesLink: (
                    <TextLink to="https://github.com/mghextreme/blu-presenter/issues" newTab />
                  ),
                }}
              />
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('internationalUsers.title')}</h2>
            <p>{t('internationalUsers.p1')}</p>
            <p className="mt-4">{t('internationalUsers.p2')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('childrensPrivacy.title')}</h2>
            <p>{t('childrensPrivacy.p1')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('openSourceNature.title')}</h2>
            <p>
              <Trans
                t={t}
                i18nKey="openSourceNature.p1"
                components={{
                  githubLink: <TextLink to="https://github.com/mghextreme/blu-presenter" newTab />,
                }}
              />
            </p>
            <p className="mt-4">{t('openSourceNature.p2')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">
              {t('changesToThisPrivacyPolicy.title')}
            </h2>
            <p>{t('changesToThisPrivacyPolicy.p1')}</p>
            <p className="mt-4">{t('changesToThisPrivacyPolicy.p2')}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">{t('contactUs.title')}</h2>
            <p>{t('contactUs.p1')}</p>
            <ul className="list-disc pl-6 space-y-2 mt-4">
              <li>
                <Trans
                  t={t}
                  i18nKey="contactUs.githubIssues"
                  components={{
                    issuesLink: (
                      <TextLink to="https://github.com/mghextreme/blu-presenter/issues" newTab />
                    ),
                  }}
                />
              </li>
              <li>
                <Trans
                  t={t}
                  i18nKey="contactUs.githubRepository"
                  components={{
                    githubLink: (
                      <TextLink to="https://github.com/mghextreme/blu-presenter" newTab />
                    ),
                  }}
                />
              </li>
            </ul>
          </section>

          <section className="mt-12 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <p className="text-sm">
              <Trans t={t} i18nKey="warrantyNote" />
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
