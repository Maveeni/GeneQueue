

## MedTriage Ops



Turn raw lab spreadsheets into instant clinical triage and PII-safe physician escalations—right inside Jira with Atlassian Forge and Rovo.


## Inspiration & The Problem

Diagnostic labs and clinical ops teams already rely on Jira to track specimen runs and physician handoffs, yet the actual lab and genetic test results still arrive as raw `.csv` or `.json` files attached to tickets.

That leaves lab technicians stuck in a slow, error-prone loop:

1. Download and scan dozens of biomarker and genotype rows by hand against reference ranges.
2. Compare follow-up blood draws across separate files just to tell if a patient is getting better or worse.
3. Manually bump ticket priorities and paste results into comments, costing precious minutes on life-threatening values while risking accidental leaks of Protected Health Information (PHI/PII) in Jira email notifications.

We built **MedTriage Ops** so teams never have to leave Jira, or compromise patient privacy, to spot a critical result.

---

## What It Does 

**MedTriage Ops** brings an automated clinical lab triage hub directly into the **Jira Issue Panel**, backed by a safety-guarded **Rovo Clinical Ops Assistant**:

* **Instant CSV & JSON Triage (`Results` Tab):** Automatically reads the latest `.csv` or `.json` lab attachment on a Jira ticket, checks every numeric marker and genetic allele against reference and critical thresholds, and sorts findings by clinical urgency: **Critical** (Red) -> **Abnormal** (Yellow) -> **Normal** (Green).
* **Side-by-Side Sample Comparison (`Compare` Tab):** Compares follow-up draws for the same patient to calculate exact numeric shifts and flag markers that **worsened**, **improved**, or crossed critical limits.
* **Default PII Masking & Audit Trail (`Audit` Tab):** Keeps patient IDs masked by default (`PT-****-001`). When an authorized clinician clicks **Unmask**, the app immediately logs who viewed the record and when in Atlassian Forge Key-Value Storage (`@forge/kvs`).
* **One-Click PII-Safe Escalation:** Sets the ticket priority to `High`, adds the `critical-result` label, and posts a clean `@mention` handoff comment containing **only** the Case ID and urgency level—never patient names or raw DNA variants.
* **Rovo Clinical Ops Assistant:** Summarizes critical abnormalities for physician handoffs, finds open critical cases across the workspace, and runs confirmation-gated escalations—always framed with clear non-diagnostic clinical decision-support guardrails.

---

## How We Built It (Atlassian Forge Architecture)

MedTriage Ops runs **100% on Atlassian Forge** with zero external servers or third-party data egress:

* **Forge UI Kit (`@forge/react`):** Powers a native Jira Issue Panel (`jira:issuePanel`) with color-coded severity lozenges, `Results` / `Compare` / `Audit` tabs, PII masking toggles, an escalation user picker, and clear empty/error states (`EMPTY_FILE`, `PARSE_FAILED`).
* **Deterministic Variance Engine (`src/utils/labParser.js`):** Pure JavaScript parser and diff engine that evaluates both numeric biomarkers and genotype variants through a unified 12-column `.csv` and `.json` schema.
* **Forge Resolvers & Storage (`src/resolvers/` & `@forge/kvs`):** Fetches attachments via Jira REST APIs, saves normalized triage results and tamper-evident audit logs in `@forge/kvs`, and handles priority, label, and comment updates on escalation.
* **Rovo Agent & Actions (`src/rovo/`):** Connects our Rovo agent (`rovo:agent`) to three custom Forge actions (`rovo:action`):
  1. `get-lab-variances` — Pulls stored biomarker anomalies for the current ticket.
  2. `list-critical-cases` — Scans stored records to surface open high-urgency cases.
  3. `escalate-case` — Escalates a critical case only after getting explicit human confirmation.

---

## Challenges We Ran Into

* **Keeping PII Out of Jira Notifications:** Jira automatically emails ticket comments to watchers, so we had to cleanly separate what authorized staff see inside the Forge panel from what gets written to Jira comments or Rovo replies—ensuring raw genetic variants and patient IDs never leak into inboxes.
* **One Schema for Two Very Different Data Types:** Numeric labs rely on four range boundaries (`refLow`, `refHigh`, `critLow`, `critHigh`), while genetic markers check string allele expectations (`Wild-Type`). Designing a single 12-column schema (`docs/schema.md`) let both `.csv` and `.json` files run through one predictable parser.
* **Guardrailing AI in a Clinical Workflow:** Tuning Rovo's instructions so it summarizes complex lab panels clearly while always including a non-diagnostic disclaimer and requiring explicit human confirmation before triggering `escalate-case`.

---

## Accomplishments That We're Proud Of

* Built an end-to-end, zero-egress healthcare triage workflow using only native Atlassian Forge UI Kit, `@forge/kvs`, Jira REST APIs, and Rovo.
* Went beyond static lab tables with multi-sample diffing so clinicians can immediately see whether a patient is stabilizing or deteriorating across draws.
* Embedded privacy-by-design into every step—from masked IDs by default to tamper-evident audit logs for every parse, unmask, and escalation event.

---

## What's Next for MedTriage Ops

* **HL7 FHIR & LIS Webhook Ingestion:** Connect directly to Laboratory Information Systems so structured `DiagnosticReport` payloads automatically create and populate Jira tickets.
* **Department-Specific Clinical Rule Packs:** Add a Forge Admin Page where hospital leads can tailor critical thresholds for specialized units like Oncology, Hematology, or Pharmacogenomics.
* **Automated SLA Escalation Timers:** Use scheduled Forge triggers to alert on-call leads if a `critical-result` ticket goes unacknowledged past a set clinical SLA window.

---
> **Clinical Safety & Synthetic Data Disclaimer:** MedTriage Ops is a workflow and clinical decision-support tool, not a medical diagnostic device. It never issues final clinical diagnoses—all summaries, triage flags, and escalations require licensed physician review and sign-off. All hackathon testing, screenshots, and video demonstrations use 100% synthetic, fictional patient data.

---

Built with: `atlassian-forge`
`jira`
`rovo`
`react`
`javascript`
`node.js` (may be removed if auto-filled na by devpost)


# Try it out
[MedTriage Ops GitHub Repository](https://github.com/Maveeni/PLM-Codegeist_2026-Temporary-Name-)