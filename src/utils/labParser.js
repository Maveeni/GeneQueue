const SEVERITY_RANK = {
  Critical: 0,
  Abnormal: 1,
  Normal: 2,
};

const PATIENT_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

const REQUIRED_COLUMNS = [
  'patientId',
  'sampleId',
  'collectedAt',
  'marker',
  'type',
  'value',
];

function parseCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  if (inQuotes) {
    throw new Error('Unclosed quote in CSV row.');
  }

  cells.push(current.trim());
  return cells;
}

function parseOptionalNumber(raw, fieldName) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return null;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid numeric bound for ${fieldName}.`);
  }
  return num;
}

function classifyNumeric(value, refLow, refHigh, critLow, critHigh) {
  if ((critLow !== null && value <= critLow) || (critHigh !== null && value >= critHigh)) {
    return 'Critical';
  }
  if ((refLow !== null && value < refLow) || (refHigh !== null && value > refHigh)) {
    return 'Abnormal';
  }
  return 'Normal';
}

function normalizeRow(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Row must be an object.');
  }

  const patientId = String(raw.patientId ?? '').trim();
  const sampleId = String(raw.sampleId ?? '').trim();
  const collectedAt = String(raw.collectedAt ?? '').trim();
  const marker = String(raw.marker ?? '').trim();
  const type = String(raw.type ?? '').trim().toLowerCase();

  if (!PATIENT_ID_PATTERN.test(patientId)) {
    throw new Error('Invalid or missing patientId.');
  }
  if (!sampleId || !collectedAt || !marker) {
    throw new Error('Missing required metadata (sampleId, collectedAt, or marker).');
  }
  if (type !== 'numeric' && type !== 'genotype') {
    throw new Error(`Unsupported marker type: ${type}`);
  }

  if (type === 'numeric') {
    if (raw.value === undefined || raw.value === null || String(raw.value).trim() === '') {
      throw new Error('Missing numeric value.');
    }
    const value = Number(raw.value);
    if (!Number.isFinite(value)) {
      throw new Error('Numeric value is not a finite number.');
    }

    const unitRaw = raw.unit === undefined || raw.unit === null ? '' : String(raw.unit).trim();
    const unit = unitRaw === '' ? null : unitRaw;
    const refLow = parseOptionalNumber(raw.refLow, 'refLow');
    const refHigh = parseOptionalNumber(raw.refHigh, 'refHigh');
    const critLow = parseOptionalNumber(raw.critLow, 'critLow');
    const critHigh = parseOptionalNumber(raw.critHigh, 'critHigh');
    const status = classifyNumeric(value, refLow, refHigh, critLow, critHigh);

    return {
      patientId,
      sampleId,
      collectedAt,
      marker,
      type: 'numeric',
      value,
      unit,
      refLow,
      refHigh,
      critLow,
      critHigh,
      expected: null,
      status,
    };
  }

  const value = String(raw.value ?? '').trim();
  const expected = String(raw.expected ?? '').trim();
  if (!value || !expected) {
    throw new Error('Genotype row requires both value and expected.');
  }

  const status = value === expected ? 'Normal' : 'Abnormal';

  return {
    patientId,
    sampleId,
    collectedAt,
    marker,
    type: 'genotype',
    value,
    unit: null,
    refLow: null,
    refHigh: null,
    critLow: null,
    critHigh: null,
    expected,
    status,
  };
}

function parseCsvText(trimmedText) {
  const lines = trimmedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return [];
  }

  const headers = parseCsvLine(lines[0]);
  for (const required of REQUIRED_COLUMNS) {
    if (!headers.includes(required)) {
      throw new Error(`Missing required CSV header: ${required}`);
    }
  }

  if (lines.length === 1) {
    return [];
  }

  const rawRows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    if (cells.length !== headers.length) {
      throw new Error(`Row ${i} column count (${cells.length}) does not match header (${headers.length}).`);
    }
    const rowObj = {};
    headers.forEach((header, idx) => {
      rowObj[header] = cells[idx];
    });
    rawRows.push(rowObj);
  }

  return rawRows;
}

function parseJsonText(trimmedText) {
  const parsed = JSON.parse(trimmedText);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.rows)) {
    return parsed.rows;
  }
  throw new Error('JSON lab payload must be an array of rows or an object with a rows array.');
}

export function parseLab(text) {
  if (typeof text !== 'string') {
    throw new Error('Lab file input must be a string.');
  }

  const trimmed = text.trim();
  if (trimmed === '') {
    return [];
  }

  const isJson = trimmed.startsWith('[') || trimmed.startsWith('{');
  const rawRows = isJson ? parseJsonText(trimmed) : parseCsvText(trimmed);

  if (rawRows.length === 0) {
    return [];
  }

  const normalized = rawRows.map((row) => normalizeRow(row));
  normalized.sort((a, b) => SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status]);
  return normalized;
}

export function diffSamples(previousRows = [], currentRows = []) {
  const prevByMarker = new Map(previousRows.map((row) => [row.marker, row]));
  const currByMarker = new Map(currentRows.map((row) => [row.marker, row]));
  const allMarkers = new Set([...prevByMarker.keys(), ...currByMarker.keys()]);

  const diffs = [];
  for (const marker of allMarkers) {
    const prev = prevByMarker.get(marker) ?? null;
    const curr = currByMarker.get(marker) ?? null;

    if (!prev && curr) {
      diffs.push({
        marker,
        type: curr.type,
        previousValue: null,
        currentValue: curr.value,
        unit: curr.unit,
        previousStatus: null,
        currentStatus: curr.status,
        delta: null,
        trend: 'new',
      });
      continue;
    }

    if (prev && !curr) {
      diffs.push({
        marker,
        type: prev.type,
        previousValue: prev.value,
        currentValue: null,
        unit: prev.unit,
        previousStatus: prev.status,
        currentStatus: null,
        delta: null,
        trend: 'removed',
      });
      continue;
    }

    const delta =
      prev.type === 'numeric' && curr.type === 'numeric'
        ? Number((curr.value - prev.value).toFixed(4))
        : null;

    const prevRank = SEVERITY_RANK[prev.status];
    const currRank = SEVERITY_RANK[curr.status];
    let trend = 'unchanged';
    if (currRank < prevRank) {
      trend = 'worsened';
    } else if (currRank > prevRank) {
      trend = 'improved';
    }

    diffs.push({
      marker,
      type: curr.type,
      previousValue: prev.value,
      currentValue: curr.value,
      unit: curr.unit,
      previousStatus: prev.status,
      currentStatus: curr.status,
      delta,
      trend,
    });
  }

  return diffs;
}