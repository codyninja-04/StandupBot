import { lookbackDate } from '../lib/config.js';

const LINEAR_API = 'https://api.linear.app/graphql';
const TIMEOUT_MS = 10_000;

// Fetch issues assigned to the authenticated user that were updated within the
// lookback window. We pull current + previous state so we can show movement.
const QUERY = `
  query RecentlyUpdatedIssues($since: DateTimeOrDuration!) {
    viewer {
      assignedIssues(
        filter: { updatedAt: { gt: $since } }
        first: 50
        orderBy: updatedAt
      ) {
        nodes {
          identifier
          title
          updatedAt
          state { name type }
          history(first: 1) {
            nodes {
              fromState { name }
              toState { name }
            }
          }
        }
      }
    }
  }
`;

/**
 * Fetch Linear ticket activity for the last `LOOKBACK_HOURS`.
 * Normalised, never throws — returns an `error` field on failure so a Linear
 * outage cannot block GitHub/Jira.
 */
export async function fetchLinearActivity() {
  const since = lookbackDate().toISOString();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(LINEAR_API, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: process.env.LINEAR_API_KEY,
      },
      body: JSON.stringify({ query: QUERY, variables: { since } }),
    });

    if (!res.ok) {
      throw new Error(`Linear API responded ${res.status}`);
    }

    const json = await res.json();
    if (json.errors?.length) {
      throw new Error(json.errors.map((e) => e.message).join('; '));
    }

    const nodes = json.data?.viewer?.assignedIssues?.nodes ?? [];
    const tickets = nodes.map((node) => {
      const lastChange = node.history?.nodes?.[0];
      return {
        id: node.identifier,
        title: node.title,
        fromStatus: lastChange?.fromState?.name ?? null,
        toStatus: lastChange?.toState?.name ?? node.state?.name ?? null,
        timestamp: node.updatedAt,
      };
    });

    return { tickets, error: null };
  } catch (err) {
    const message = err.name === 'AbortError' ? 'Linear request timed out' : err.message;
    return { tickets: [], error: message };
  } finally {
    clearTimeout(timeout);
  }
}
