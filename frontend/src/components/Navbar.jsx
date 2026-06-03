import { motion } from 'framer-motion';
import styles from './Navbar.module.css';

export default function Navbar({ onToggleHistory, historyOpen }) {
  return (
    <motion.nav
      className={styles.nav}
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <div className={styles.brand}>
        <span className={styles.mark}>◢◤</span>
        <span className={styles.name}>Standup Bot</span>
      </div>
      <button
        className={`${styles.historyBtn} ${historyOpen ? styles.active : ''}`}
        onClick={onToggleHistory}
      >
        {historyOpen ? 'Close history' : 'History'}
      </button>
    </motion.nav>
  );
}
