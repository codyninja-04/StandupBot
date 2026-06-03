import { motion } from 'framer-motion';
import styles from './ActivityPreview.module.css';

function Section({ title, count, children }) {
  if (!count) return null;
  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <span>{title}</span>
        <span className={styles.count}>{count}</span>
      </div>
      <ul className={styles.list}>{children}</ul>
    </div>
  );
}

export default function ActivityPreview({ activity, loading, error, onRefresh }) {
  const commits = activity?.github?.commits ?? [];
  const prs = activity?.github?.pullRequests ?? [];
  const tickets = activity?.linear?.tickets ?? [];
  const issues = activity?.jira?.issues ?? [];
  const total = activity?.activityCount ?? 0;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}>Activity · last 24h</h2>
        <button className={styles.refresh} onClick={onRefresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {!error && loading && <p className={styles.muted}>Pulling your activity…</p>}

      {!error && !loading && total === 0 && (
        <p className={styles.muted}>
          No activity in the last 24 hours. Commit something or move a ticket, then refresh.
        </p>
      )}

      {!error && !loading && total > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Section title="Commits" count={commits.length}>
            {commits.map((c) => (
              <li key={`${c.repo}-${c.sha}`} className={styles.item}>
                <span className={styles.repo}>{c.repo}</span>
                <span className={styles.text}>{c.message}</span>
                <span className={styles.sha}>{c.sha}</span>
              </li>
            ))}
          </Section>

          <Section title="Pull requests" count={prs.length}>
            {prs.map((p, i) => (
              <li key={`pr-${i}`} className={styles.item}>
                <span className={`${styles.badge} ${styles[p.status] ?? ''}`}>{p.status}</span>
                <span className={styles.text}>{p.title}</span>
                <span className={styles.repo}>{p.repo}</span>
              </li>
            ))}
          </Section>

          <Section title="Linear" count={tickets.length}>
            {tickets.map((t) => (
              <li key={t.id} className={styles.item}>
                <span className={styles.id}>{t.id}</span>
                <span className={styles.text}>{t.title}</span>
                {t.toStatus && <span className={styles.repo}>→ {t.toStatus}</span>}
              </li>
            ))}
          </Section>

          <Section title="Jira" count={issues.length}>
            {issues.map((i) => (
              <li key={i.id} className={styles.item}>
                <span className={styles.id}>{i.id}</span>
                <span className={styles.text}>{i.title}</span>
                {i.status && <span className={styles.repo}>{i.status}</span>}
              </li>
            ))}
          </Section>
        </motion.div>
      )}
    </div>
  );
}
