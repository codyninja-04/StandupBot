import OpenAI from 'openai';

let openai;
function client() {
  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

const TONE_GUIDANCE = {
  professional:
    'Clean and professional, friendly third-person-ish summary. Complete sentences. No slang.',
  casual: 'First person and relaxed, like talking to a teammate. Light, natural language.',
  bullet:
    'Short scannable bullet points. Each line starts with "- ". Terse, no filler words.',
};

/**
 * Turn the normalised activity object into a compact, human-readable block
 * that we hand to the model. Keeping this deterministic (rather than dumping
 * raw JSON) gives the model cleaner signal and reduces token usage.
 */
function describeActivity(activity) {
  const lines = [];

  for (const c of activity.github?.commits ?? []) {
    lines.push(`Commit in ${c.repo}: ${c.message}`);
  }
  for (const pr of activity.github?.pullRequests ?? []) {
    lines.push(`PR ${pr.status} in ${pr.repo}: ${pr.title}`);
  }
  for (const t of activity.linear?.tickets ?? []) {
    const movement = t.fromStatus && t.toStatus ? ` (${t.fromStatus} → ${t.toStatus})` : '';
    lines.push(`Linear ${t.id}: ${t.title}${movement}`);
  }
  for (const i of activity.jira?.issues ?? []) {
    const status = i.status ? ` [${i.status}]` : '';
    lines.push(`Jira ${i.id}: ${i.title}${status}`);
  }

  return lines;
}

function buildPrompt({ activityLines, tone, includeToday, todayPlan, previousStandups }) {
  const toneNote = TONE_GUIDANCE[tone] ?? TONE_GUIDANCE.professional;

  let styleSection = '';
  if (previousStandups?.length) {
    const examples = previousStandups
      .map(
        (s, idx) =>
          `Example ${idx + 1}:\nYesterday: ${s.yesterday}\nToday: ${s.today}\nBlockers: ${s.blockers}`
      )
      .join('\n\n');
    styleSection = `\n\nHere are the user's previous standups. Match their voice, phrasing, and level of detail:\n${examples}`;
  }

  const todaySection = includeToday
    ? todayPlan
      ? `The user's plan for today: "${todayPlan}". Write the "today" field from this.`
      : 'No explicit plan was given for today. Infer a reasonable "today" from the in-progress work, or keep it brief.'
    : 'Do not invent a plan for today. Set "today" to an empty string.';

  return [
    {
      role: 'system',
      content:
        'You are a developer writing their daily standup. You convert raw engineering ' +
        'activity into a concise, honest standup. Never invent work that is not in the ' +
        'activity. Return strictly valid JSON with keys "yesterday", "today", "blockers". ' +
        'Do not wrap the JSON in markdown.',
    },
    {
      role: 'user',
      content:
        `Tone: ${tone}. ${toneNote}\n\n` +
        `Yesterday's activity:\n${activityLines.join('\n')}\n\n` +
        `${todaySection}\n` +
        `For "blockers", only mention real blockers implied by the activity; otherwise use "None."` +
        styleSection,
    },
  ];
}

/**
 * Generate a standup. Returns { yesterday, today, blockers, raw }.
 * Throws on hard failures (missing key, API error) so the route can 5xx.
 */
export async function generateStandup({
  activity,
  tone = 'professional',
  includeToday = true,
  todayPlan = '',
  previousStandups = [],
}) {
  const activityLines = describeActivity(activity);
  if (activityLines.length === 0) {
    throw new Error('No activity to generate a standup from.');
  }

  const messages = buildPrompt({
    activityLines,
    tone,
    includeToday,
    todayPlan,
    previousStandups,
  });

  const completion = await client().chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.5,
    response_format: { type: 'json_object' },
    messages,
  });

  const content = completion.choices[0]?.message?.content ?? '{}';

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('AI returned malformed JSON.');
  }

  const yesterday = (parsed.yesterday ?? '').toString().trim();
  const today = (parsed.today ?? '').toString().trim();
  const blockers = (parsed.blockers ?? 'None.').toString().trim() || 'None.';

  const raw = [
    `Yesterday: ${yesterday}`,
    today ? `Today: ${today}` : null,
    `Blockers: ${blockers}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { yesterday, today, blockers, raw };
}
