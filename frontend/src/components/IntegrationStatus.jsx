import styles from './IntegrationStatus.module.css';

const SOURCES = [
  { key: 'github', label: 'GitHub' },
  { key: 'linear', label: 'Linear' },
  { key: 'jira', label: 'Jira' },
];

export default function IntegrationStatus({ integrations }) {
  return (
    <div className={styles.row}>
      {SOURCES.map(({ key, label }) => {
        const connected = integrations?.[key];
        return (
          <div
            key={key}
            className={`${styles.chip} ${connected ? styles.on : styles.off}`}
            title={connected ? `${label} connected` : `${label} not configured`}
          >
            <span className={styles.dot} />
            {label}
          </div>
        );
      })}
    </div>
  );
}
