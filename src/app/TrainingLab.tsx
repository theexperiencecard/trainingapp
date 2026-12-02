import { useEffect, useState } from 'react';
import { messages, type Locale } from '../locales/messages';
import type { OfflineStatus } from '../registerOffline';
import { useLocalJournal } from './journalUpdates';
import { LegacyJournal } from './LegacyJournal';
import { LocalJournal } from './LocalJournal';
import type { PlanProfile } from '../core/planSelection';
import { ProfileQuestionnaire } from './ProfileQuestionnaire';
import { SessionDemo } from './SessionDemo';
import { WeekExampleSession } from './WeekExampleSession';
import { dayHeadingId, type SessionChoice } from './guidedWeeks';
import { WorkoutTimer, WorkoutTimerProvider } from './WorkoutTimer';

type AppProps = { locale?: Locale; offlineStatus?: OfflineStatus | undefined };

export function TrainingLab({ locale = 'it', offlineStatus }: AppProps) {
  const journal = useLocalJournal();
  const [language, setLanguage] = useState(locale);
  const [profile, setProfile] = useState<PlanProfile>();
  const [sessionChoice, setSessionChoice] = useState<SessionChoice | null>(null);
  const text = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = text.title;
  }, [language, text.title]);

  return (
    <WorkoutTimerProvider>
      <main>
        <header>
          <div className="language-picker">
            <label htmlFor="app-language">{text.language}</label>
            <select id="app-language" value={language} onChange={(event) => {
              const value = event.target.value;
              if (value === 'it' || value === 'de' || value === 'en') setLanguage(value);
            }}>
              <option lang="it" value="it">{messages.it.languageName}</option>
              <option lang="de" value="de">{messages.de.languageName}</option>
              <option lang="en" value="en">{messages.en.languageName}</option>
            </select>
          </div>
          <h1>{text.heading}</h1>
        </header>
        <ProfileQuestionnaire journal={journal} locale={language} onReview={setProfile} activeSession={sessionChoice}
          onStart={day => setSessionChoice(current => current ?? day)} />
        {sessionChoice !== null && <WeekExampleSession choice={sessionChoice} budgetMinutes={(profile?.maxSessionSeconds ?? 0) / 60}
          allowMachine={Boolean(profile?.equipment.includes('machine') && !profile.avoidedExercises.includes('avoidMachinePress'))}
          locale={language} journal={journal}
          onClose={() => {
            setSessionChoice(null);
            const dayHeading = document.getElementById(dayHeadingId(sessionChoice));
            if (dayHeading && !dayHeading.closest('details:not([open])')) dayHeading.focus();
            else document.getElementById('profile-start')?.focus();
          }} />}
        <details className="example-panel">
          <summary>{text.example}</summary>
          <SessionDemo locale={language} profile={profile} journal={journal} />
        </details>
        <WorkoutTimer locale={language} />
        <LocalJournal locale={language} journal={journal} activeSession={sessionChoice} />
        <LegacyJournal locale={language} />
        {offlineStatus && (
          <p role="status">{offlineStatus === 'ready' ? text.offlineReady : text.offlineUnavailable}</p>
        )}
      </main>
    </WorkoutTimerProvider>
  );
}
