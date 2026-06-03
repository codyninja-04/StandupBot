import { fetchGithubActivity } from '../services/githubService.js';
import { fetchLinearActivity } from '../services/linearService.js';
import { fetchJiraActivity } from '../services/jiraService.js';
import { getIntegrationConfig } from './config.js';

/**
 * Deduplicate items that describe the same work. We key commits/PRs by a
 * normalised title and tickets by their id, since the same ticket can surface
 * from both a commit message reference and the ticket tracker itself.
 */
function dedupeByKey(items, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = keyFn(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

const normalise = (s) => (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Fetch activity from every connected source in parallel and merge into the
 * unified shape the API returns. Each source degrades independently: a failing
 * source contributes an `error` string but does not break the others.
 */
export async function getUnifiedActivity() {
  const config = getIntegrationConfig();

  const [github, linear, jira] = await Promise.all([
    config.github
      ? fetchGithubActivity()
      : Promise.resolve({ commits: [], pullRequests: [], error: null }),
    config.linear
      ? fetchLinearActivity()
      : Promise.resolve({ tickets: [], error: null }),
    config.jira ? fetchJiraActivity() : Promise.resolve({ issues: [], error: null }),
  ]);

  github.commits = dedupeByKey(github.commits, (c) => `${c.repo}:${normalise(c.message)}`);
  github.pullRequests = dedupeByKey(
    github.pullRequests,
    (p) => `${p.repo}:${normalise(p.title)}`
  );
  linear.tickets = dedupeByKey(linear.tickets, (t) => t.id);
  jira.issues = dedupeByKey(jira.issues, (i) => i.id);

  const activityCount =
    github.commits.length +
    github.pullRequests.length +
    linear.tickets.length +
    jira.issues.length;

  const errors = [
    github.error && `github: ${github.error}`,
    linear.error && `linear: ${linear.error}`,
    jira.error && `jira: ${jira.error}`,
  ].filter(Boolean);

  return {
    activity: { github, linear, jira },
    activityCount,
    errors,
  };
}
