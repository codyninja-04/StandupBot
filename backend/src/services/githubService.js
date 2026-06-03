import { Octokit } from '@octokit/rest';
import { lookbackDate } from '../lib/config.js';

let octokit;
function client() {
  if (!octokit) {
    octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  }
  return octokit;
}

// Commit messages that carry no real information for a standup.
const NOISE_MESSAGES = new Set(['wip', 'fix', 'fixes', 'fixup', 'tmp', 'temp', 'cleanup', 'wip.']);

function isMeaningfulCommit(message) {
  if (!message) return false;
  // Only consider the first line (the subject) of the commit message.
  const subject = message.split('\n')[0].trim().toLowerCase();
  if (subject.length < 4) return false;
  if (NOISE_MESSAGES.has(subject)) return false;
  return true;
}

/**
 * Check the GitHub rate limit before issuing real requests. We read the
 * dedicated rate_limit endpoint (which itself does not count against the
 * limit) and throw a clear error rather than letting downstream calls fail
 * with a cryptic 403.
 */
async function assertRateLimit() {
  try {
    const { data } = await client().rateLimit.get();
    const search = data.resources?.search;
    const core = data.resources?.core;
    if (core && core.remaining === 0) {
      const resetAt = new Date(core.reset * 1000).toISOString();
      throw new Error(`GitHub core rate limit exhausted. Resets at ${resetAt}.`);
    }
    if (search && search.remaining === 0) {
      const resetAt = new Date(search.reset * 1000).toISOString();
      throw new Error(`GitHub search rate limit exhausted. Resets at ${resetAt}.`);
    }
  } catch (err) {
    // If the rate_limit probe itself fails, surface it but don't mask it as a
    // limit problem — let fetchActivity decide how to degrade.
    if (err.message?.startsWith('GitHub')) throw err;
    throw new Error(`Unable to reach GitHub: ${err.message}`);
  }
}

async function fetchCommits(username, sinceIso) {
  // Search commits authored by the user since the lookback window.
  const q = `author:${username} author-date:>=${sinceIso}`;
  const { data } = await client().search.commits({
    q,
    sort: 'author-date',
    order: 'desc',
    per_page: 50,
  });

  return data.items
    .filter((item) => isMeaningfulCommit(item.commit?.message))
    .map((item) => ({
      repo: item.repository?.name ?? 'unknown',
      message: item.commit.message.split('\n')[0].trim(),
      sha: item.sha.slice(0, 7),
      url: item.html_url,
      timestamp: item.commit.author?.date ?? null,
    }));
}

async function fetchPullRequests(username, sinceIso) {
  // Search PRs the user authored or reviewed that were updated in the window.
  const q = `type:pr involves:${username} updated:>=${sinceIso}`;
  const { data } = await client().search.issuesAndPullRequests({
    q,
    sort: 'updated',
    order: 'desc',
    per_page: 30,
  });

  return data.items.map((pr) => {
    const repo = pr.repository_url?.split('/').slice(-1)[0] ?? 'unknown';
    const authoredByUser = pr.user?.login?.toLowerCase() === username.toLowerCase();
    let status;
    if (pr.state === 'closed') {
      status = pr.pull_request?.merged_at ? 'merged' : 'closed';
    } else {
      status = authoredByUser ? 'opened' : 'reviewed';
    }
    return {
      repo,
      title: pr.title,
      status,
      url: pr.html_url,
      timestamp: pr.updated_at,
    };
  });
}

/**
 * Fetch GitHub activity (commits + PRs) for the last `LOOKBACK_HOURS`.
 * Returns a normalised shape and never throws — on failure it returns an
 * `error` field so one failing source cannot block the others.
 */
export async function fetchGithubActivity() {
  const username = process.env.GITHUB_USERNAME;
  const sinceIso = lookbackDate().toISOString().split('T')[0]; // YYYY-MM-DD for search qualifiers

  try {
    await assertRateLimit();
    const [commits, pullRequests] = await Promise.all([
      fetchCommits(username, sinceIso),
      fetchPullRequests(username, sinceIso),
    ]);
    return { commits, pullRequests, error: null };
  } catch (err) {
    return { commits: [], pullRequests: [], error: err.message };
  }
}
