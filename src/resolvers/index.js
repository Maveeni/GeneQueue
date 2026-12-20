import Resolver from '@forge/resolver';
import { escalateCase, getAudit, getCase, getPatientHistory, logAction, parseAttachment } from './cases';
import { safeResolver } from './errors';

const resolver = new Resolver();

// Lab case resolvers. Inputs and outputs are documented in docs/backend-api.md.
// safeResolver turns any error into { ok: false, error: { code, message } }.
Object.entries({ parseAttachment, getCase, getPatientHistory, getAudit, logAction, escalateCase }).forEach(
  ([name, fn]) => resolver.define(name, safeResolver(name, fn))
);

export const handler = resolver.getDefinitions();
