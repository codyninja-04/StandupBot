import { lookbackDate } from '../lib/config.js';

const TIMEOUT_MS = 10_000;

/**
 * Fetch Jira issue activity for the last `LOOKBACK_HOURS`.
 * Uses JQL to find issues assigned to the current user that were updated in
 * the window. Normalised, never throws — returns an `error` field on failure.
 */
export async function fetchJiraActivity() {
  const baseUrl = process.env.JIRA_BASE_URL.replace(/\/$/, '');
  const since = lookbackDate();

  // JQL `updated >= "yyyy/MM/dd HH:mm"` — Jira wants this exact format.
  const pad = (n) => String(n).padStart(2, '0');
  const jqlDate = `${since.getFullYear()}/${pad(since.getMonth() + 1)}/${pad(
    since.getDate()
  )} ${pad(since.getHours())}:${pad(since.getMinutes())}`;
  const jql = `assignee = currentUser() AND updated >= "${jqlDate}" ORDER BY updated DESC`;

  const auth = Buffer.from(
    `${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`
  ).toString('base64');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const url = `${baseUrl}/rest/api/3/search?jql=${encodeURIComponent(
      jql
    )}&maxResults=50&fields=summary,status`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Jira API responded ${res.status}`);
    }

    const json = await res.json();
    const issues = (json.issues ?? []).map((issue) => ({
      id: issue.key,
      title: issue.fields?.summary ?? '(no summary)',
      status: issue.fields?.status?.name ?? null,
      timestamp: issue.fields?.updated ?? null,
    }));

    return { issues, error: null };
  } catch (err) {
    const message = err.name === 'AbortError' ? 'Jira request timed out' : err.message;
    return { issues: [], error: message };
  } finally {
    clearTimeout(timeout);
  }
}
