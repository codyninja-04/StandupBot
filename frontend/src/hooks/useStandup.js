import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// React 18 ships useCallback under the same name; alias defensively in case
// of older transpile targets. (Plain re-export keeps the import list tidy.)
function useStandup() {
  const [integrations, setIntegrations] = useState(null);

  const [activity, setActivity] = useState(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState(null);

  const [standup, setStandup] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  const [history, setHistory] = useState([]);
  const [tone, setTone] = useState('professional');
  const [includeToday, setIncludeToday] = useState(true);
  const [todayPlan, setTodayPlan] = useState('');

  const refreshActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError(null);
    try {
      const data = await api.getActivity();
      setActivity(data);
    } catch (err) {
      setActivityError(err.message);
      setActivity(null);
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const data = await api.getHistory();
      setHistory(data.standups ?? []);
    } catch {
      // History is non-critical; fail silently in the UI.
      setHistory([]);
    }
  }, []);

  const generate = useCallback(async () => {
    setGenerating(true);
    setGenerateError(null);
    try {
      const result = await api.generate({ tone, includeToday, todayPlan });
      setStandup(result);
      await loadHistory();
      return result;
    } catch (err) {
      setGenerateError(err.message);
      throw err;
    } finally {
      setGenerating(false);
    }
  }, [tone, includeToday, todayPlan, loadHistory]);

  const deleteHistoryItem = useCallback(
    async (id) => {
      await api.deleteHistoryItem(id);
      await loadHistory();
    },
    [loadHistory]
  );

  const clearHistory = useCallback(async () => {
    await api.clearHistory();
    await loadHistory();
  }, [loadHistory]);

  // On mount: load integration status, current activity, and past standups.
  useEffect(() => {
    api
      .health()
      .then((data) => setIntegrations(data.integrations))
      .catch(() => setIntegrations({ github: false, linear: false, jira: false }));
    refreshActivity();
    loadHistory();
  }, [refreshActivity, loadHistory]);

  return {
    integrations,
    activity,
    activityLoading,
    activityError,
    refreshActivity,
    standup,
    generating,
    generateError,
    generate,
    history,
    loadHistory,
    deleteHistoryItem,
    clearHistory,
    tone,
    setTone,
    includeToday,
    setIncludeToday,
    todayPlan,
    setTodayPlan,
  };
}

export default useStandup;
