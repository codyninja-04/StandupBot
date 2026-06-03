import { motion } from 'framer-motion';
import styles from './ToneSelector.module.css';

const TONES = [
  { key: 'professional', label: 'Professional' },
  { key: 'casual', label: 'Casual' },
  { key: 'bullet', label: 'Bullet' },
];

export default function ToneSelector({ tone, onChange }) {
  return (
    <div className={styles.wrap} role="tablist" aria-label="Standup tone">
      {TONES.map(({ key, label }) => {
        const active = tone === key;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={active}
            className={styles.option}
            onClick={() => onChange(key)}
          >
            {active && (
              <motion.span
                layoutId="tone-pill"
                className={styles.pill}
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className={`${styles.label} ${active ? styles.activeLabel : ''}`}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
