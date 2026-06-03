import { useState } from 'react';
import { motion } from 'framer-motion';
import useStandup from './hooks/useStandup.js';
import Navbar from './components/Navbar.jsx';
import IntegrationStatus from './components/IntegrationStatus.jsx';
import ToneSelector from './components/ToneSelector.jsx';
import ActivityPreview from './components/ActivityPreview.jsx';
import StandupOutput from './components/StandupOutput.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import styles from './App.module.css';

export default function App() {
  const s = useStandup();
  const [historyOpen, setHistoryOpen] = useState(false);

  const noActivity = (s.activity?.activityCount ?? 0) === 0;
  const noIntegrations =
    s.integrations && !s.integrations.github && !s.integrations.linear && !s.integrations.jira;

  return (
    <div className={styles.app}>
      <Navbar
        historyOpen={historyOpen}
        onToggleHistory={() => setHistoryOpen((v) => !v)}
      />

      <main className={styles.main}>
        <motion.header
          className={styles.hero}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <h1 className={styles.h1}>Your standup, written for you.</h1>
          <p className={styles.sub}>
            Pulled from what you actually committed and shipped. Not a template — an automation.
          </p>
          <div className={styles.status}>
            <IntegrationStatus integrations={s.integrations} />
          </div>
          {noIntegrations && (
            <p className={styles.warn}>
              No integrations configured. Add your GitHub, Linear, or Jira credentials to the
              backend <code>.env</code>.
            </p>
          )}
        </motion.header>

        <section className={styles.controls}>
          <ToneSelector tone={s.tone} onChange={s.setTone} />

          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={s.includeToday}
              onChange={(e) => s.setIncludeToday(e.target.checked)}
            />
            Include today
          </label>
        </section>

        {s.includeToday && (
          <input
            className={styles.planInput}
            placeholder="What's the plan for today? (optional)"
            value={s.todayPlan}
            onChange={(e) => s.setTodayPlan(e.target.value)}
          />
        )}

        <button
          className={styles.generate}
          onClick={() => s.generate().catch(() => {})}
          disabled={s.generating || noActivity || noIntegrations}
        >
          {s.generating ? 'Generating…' : 'Generate standup'}
        </button>

        <div className={styles.grid}>
          <ActivityPreview
            activity={s.activity}
            loading={s.activityLoading}
            error={s.activityError}
            onRefresh={s.refreshActivity}
          />
          <StandupOutput
            result={s.standup}
            generating={s.generating}
            error={s.generateError}
          />
        </div>
      </main>

      <HistoryPanel
        open={historyOpen}
        history={s.history}
        onClose={() => setHistoryOpen(false)}
        onDelete={s.deleteHistoryItem}
        onClear={s.clearHistory}
      />
    </div>
  );
}
