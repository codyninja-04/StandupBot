import { AnimatePresence, motion } from 'framer-motion';
import styles from './HistoryPanel.module.css';

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function HistoryPanel({ open, history, onClose, onDelete, onClear }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className={styles.scrim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className={styles.panel}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 38 }}
          >
            <div className={styles.head}>
              <h2 className={styles.title}>History</h2>
              {history.length > 0 && (
                <button className={styles.clear} onClick={onClear}>
                  Clear all
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className={styles.empty}>No standups yet. Generate your first one.</p>
            ) : (
              <ul className={styles.list}>
                {history.map((s) => (
                  <li key={s.id} className={styles.entry}>
                    <div className={styles.entryHead}>
                      <span className={styles.date}>{formatDate(s.createdAt)}</span>
                      <span className={styles.tone}>{s.tone}</span>
                      <button
                        className={styles.del}
                        onClick={() => onDelete(s.id)}
                        aria-label="Delete standup"
                      >
                        ✕
                      </button>
                    </div>
                    <p className={styles.snippet}>{s.yesterday}</p>
                  </li>
                ))}
              </ul>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
