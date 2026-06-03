import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import styles from './StandupOutput.module.css';

function Block({ label, text }) {
  if (!text) return null;
  return (
    <div className={styles.block}>
      <div className={styles.label}>{label}</div>
      <p className={styles.body}>{text}</p>
    </div>
  );
}

export default function StandupOutput({ result, generating, error }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result?.raw) return;
    try {
      await navigator.clipboard.writeText(result.raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}>Your standup</h2>
        {result && (
          <button className={styles.copy} onClick={handleCopy}>
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {generating && (
        <div className={styles.loading}>
          <motion.span
            className={styles.bar}
            initial={{ width: '10%' }}
            animate={{ width: ['10%', '90%', '60%'] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <span className={styles.loadingText}>Writing it up…</span>
        </div>
      )}

      {!generating && !result && !error && (
        <p className={styles.placeholder}>
          Hit <strong>Generate standup</strong> and your real activity becomes three clean
          sentences.
        </p>
      )}

      <AnimatePresence mode="wait">
        {!generating && result && (
          <motion.div
            key={result.generatedAt}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <Block label="Yesterday" text={result.standup.yesterday} />
            <Block label="Today" text={result.standup.today} />
            <Block label="Blockers" text={result.standup.blockers} />
            <div className={styles.meta}>
              Built from {result.activityCount} activity item
              {result.activityCount === 1 ? '' : 's'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
