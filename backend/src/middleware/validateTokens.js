import { getIntegrationConfig } from '../lib/config.js';

/**
 * Guard routes that need live activity. If no integration is configured there
 * is nothing to fetch, so we fail fast with a clear, actionable message
 * instead of letting the request proceed and return an empty payload.
 */
export function requireIntegration(req, res, next) {
  const config = getIntegrationConfig();
  if (!config.anyConnected) {
    return res.status(400).json({
      error: 'No integrations connected.',
      detail:
        'Set GITHUB_TOKEN + GITHUB_USERNAME, or LINEAR_API_KEY, or the JIRA_* variables in your environment.',
    });
  }
  req.integrations = config;
  next();
}

/**
 * Guard routes that talk to OpenAI. Without a key the generation step cannot
 * run, so reject early rather than after fetching all the activity.
 */
export function requireOpenAI(req, res, next) {
  if (!process.env.OPENAI_API_KEY) {
    return res.status(400).json({
      error: 'OpenAI is not configured.',
      detail: 'Set OPENAI_API_KEY in your environment to generate standups.',
    });
  }
  next();
}
