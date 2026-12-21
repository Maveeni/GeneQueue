# GeneQueue — Demo Video Script & Shot List

**Target Runtime:** ~4 minutes (brisk pacing, strictly under the 5:00 Codegeist limit)  
**Narrator:** Keizy (Pitch Lead) | **Screen Capture:** Mitz (Video Lead)  
**Recording Rule:** Voiceover + clean UI screen capture on the production build (no copyrighted music, 100% synthetic data only).  
**Demo Tickets:** `LAB-11` (`PT-2026-001` Critical Panel) and `LAB-12 and LAB-13` (`PT-2026-004` Multi-Sample Follow-Up).

---

## 0:00 – 0:25 | The Persona Hook & Context Gap
* **Visual:** Open immediately on a realistic clinical scene: a Jira ticket (`LAB-11`) with a raw `.csv` attachment open beside it—hundreds of cramped numbers and genetic codes. Quick zoom-in on a critical Potassium value (`6.4`) buried in row 6, then cut to the clean **GeneQueue** title card.
* **Voiceover:**  
  "Imagine you're a clinical lab coordinator on night shift. A patient's blood and DNA panel lands in Jira—buried inside a raw CSV attachment. Right now, a life-threatening Potassium spike is hiding on row six, while sensitive patient identifiers sit exposed in plain text. Your team has the data, but not the context to act fast—or safely. Meet **GeneQueue**: automated clinical variance triage and Rovo decision support, built 100% on Atlassian Forge."

---

## 0:25 – 1:15 | Act 1: Instant Context in the Jira Issue Panel (`LAB-11`)
* **Visual:** Inside **`LAB-11`**, click **GeneQueue** right below the title. Capture the split-second transition from raw attachment to the color-coded **Results** tab (`Critical` red at top, `Abnormal` yellow, `Normal` green). Briefly highlight the `6.4 mmol/L` Potassium flag and `BRCA1` variant row.
* **Voiceover:**  
  "Let's see how GeneQueue turns raw files into immediate clinical context—without ever leaving Jira. When we open **GeneQueue** on ticket `LAB-11`, our Forge parser reads the attached panel, evaluates every numeric biomarker against reference and critical thresholds, and checks genetic variants against wild-type baselines. Within seconds, critical anomalies—high Potassium and low Hemoglobin—are pinned to the top in red, abnormal genetic variants like `BRCA1` are flagged in yellow, and normal baselines are grouped cleanly below."

---

## 1:15 – 1:50 | Act 2: Privacy-by-Design & Tamper-Evident Audit (`LAB-11`)
* **Visual:** Cursor highlights `PT-****-001` at the top of the panel. Click **Unmask** to reveal `PT-2026-001`, then click directly into the **Audit** tab to show the live timestamped log stored in Forge Key-Value Storage.
* **Voiceover:**  
  "In healthcare, speed means nothing without trust. By default, GeneQueue masks patient identifiers as `PT-****-001` to prevent accidental exposure during screen shares or handoffs. When an authorized coordinator clicks **Unmask**, the full synthetic ID `PT-2026-001` appears—and switching to the **Audit** tab shows a tamper-evident log stored natively in Forge Key-Value Storage, recording who parsed the file, who unmasked the record, and when."

---

## 1:50 – 2:30 | Act 3: Longitudinal Trend Detection (`LAB-12 and LAB-13`)
* **Visual:** Switch to multi-sample ticket **`LAB-12 and LAB-13`** (`PT-2026-004`). Open **GeneQueue** and click the **Compare** tab. Highlight the numeric delta column and the `Worsened` / `Critical` progression across `SMP-01`, `SMP-02`, and `SMP-03`.
* **Voiceover:**  
  "A single lab draw is only a snapshot; clinicians need longitudinal context to spot deterioration early. Opening ticket `LAB-12 and LAB-13`, which holds three sequential draws for a follow-up patient, we jump to the **Compare** tab. GeneQueue automatically diffs the latest draw against prior baselines, calculating exact numeric deltas and highlighting markers that crossed from Normal to Abnormal to Critical—so care teams catch downward trends before they become emergencies."

---

## 2:30 – 3:10 | Act 4: Zero-Leak Physician Escalation (`LAB-11`)
* **Visual:** Return to **`LAB-11`** (show Jira Priority at `Medium`). Click **Escalate**, pick the reviewing physician in the user picker, and confirm. Show Jira's **Priority** flip to **`High`**, the **`critical-result`** label appear, and pan down to the newly posted `@mention` comment showing only Case ID and urgency.
* **Voiceover:**  
  "Once a critical result is verified, escalating it shouldn't leak Protected Health Information into email notifications. Clicking **Escalate** lets the coordinator assign the on-call physician in one step. Automatically, GeneQueue raises ticket priority to **High**, tags it `critical-result`, logs the action in the Audit trail, and posts a clean `@mention` handoff comment containing **only** the Case ID and urgency tier—never patient names or raw DNA variants."

---

## 3:10 – 4:00 | Act 5: Guardrailed Rovo Assistant & Confident Close
* **Visual:** Open **Ask Rovo** -> **MedTriage Clinical Ops Assistant**. Type: *"Summarize critical abnormalities in LAB-11 for physician handoff."* Highlight the non-diagnostic disclaimer and explicit confirmation prompt before `escalate-case`. Cut to a crisp architecture & closing slide (*100% Atlassian Forge • Zero External Egress • Human-in-the-Loop Rovo*).
* **Voiceover:**  
  "Finally, clinicians can query and act across cases using our **Rovo Clinical Ops Assistant**. Asking Rovo to summarize `LAB-11` triggers our custom `get-lab-variances` action—delivering a concise handoff brief paired with a clear non-diagnostic disclaimer, while requiring explicit human confirmation before running `escalate-case`. Built entirely on Atlassian Forge UI Kit, Key-Value Storage, and Rovo with zero external data egress, GeneQueue gives clinical teams the context to triage faster and ship care with confidence. Because when every minute counts, your tools shouldn't bury the signal—they should surface the context. GeneQueue: faster triage, safer handoffs, built on Forge."
