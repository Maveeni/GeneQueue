import React, { useEffect, useState } from 'react';
import {
  Box,
  DynamicTable,
  EmptyState,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const TREND_APPEARANCE = {
  worsened: 'removed',
  improved: 'success',
  unchanged: 'default',
  new: 'inprogress',
  removed: 'moved',
};

const SEVERITY_RANK = {
  Normal: 0,
  Abnormal: 1,
  Critical: 2,
};

const buildMarkerDiffs = (previousRows = [], currentRows = []) => {
  const prevMap = new Map(previousRows.map((r) => [r.marker, r]));
  const currMap = new Map(currentRows.map((r) => [r.marker, r]));
  const allMarkers = Array.from(new Set([...prevMap.keys(), ...currMap.keys()]));

  return allMarkers.map((marker) => {
    const prev = prevMap.get(marker);
    const curr = currMap.get(marker);

    if (!prev && curr) {
      return { marker, prev: null, curr, delta: '—', trend: 'new' };
    }
    if (prev && !curr) {
      return { marker, prev, curr: null, delta: '—', trend: 'removed' };
    }

    const prevRank = SEVERITY_RANK[prev.status] ?? 0;
    const currRank = SEVERITY_RANK[curr.status] ?? 0;

    let trend = 'unchanged';
    if (currRank > prevRank) trend = 'worsened';
    else if (currRank < prevRank) trend = 'improved';

    let delta = '—';
    if (
      prev.type === 'numeric' &&
      curr.type === 'numeric' &&
      typeof prev.value === 'number' &&
      typeof curr.value === 'number'
    ) {
      const diff = Number((curr.value - prev.value).toFixed(2));
      const sign = diff > 0 ? '+' : '';
      delta = `${sign}${diff}${curr.unit ? ` ${curr.unit}` : ''}`;
    } else if (prev.value !== curr.value) {
      delta = `${prev.value} → ${curr.value}`;
    }

    return { marker, prev, curr, delta, trend };
  });
};

const formatVal = (row) => {
  if (!row) return '—';
  return `${row.value}${row.type === 'numeric' && row.unit ? ` ${row.unit}` : ''}`;
};

const CompareTab = ({ labCase }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const patientId = labCase?.patientIds?.[0];

  useEffect(() => {
    if (!patientId) {
      setHistory([]);
      return;
    }

    setLoading(true);
    setError(null);

    invoke('getPatientHistory', { patientId })
      .then((res) => {
        if (res?.ok) {
          setHistory(res.data || []);
        } else {
          setError(res?.error?.message || 'Failed to load patient history.');
        }
      })
      .catch(() => setError('Unexpected error while fetching patient history.'))
      .finally(() => setLoading(false));
  }, [patientId, labCase?.parsedAt]);

  if (!labCase) {
    return (
      <Box paddingBlockStart="space.200">
        <EmptyState
          header="No case parsed yet"
          description="Parse a lab file in the Results tab first to compare samples."
        />
      </Box>
    );
  }

  if (loading) {
    return (
      <Box paddingBlockStart="space.200">
        <Spinner size="medium" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box paddingBlockStart="space.200">
        <SectionMessage appearance="error" title="Error">
          <Text>{error}</Text>
        </SectionMessage>
      </Box>
    );
  }

  if (history.length < 2) {
    return (
      <Box paddingBlockStart="space.200">
        <EmptyState
          header="Only one sample found"
          description="Need at least two parsed issues for this patient to compare Previous vs. Current draws."
        />
      </Box>
    );
  }

  const previous = history[history.length - 2];
  const current = history[history.length - 1];
  const diffs = buildMarkerDiffs(previous.rows, current.rows);

  const head = {
    cells: [
      { key: 'marker', content: 'Marker' },
      { key: 'previous', content: `Previous (${previous.issueKey})` },
      { key: 'current', content: `Current (${current.issueKey})` },
      { key: 'delta', content: 'Delta' },
      { key: 'trend', content: 'Trend' },
    ],
  };

  const rows = diffs.map((item) => ({
    key: item.marker,
    cells: [
      { key: 'marker', content: <Text><Strong>{item.marker}</Strong></Text> },
      { key: 'previous', content: <Text>{formatVal(item.prev)}</Text> },
      { key: 'current', content: <Text>{formatVal(item.curr)}</Text> },
      { key: 'delta', content: <Text>{item.delta}</Text> },
      {
        key: 'trend',
        content: (
          <Lozenge appearance={TREND_APPEARANCE[item.trend] || 'default'}>
            {item.trend}
          </Lozenge>
        ),
      },
    ],
  }));

  return (
    <Box paddingBlockStart="space.200">
      <Stack space="space.200">
        <Inline space="space.150" alignBlock="center">
          <Text>
            Comparing <Strong>{previous.issueKey}</Strong> (
            {new Date(previous.parsedAt).toLocaleDateString()}) →{' '}
            <Strong>{current.issueKey}</Strong> (
            {new Date(current.parsedAt).toLocaleDateString()})
          </Text>
        </Inline>

        <DynamicTable head={head} rows={rows} isRankable={false} />
      </Stack>
    </Box>
  );
};

export default CompareTab;