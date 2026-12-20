/**
 * The functions behind the Rovo agent's actions.
 *
 * A Rovo action is a plain function that receives (payload, context):
 *   payload          the action's inputs, plus payload.context when the user is
 *                    looking at a Jira issue or project
 *   context          who is calling: context.principal.accountId
 *                    (resolvers get context.accountId instead)
 *
 * Whatever a function returns is read by the AI agent and repeated to the user.
 * So nothing returned here may contain a patient ID, a name or a raw lab value.
 *
 * Every function answers with { ok: true, data } or
 * { ok: false, error: { code, message } }, the same shape as our resolvers.
 */
import { escalateCase as escalateStoredCase, getCase } from '../resolvers/cases';
import { AppError, safeResolver } from '../resolvers/errors';
import { searchIssues } from '../resolvers/jira';
import { listPatientIds } from '../resolvers/storage';

const DEFAULT_PROJECT_KEY = 'LAB';
const ESCALATION_REASON = 'Escalated via Rovo after user confirmation';
const MAX_LISTED_CASES = 50;

const ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]+-[0-9]+$/;
// The project key goes into a JQL query, so only real key characters are allowed.
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]{1,9}$/;
// Text shaped like the patient IDs in docs/schema.md and sample-data/, such as
// P-001 or PT-2026-001. This catches patients whose lab file was never parsed.
const PATIENT_ID_SHAPE = 'PT?(?:-[0-9]{3,})+';

/** Lower number = more urgent. Normal rows are not listed. */
const URGENCY = { Critical: 0, Abnormal: 1 };

/** Turns PT-0000-001 into PT-****-001. */
export function maskPatientId(patientId) {
  const match = /^([A-Za-z]+-)(.+)(.{3})$/.exec(String(patientId));
  // An ID in any other shape is hidden completely.
  return match ? `${match[1]}${match[2].replace(/[A-Za-z0-9]/g, '*')}${match[3]}` : '****';
}

/**
 * Masks patient IDs inside free text. IDs we have stored are matched exactly,
 * whatever their format; the shape above covers the rest.
 */
function maskPatientIdsInText(text, knownIds) {
  const known = [...knownIds]
    // Longest first, so an ID is not cut short by another that starts the same way.
    .sort((a, b) => b.length - a.length)
    .map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(
    `(?<![A-Za-z0-9])(?:${[...known, PATIENT_ID_SHAPE].join('|')})(?![A-Za-z0-9])`,
    'gi'
  );
  return text.replace(pattern, maskPatientId);
}

/** Says which way a marker is off, without revealing the value itself. */
function describeDirection(row) {
  if (row.type === 'genotype') {
    return row.value === row.expected ? null : 'genotype mismatch';
  }
  if (typeof row.value !== 'number') {
    return null;
  }
  // A missing limit is null, so check the type before comparing.
  const above = (limit) => typeof limit === 'number' && row.value > limit;
  const below = (limit) => typeof limit === 'number' && row.value < limit;

  if (above(row.critHigh) || above(row.refHigh)) {
    return 'above range';
  }
  if (below(row.critLow) || below(row.refLow)) {
    return 'below range';
  }
  return null;
}

/**
 * The issue key to work on. The agent fills in inputs from the chat and can get
 * them wrong, so fall back to the issue the user is looking at.
 */
function readIssueKey(payload) {
  const candidates = [payload?.issueKey, payload?.context?.jira?.issueKey];
  const issueKey = candidates.find((key) => typeof key === 'string' && ISSUE_KEY_PATTERN.test(key));
  if (!issueKey) {
    throw new AppError('INVALID_INPUT', 'A valid issueKey (such as LAB-1) is required.');
  }
  return issueKey;
}

// Which input an error message is about. Only the field name is ever logged.
const FIELD_IN_MESSAGE = [
  ['issueKey', /issueKey/],
  ['projectKey', /projectKey/],
  ['accountId', /signed in/],
  ['reviewerAccountId', /reviewer/i],
  ['reason', /reason/i],
];

/** Logs which input was rejected, without logging what was in it. */
function logRejectedField(name, error) {
  if (error.code === 'INVALID_INPUT' || error.code === 'UNSAFE_REASON') {
    const field = FIELD_IN_MESSAGE.find(([, pattern]) => pattern.test(error.message))?.[0];
    console.warn(`[${name}] rejected field: ${field ?? 'unknown'}`);
  }
}

/** Gives an action the same error handling as our resolvers. */
const rovoAction = (name, fn) => (payload, context) =>
  safeResolver(name, async (request) => {
    try {
      return await fn(request);
    } catch (error) {
      logRejectedField(name, error);
      throw error;
    }
  })({ payload, context });

export const getLabVariances = rovoAction('getLabVariances', async ({ payload }) => {
  const issueKey = readIssueKey(payload);
  // getCase also checks that this user is allowed to see the issue.
  const labCase = await getCase({ payload: { issueKey } });
  if (!labCase) {
    throw new AppError(
      'NOT_PARSED',
      `${issueKey} hasn't been parsed yet. Open the issue's GeneQueue panel and parse the lab file first.`
    );
  }

  const count = (status) => labCase.rows.filter((row) => row.status === status).length;

  // Build each result field by field, so a new row field can't leak by accident.
  const variances = labCase.rows
    .filter((row) => row.status in URGENCY)
    .sort((a, b) => URGENCY[a.status] - URGENCY[b.status])
    .map((row) => ({
      patient: maskPatientId(row.patientId),
      marker: row.marker,
      type: row.type,
      status: row.status,
      direction: describeDirection(row),
    }));

  return {
    issueKey,
    parsedAt: labCase.parsedAt,
    counts: { critical: count('Critical'), abnormal: count('Abnormal'), normal: count('Normal') },
    variances,
  };
});

export const listCriticalCases = rovoAction('listCriticalCases', async ({ payload }) => {
  const projectKey =
    payload?.projectKey || payload?.context?.jira?.projectKey || DEFAULT_PROJECT_KEY;
  if (typeof projectKey !== 'string' || !PROJECT_KEY_PATTERN.test(projectKey)) {
    throw new AppError('INVALID_INPUT', 'A valid projectKey (such as LAB) is required.');
  }

  const issues = await searchIssues(
    `project = "${projectKey}" AND labels = "critical-result" AND statusCategory != Done ` +
      'ORDER BY priority DESC, updated DESC',
    'summary',
    MAX_LISTED_CASES
  );

  // If this fails, the action fails: better no list than an unmasked one.
  const knownIds = await listPatientIds();

  return {
    projectKey,
    count: issues.length,
    issues: issues.map((issue) => ({
      key: issue.key,
      // People type summaries by hand, so hide anything shaped like a patient ID.
      summary: maskPatientIdsInText(String(issue.fields?.summary ?? ''), knownIds),
    })),
  };
});

export const escalateCase = rovoAction('escalateCase', async ({ payload, context }) => {
  const issueKey = readIssueKey(payload);
  // The reviewer is whoever is chatting with the agent. That ID comes from Forge,
  // never from the agent's inputs.
  const accountId = context?.principal?.accountId;
  return escalateStoredCase({
    payload: { issueKey, reviewerAccountId: accountId, reason: ESCALATION_REASON },
    context: { accountId },
  });
});
