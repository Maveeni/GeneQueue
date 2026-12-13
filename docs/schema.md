# MedTriage Ops — Shared Lab Data Schema

## 1. Parser Entry Point (`src/utils/labParser.js`)
- `parseLab(text: string): LabRow[]` — Accepts raw `.csv` or `.json` file text, validates rows, classifies severity, and returns rows sorted `Critical` -> `Abnormal` -> `Normal`.
- `diffSamples(previousRows: LabRow[], currentRows: LabRow[]): MarkerDiff[]` — Compares two parsed draws by `marker` to report value deltas and severity trends (`worsened`, `improved`, `unchanged`, `new`, `removed`).

## 2. Input Format (12 Columns — CSV or JSON)
1. `patientId` (string, `/^[A-Za-z0-9._-]{1,64}$/`, e.g. `P-001`) — No real names.
2. `sampleId` (string, e.g. `S-A001`)
3. `collectedAt` (string, ISO 8601 timestamp, e.g. `2026-12-10T08:00:00Z`)
4. `marker` (string, e.g. `Potassium`, `CYP2C19`)
5. `type` (`"numeric"` | `"genotype"`)
6. `value` (number for `numeric`, string for `genotype`)
7. `unit` (string for `numeric`, empty/null for `genotype`)
8. `refLow` (number | null)
9. `refHigh` (number | null)
10. `critLow` (number | null)
11. `critHigh` (number | null)
12. `expected` (string | null — required for `genotype`, null for `numeric`)

## 3. Classification & Error Rules
- **Critical:** Numeric `value <= critLow` or `value >= critHigh`
- **Abnormal:** Numeric outside `refLow`–`refHigh` (not Critical), or genotype `value !== expected`
- **Normal:** Numeric within `refLow`–`refHigh`, or genotype `value === expected`
- **Null rule:** Any field that does not apply to a row is normalized to `null` (never `""` or `undefined`).
- **Empty vs. Invalid:** Blank or header-only files return `[]` (mapped by backend to `EMPTY_FILE`); malformed rows throw an `Error` (mapped by backend to `PARSE_FAILED`).
