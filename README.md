# GeneQueue

**Clinical Lab Triage & Variance Analysis Hub for Jira + Rovo**  
*Built 100% on Atlassian Forge for Atlassian Codegeist 2026 — Apps for Specialized Industries & Best Agents (Rovo)*

> **Clinical Safety & Privacy Disclaimer:** GeneQueue is a clinical operations workflow and decision-support tool, **not** a medical diagnostic device. It never issues final clinical diagnoses—all summaries, classifications, and escalations require licensed physician review and sign-off. All sample datasets and demonstrations use **100% synthetic, fictional patient data**.  
> Read the full [Clinical Safety & Privacy Disclaimer](./docs/disclaimer.md).

---

## What Is GeneQueue?

Clinical diagnostic laboratories frequently track patient test panels inside Jira or Jira Service Management, where results arrive as raw `.csv` or `.json` spreadsheets. Technicians must manually scan rows for out-of-range biomarkers, compare follow-up draws by hand, and copy-paste summaries to alert physicians—slowing down urgent cases and risking accidental patient data (PII) exposure in ticket comments.

**GeneQueue** brings automated lab triage directly into the **Jira Issue Panel** and pairs it with a context-aware **Rovo Clinical Ops Assistant**:
- **Auto-Sort Results Tab:** Parses the newest attached `.csv` or `.json` lab panel on an issue, evaluates numeric thresholds (`refLow`/`refHigh`, `critLow`/`critHigh`) and genotype expectations (`Wild-Type`), and pins **Critical** results to the top in red, followed by **Abnormal** (yellow) and **Normal** (green).
- **Multi-Sample Compare Tab:** Looks up a patient's parsed history across Jira tickets the user can access and diffs sequential draws to highlight numeric deltas and severity shifts (`worsened`, `improved`, `unchanged`, `new`, `removed`).
- **Privacy-First PII Masking:** Masks patient identifiers by default (e.g., `PT-****-001`) with an explicit **Unmask** toggle that logs to storage before revealing the full ID.
- **Tamper-Evident Audit Trail (`@forge/kvs`):** Logs who parsed a file, unmasked a patient ID, or triggered an escalation, with timestamps.
- **PII-Safe Physician Escalation:** Blocks escalation reasons that repeat patient IDs, sample IDs, or lab values (`UNSAFE_REASON`), raises ticket priority to `High` (without downgrading higher priorities), adds the `critical-result` label, and posts an `@mention` alert containing **only** the Case ID, Critical marker count, and safe reason—never raw DNA variants or patient names.
- **Rovo Clinical Ops Assistant:** Answers natural-language triage queries using live Forge actions (`get-lab-variances`, `list-critical-cases`, and confirmation-gated `escalate-case`) with masked patient IDs, no raw values, and built-in clinical safety disclaimers.

---

## Architecture & Repository Layout

- **Frontend (`src/frontend/`):** Forge UI Kit (`@forge/react`) Issue Panel with **Results**, **Compare**, and **Audit** tabs plus **Escalate Critical Case** modal.
- **Parser & Diff Engine (`src/utils/labParser.js`):** Pure JavaScript CSV/JSON parser, threshold/genotype evaluator, urgency sorter, and `diffSamples()` comparator ([`docs/schema.md`](./docs/schema.md)).
- **Backend & Storage (`src/resolvers/`):** `.asUser()` Jira REST API v3 resolvers and `@forge/kvs` storage ([`docs/backend-api.md`](./docs/backend-api.md)).
- **Rovo AI (`src/rovo/`):** `rovo:agent` (`clinical-ops-assistant`) and 3 Forge actions (`get-lab-variances`, `list-critical-cases`, `escalate-case`) with offline unit tests (`src/rovo/__tests__/`).
- **Synthetic Datasets (`sample-data/`):** 100% fictional CSV and JSON lab files for testing.

---

## Installation & Setup (Judges & Evaluators)

