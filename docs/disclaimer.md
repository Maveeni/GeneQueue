# MedTriage Ops

**Clinical Lab Triage & Variance Analysis Hub for Jira + Rovo**  
*Built on Atlassian Forge for Atlassian Codegeist 2026 — Apps for Specialized Industries & Best Agents (Rovo)*

> **Clinical Safety & Privacy Disclaimer:** MedTriage Ops is a clinical operations workflow and decision-support tool, **not** a medical diagnostic device. It never issues final clinical diagnoses—all summaries, classifications, and escalations require licensed physician review and sign-off. All sample datasets and demonstrations use **100% synthetic, fictional patient data**.

> Read the full [Clinical Safety & Privacy Disclaimer](./docs/disclaimer.md).

---

## What Is MedTriage Ops?

Clinical diagnostic laboratories frequently track patient test panels inside Jira or Jira Service Management, where results arrive as raw `.csv` or `.json` spreadsheets. Technicians must manually scan rows for out-of-range biomarkers, compare follow-up draws by hand, and copy-paste summaries to alert physicians—slowing down urgent cases and risking accidental patient data (PII) exposure in ticket comments.

**MedTriage Ops** brings automated lab triage directly into the **Jira Issue Panel** and pairs it with a context-aware **Rovo Clinical Ops Assistant**:
- **Auto-Sort Results Tab:** Parses attached `.csv` and `.json` lab panels, evaluates numeric thresholds (`refLow`/`refHigh`, `critLow`/`critHigh`) and genotype expectations (`Wild-Type`), and pins **Critical** results to the top in red, followed by **Abnormal** (yellow) and **Normal** (green).
- **Multi-Sample Compare Tab:** Diffs sequential draws for the same patient to highlight marker deltas and severity shifts (`worsened`, `improved`, `unchanged`).
- **Privacy-First PII Masking:** Masks patient identifiers by default (e.g., `PT-****-001`) with an explicit **Unmask** toggle.
- **Immutable Audit Trail (`@forge/kvs`):** Logs who parsed a file, unmasked a patient ID, or triggered an escalation, with timestamps.
- **PII-Safe Physician Escalation:** Updates ticket priority to `High`, adds the `critical-result` label, and posts an `@mention` alert containing **only** the Case ID and urgency tier—never raw DNA variants or patient names.
- **Rovo Clinical Ops Assistant:** Answers natural-language triage queries using live Forge actions (`get-lab-variances`, `list-critical-cases`, and confirmation-gated `escalate-case`).

---

## Installation & Setup (Judges & Evaluators)

### Option A: One-Click Install Link (Production Build)
1. Click the **MedTriage Ops Install Link** provided on the Devpost submission page.
2. Select your target Atlassian Cloud site (with **Jira** enabled) and click **Accept** to grant the required Forge scopes.
3. Navigate to any Jira project (or create a dedicated project with key **`LAB`**) and open any work item.
4. Click the **MedTriage Ops** button beneath the issue summary to launch the panel.

### Option B: Local Developer Deployment (Atlassian Forge CLI)
1. **Prerequisites:** Node.js 20+, `@forge/cli` installed globally (`npm install -g @forge/cli`), and an active Atlassian Developer account (`forge login`).
2. **Clone & Install Dependencies:**
   ```bash
   git clone [https://github.com/Maveeni/PLM-Codegeist_2026-Temporary-Name-.git](https://github.com/Maveeni/PLM-Codegeist_2026-Temporary-Name-.git)
   cd PLM-Codegeist_2026-Temporary-Name-
   npm install
   ```
3. **Deploy & Install to Your Development Site:**
   ```bash
   forge deploy -e development
   forge install -e development
   ```
4. Follow the interactive prompt to select **Jira** and enter your Atlassian site URL.

---

## Step-by-Step Testing Guide with Sample Files

All synthetic test files are located in the [`sample-data/`](./sample-data) directory and follow the schema documented in [`docs/schema.md`](./docs/schema.md).

### 1. Single-Sample Critical Triage (`patient_001_critical.csv` or `.json`)
1. Open or create a Jira ticket (e.g., `LAB-1` on a fresh site) with Priority set to `Medium`.
2. Drag and drop [`sample-data/patient_001_critical.csv`](./sample-data/patient_001_critical.csv) (or [`sample-data/patient_001_critical.json`](./sample-data/patient_001_critical.json)) onto the ticket's **Attachments** section.
3. Click **MedTriage Ops** beneath the ticket title to open the issue panel.
4. **Verify Results Tab:** Confirm 7 rows appear sorted by severity—**Critical** (`Potassium`, `Hemoglobin`) in red at the top, **Abnormal** (`MTHFR_C677T`, `BRCA1`, `Glucose`) in yellow, and **Normal** (`CYP2D6`, `WBC`) in green.
5. **Verify PII Masking & Audit Log:** Confirm the Patient ID displays masked (`PT-****-001`). Click **Unmask** to reveal `PT-2026-001`, then open the **Audit** tab to verify timestamped entries for both the file parse and unmask action.

### 2. Abnormal & Normal Baselines (`patient_002_abnormal.csv` & `patient_003_normal.csv`)
- Attach [`sample-data/patient_002_abnormal.csv`](./sample-data/patient_002_abnormal.csv) to a second ticket (`LAB-2`) to verify warning-only triage (Yellow/Green rows, zero Critical flags).
- Attach [`sample-data/patient_003_normal.csv`](./sample-data/patient_003_normal.csv) to a third ticket (`LAB-3`) to verify an all-Normal baseline panel (Green rows only).

### 3. Multi-Sample Longitudinal Comparison (`patient_004` & `patient_005`)
1. Create a ticket (`LAB-4`) and attach all three sequential files for `PT-2026-004`:
   - [`sample-data/patient_004_sample1_baseline.csv`](./sample-data/patient_004_sample1_baseline.csv)
   - [`sample-data/patient_004_sample2_followup.csv`](./sample-data/patient_004_sample2_followup.csv)
   - [`sample-data/patient_004_sample3_critical.csv`](./sample-data/patient_004_sample3_critical.csv)
2. Open **MedTriage Ops** and switch to the **Compare** tab to verify marker deltas and `worsened` trend flags across draws.
3. *(Optional)* Repeat on another ticket (`LAB-5`) using [`sample-data/patient_005_sample1_initial.csv`](./sample-data/patient_005_sample1_initial.csv) and [`sample-data/patient_005_sample2_improved.csv`](./sample-data/patient_005_sample2_improved.csv) to verify `improved` recovery trends.

### 4. PII-Safe Physician Escalation
1. On your critical ticket (`LAB-1`), click **Escalate** and select a reviewing user.
2. Confirm that Jira automatically updates the ticket **Priority** to **High**, adds the **`critical-result`** label, logs the action in the **Audit** tab, and posts a comment alerting the reviewer using **only** the Case ID and urgency tier (zero raw patient identifiers or biomarker values).

### 5. Rovo Clinical Ops Assistant
1. Click **Ask Rovo** in the top Jira navigation bar and select **MedTriage Clinical Ops Assistant**.
2. Ask: *"Summarize critical abnormalities in LAB-1 for physician handoff."*
   - Rovo invokes `get-lab-variances` and generates a structured decision-support summary complete with a non-diagnostic disclaimer.
3. Ask: *"List all critical cases."*
   - Rovo invokes `list-critical-cases` to surface urgent tickets across the project.
4. Confirm when Rovo offers to escalate a critical case—Rovo gates `escalate-case` behind explicit user confirmation before modifying the Jira issue.

