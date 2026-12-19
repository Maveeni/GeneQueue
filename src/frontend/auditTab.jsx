import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  DynamicTable,
  EmptyState,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  User,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const ACTION_APPEARANCE = {
  parse: 'inprogress',
  unmask: 'moved',
  escalate: 'removed',
};

const AuditTab = ({ issueKey }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadAudit = useCallback(async () => {
    if (!issueKey) return;
    setLoading(true);
    setError(null);
    try {
      const res = await invoke('getAudit', { issueKey });
      if (res?.ok) {
        setEntries(res.data || []);
      } else {
        setError(res?.error?.message || 'Failed to load audit trail.');
      }
    } catch {
      setError('Unexpected error while fetching audit trail.');
    } finally {
      setLoading(false);
    }
  }, [issueKey]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const head = {
    cells: [
      { key: 'action', content: 'Action' },
      { key: 'user', content: 'User' },
      { key: 'timestamp', content: 'Timestamp' },
    ],
  };

  const rows = entries.map((entry, idx) => ({
    key: `${entry.timestamp}-${entry.action}-${idx}`,
    cells: [
      {
        key: 'action',
        content: (
          <Lozenge appearance={ACTION_APPEARANCE[entry.action] || 'default'}>
            {entry.action}
          </Lozenge>
        ),
      },
      {
        key: 'user',
        content: <User accountId={entry.accountId} />,
      },
      {
        key: 'timestamp',
        content: <Text>{new Date(entry.timestamp).toLocaleString()}</Text>,
      },
    ],
  }));

  return (
    <Box paddingBlockStart="space.200">
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Text>
            Audit log for this issue (newest first).
          </Text>
          <Button appearance="subtle" onClick={loadAudit} isDisabled={loading}>
            Refresh
          </Button>
        </Inline>

        {loading && <Spinner size="medium" />}

        {error && (
          <SectionMessage appearance="error" title="Error">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {!loading && !error && entries.length === 0 && (
          <EmptyState
            header="No audit entries yet"
            description="Actions like parsing a lab file, unmasking a patient ID, or escalating a critical case will appear here."
          />
        )}

        {!loading && !error && entries.length > 0 && (
          <DynamicTable head={head} rows={rows} isRankable={false} />
        )}
      </Stack>
    </Box>
  );
};

export default AuditTab;