### Option A: One-Click Install Link (Production Build)
1. Click the [**Install GeneQueue on Jira (Production)**](https://developer.atlassian.com/console/install/4a43cfa2-8364-47ef-80ae-64348c44cb14?signature=AYABeAM9yWYOiJKH2YKw7Z9hdQcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBGJlRJ3W0cuCGKEQ0f3%2FouwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDDyZrh7SNrKrrQ9rygIBEIA7MxIy2SmtTQ94QTULI3Fjke9ISW8s0sfPs5R8WH5ukEJMUMoapdtWLvT%2F7GcXCVQXYUNDQTYipY76guEAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFd3eKkr8%2FujOgIsX41A9cSAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMwhGdElWPcx916L4zAgEQgDuPHfY6ypIBZDWou6Jf8jhJ7bjeyFFDPB0ENXWbbhdLiyPUBAMaYV7e1J9AENsTIDUm%2BTcL3MkzPYK%2BDAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAQZQX0SRixhmuuXv5zGSD40AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAx0BK8YBVTwGvdtiTsCARCAO2VV6NLz7%2BSRb329sJgOFoOU1U2Q7zyZgRer01ctggWVsrQFxEyBLvCWuMeXhMUnaV0MJJFXKkThWGUlAgAAAAAMAAAQAAAAAAAAAAAAAAAAAAneohucPLsuHeOkZrVV%2B8X%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL91FUemKvdaXaFvWGc2MvTLlPBP9kjMvcHjzTm%2Bi34lkq8w6xM%2FxNtPVfXFsSJWOIbnxTAoTBJGYkC8Xwy8uCQMaY%3D&product=jira) link.
2. Select your target Atlassian Cloud site (with **Jira** enabled) and click **Accept** to grant the required Forge scopes (`storage:app`, `read:jira-work`, `write:jira-work`, `read:jira-user`).
3. Navigate to any Jira project (recommended project key: **`LAB`**, with the **Priority** field enabled on the `Task` layout and default priority set to `Medium`) and open any work item.
4. Click the **Apps** icon beneath the issue summary and open **GeneQueue**.

### Option B: Local Developer Deployment (Atlassian Forge CLI)
1. **Prerequisites:** Node.js 20+, `@forge/cli` installed globally (`npm install -g @forge/cli`), and an active Atlassian Developer account (`forge login`).
2. **Clone & Install Dependencies:**
   ```bash
   git clone https://github.com/Maveeni/GeneQueue.git
   cd GeneQueue
   npm install
   ```
3. **Register (for your own Atlassian site), Deploy & Install:**
   ```bash
   forge register
   forge deploy -e development
   forge install -e development
   ```
4. Follow the prompt to select **Jira** and enter your Atlassian site URL.

### Automated Verification Tests
```bash
npm run lint
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/labParser.test.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --import ./src/rovo/__tests__/setup.mjs --test "src/rovo/__tests__/*.test.mjs"
```

---

## Step-by-Step Testing Guide with Sample Files

All synthetic test files are located in [`sample-data/`](./sample-data) and follow the locked 12-field schema in [`docs/schema.md`](./docs/schema.md).

### 1. Single-Sample Critical Triage (`.csv` or `.json`)
1. Create a Jira ticket (e.g., `LAB-1`) with Priority set to `Medium`.
2. Attach [`sample-data/patient_001_critical.csv`](./sample-data/patient_001_critical.csv) (or test JSON parsing with [`sample-data/patient_json_try.json`](./sample-data/patient_json_try.json)).
3. Open the **GeneQueue** issue panel and click **Parse Lab File**.
4. **Verify Results Tab:** Confirm 7 rows appear sorted by severity—**Critical** (`Potassium`, `Hemoglobin`) in red at the top, **Abnormal** (`MTHFR_C677T`, `BRCA1`, `Glucose`) in yellow, and **Normal** (`CYP2D6`, `WBC`) in green.
5. **Verify PII Masking & Audit Log:** Confirm the Patient ID displays masked (`PT-****-001`). Click **Unmask** to reveal `PT-2026-001`, then switch to the **Audit** tab (click **Refresh**) to verify timestamped entries for both `parse` and `unmask`.

### 2. Abnormal & Normal Baselines (`patient_002_abnormal.csv` & `patient_003_normal.csv`)
- Attach [`sample-data/patient_002_abnormal.csv`](./sample-data/patient_002_abnormal.csv) to a second ticket (`LAB-2`) and click **Parse Lab File** to verify Abnormal/Normal triage (zero Critical flags; Escalate button stays hidden).
- Attach [`sample-data/patient_003_normal.csv`](./sample-data/patient_003_normal.csv) to a third ticket (`LAB-3`) and click **Parse Lab File** to verify an all-Normal baseline panel (Green rows only).

### 3. Multi-Sample Longitudinal Comparison (`patient_004` & `patient_005`)
Each Jira ticket stores one parsed draw, and **Compare** diffs sequential tickets belonging to the same patient:
1. Create **two or three separate tickets** for `PT-2026-004`, attaching one file to each and clicking **Parse Lab File** on each:
   - Ticket 1 (Baseline): [`sample-data/patient_004_sample1_baseline.csv`](./sample-data/patient_004_sample1_baseline.csv)
   - Ticket 2 (Follow-Up): [`sample-data/patient_004_sample2_followup.csv`](./sample-data/patient_004_sample2_followup.csv)
   - Ticket 3 (Critical): [`sample-data/patient_004_sample3_critical.csv`](./sample-data/patient_004_sample3_critical.csv)
2. On the newest ticket, switch to the **Compare** tab to verify numeric deltas and `worsened` trend badges across draws.
3. *(Optional)* Repeat across two separate tickets using [`sample-data/patient_005_sample1_initial.csv`](./sample-data/patient_005_sample1_initial.csv) and [`sample-data/patient_005_sample2_improved.csv`](./sample-data/patient_005_sample2_improved.csv) to verify `improved` recovery trends.

### 4. PII-Safe Physician Escalation
1. On a parsed critical ticket (e.g., `LAB-1`), click **Escalate Critical Case** and select a reviewing physician.
2. *(Optional PII Blocker Test)* Try typing a patient ID or numeric lab value (e.g., `Potassium 6.4 for PT-2026-001`) into the reason field—GeneQueue blocks it with `UNSAFE_REASON`.
3. Enter a clean operational reason (e.g., *"Urgent physician sign-off requested"*) and click **Confirm Escalation**.
4. Refresh Jira and confirm **Priority** rose to **High**, the **`critical-result`** label was added, an `escalate` entry was logged in the **Audit** tab, and a comment `@mentioned` the reviewer with **only** the Case ID, Critical marker count, and safe reason.

### 5. Rovo Clinical Ops Assistant
1. Click **Ask Rovo** in the top Jira navigation bar → click **`Rovo ⌄`** → select **`Rovo Clinical Ops Assistant`**.
2. Ask: *"What are the lab variances on LAB-1?"*
   - Rovo invokes `get-lab-variances` and returns masked patient IDs and direction-only summaries (no raw values or DNA sequences).
3. Ask: *"Which LAB cases have open critical results?"*
   - Rovo invokes `list-critical-cases` to list open `critical-result` tickets with masked patient IDs in summaries.
4. Ask: *"Escalate LAB-1"*
   - Rovo states the issue key, includes the clinical safety disclaimer, and requires **explicit user confirmation** before invoking `escalate-case`.
