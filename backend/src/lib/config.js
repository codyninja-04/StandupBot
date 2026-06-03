/**
 * Centralised view of which integrations are configured via environment.
 * A source is "connected" only when all of its required credentials exist.
 */
export function getIntegrationConfig() {
  const github = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_USERNAME);
  const linear = Boolean(process.env.LINEAR_API_KEY);
  const jira = Boolean(
    process.env.JIRA_BASE_URL && process.env.JIRA_EMAIL && process.env.JIRA_API_TOKEN
  );

  return {
    github,
    linear,
    jira,
    // The app needs GitHub OR at least one ticket source to do anything useful.
    anyConnected: github || linear || jira,
  };
}

// How far back we look for activity, in hours.
export const LOOKBACK_HOURS = 24;

export function lookbackDate(hours = LOOKBACK_HOURS) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}
