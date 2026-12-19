import React, { useState } from 'react';
import {
  Box,
  Button,
  DynamicTable,
  EmptyState,
  HelperMessage,
  Inline,
  Label,
  LoadingButton,
  Lozenge,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Stack,
  Strong,
  Text,
  TextArea,
  UserPicker,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const STATUS_APPEARANCE = {
  Critical: 'removed',
  Abnormal: 'moved',
  Normal: 'success',
};

const maskPatientId = (id) => {
  if (!id) return '';
  const parts = id.split('-');
  if (parts.length >= 3) {
    return `${parts[0]}-****-${parts[parts.length - 1]}`;
  }
  if (id.length > 4) {
    return `****${id.slice(-4)}`;
  }
  return '****';
};

const formatReference = (row) => {
  if (row.type === 'genotype') {
    return row.expected ? `Expected: ${row.expected}` : '—';
  }
  if (row.refLow != null && row.refHigh != null) {
    return `${row.refLow} – ${row.refHigh}${row.unit ? ` ${row.unit}` : ''}`;
  }
  if (row.refLow != null) return `≥ ${row.refLow}`;
  if (row.refHigh != null) return `≤ ${row.refHigh}`;
  return '—';
};

const ResultsTab = ({ issueKey, labCase, onCaseUpdated }) => {
  const [parsing, setParsing] = useState(false);
  const [unmasking, setUnmasking] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState(null);

  // Escalate modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reviewer, setReviewer] = useState(null);
  const [reason, setReason] = useState('');
  const [escalating, setEscalating] = useState(false);
  const [escalateError, setEscalateError] = useState(null);
  const [escalateSuccess, setEscalateSuccess] = useState(null);

  const handleParse = async () => {
    setParsing(true);
    setError(null);
    setEscalateSuccess(null);
    try {
      const res = await invoke('parseAttachment', { issueKey });
      if (res?.ok) {
        setRevealed(false);
        onCaseUpdated(res.data);
      } else {
        setError(res?.error?.message || 'Failed to parse attachment.');
      }
    } catch {
      setError('Unexpected error while parsing the lab file.');
    } finally {
      setParsing(false);
    }
  };

  const handleToggleReveal = async () => {
    if (revealed) {
      setRevealed(false);
      return;
    }
    setUnmasking(true);
    setError(null);
    try {
      const res = await invoke('logAction', { issueKey, action: 'unmask' });
      if (res?.ok) {
        setRevealed(true);
      } else {
        setError(res?.error?.message || 'Failed to log unmask action.');
      }
    } catch {
      setError('Unexpected error while logging unmask action.');
    } finally {
      setUnmasking(false);
    }
  };

  const openModal = () => {
    setEscalateError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (escalating) return;
    setIsModalOpen(false);
    setEscalateError(null);
  };

  const handleEscalate = async () => {
    const reviewerAccountId = typeof reviewer === 'string' ? reviewer : reviewer?.id;
    const trimmedReason = reason.trim();

    if (!reviewerAccountId) {
      setEscalateError('Please select a reviewer.');
      return;
    }
    if (!trimmedReason || trimmedReason.length > 500) {
      setEscalateError('Reason must be between 1 and 500 characters.');
      return;
    }

    setEscalating(true);
    setEscalateError(null);
    try {
      const res = await invoke('escalateCase', {
        issueKey,
        reviewerAccountId,
        reason: trimmedReason,
      });
      if (res?.ok) {
        setEscalateSuccess(res.data);
        setIsModalOpen(false);
        setReason('');
        setReviewer(null);
      } else {
        setEscalateError(res?.error?.message || 'Failed to escalate case.');
      }
    } catch {
      setEscalateError('Unexpected error while escalating the case.');
    } finally {
      setEscalating(false);
    }
  };

  const rows = labCase?.rows || [];
  const criticalCount = rows.filter((r) => r.status === 'Critical').length;
  const abnormalCount = rows.filter((r) => r.status === 'Abnormal').length;
  const normalCount = rows.filter((r) => r.status === 'Normal').length;

  const head = {
    cells: [
      { key: 'marker', content: 'Marker' },
      { key: 'value', content: 'Value' },
      { key: 'reference', content: 'Reference / Expected' },
      { key: 'status', content: 'Status' },
    ],
  };

  const tableRows = rows.map((row, idx) => ({
    key: `${row.sampleId || 's'}-${row.marker}-${idx}`,
    cells: [
      { key: 'marker', content: <Text><Strong>{row.marker}</Strong></Text> },
      {
        key: 'value',
        content: (
          <Text>
            {row.value}
            {row.type === 'numeric' && row.unit ? ` ${row.unit}` : ''}
          </Text>
        ),
      },
      { key: 'reference', content: <Text>{formatReference(row)}</Text> },
      {
        key: 'status',
        content: (
          <Lozenge appearance={STATUS_APPEARANCE[row.status] || 'default'}>
            {row.status}
          </Lozenge>
        ),
      },
    ],
  }));

  return (
    <Box paddingBlockStart="space.200">
      <Stack space="space.200">
        <Inline space="space.100" alignBlock="center" spread="space-between">
          <Inline space="space.100" alignBlock="center">
            <LoadingButton
              appearance="primary"
              isLoading={parsing}
              onClick={handleParse}
              isDisabled={!issueKey}
            >
              Parse Lab File
            </LoadingButton>

            {labCase && criticalCount > 0 && (
              <Button appearance="danger" onClick={openModal}>
                Escalate Critical Case
              </Button>
            )}
          </Inline>

          {labCase && (
            <Text>
              Parsed: {new Date(labCase.parsedAt).toLocaleString()}
            </Text>
          )}
        </Inline>

        {error && (
          <SectionMessage appearance="error" title="Error">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {escalateSuccess && (
          <SectionMessage appearance="success" title="Case escalated">
            <Text>
              Escalated {escalateSuccess.criticalCount} critical marker(s). Label{' '}
              <Strong>{escalateSuccess.label}</Strong> added
              {escalateSuccess.priority
                ? ` and priority set to ${escalateSuccess.priority}`
                : ''}
              . A comment has been posted mentioning the reviewer.
            </Text>
          </SectionMessage>
        )}

        {!labCase ? (
          <EmptyState
            header="No lab results parsed yet"
            description="Attach a .csv or .json lab file to this issue and click Parse Lab File."
          />
        ) : (
          <Stack space="space.200">
            <Inline space="space.150" alignBlock="center">
              <Text>
                <Strong>Patient ID:</Strong>{' '}
                {(labCase.patientIds || [])
                  .map((id) => (revealed ? id : maskPatientId(id)))
                  .join(', ')}
              </Text>
              {revealed ? (
                <Button appearance="subtle" onClick={handleToggleReveal}>
                  Mask
                </Button>
              ) : (
                <LoadingButton
                  appearance="subtle"
                  isLoading={unmasking}
                  onClick={handleToggleReveal}
                >
                  Unmask
                </LoadingButton>
              )}
            </Inline>

            <Inline space="space.150" alignBlock="center">
              <Lozenge appearance="removed">{`Critical: ${criticalCount}`}</Lozenge>
              <Lozenge appearance="moved">{`Abnormal: ${abnormalCount}`}</Lozenge>
              <Lozenge appearance="success">{`Normal: ${normalCount}`}</Lozenge>
            </Inline>

            <DynamicTable
              head={head}
              rows={tableRows}
              isRankable={false}
            />
          </Stack>
        )}
      </Stack>

      <ModalTransition>
        {isModalOpen && (
          <Modal onClose={closeModal}>
            <ModalHeader>
              <ModalTitle>Escalate Critical Case</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Stack space="space.200">
                <Text>
                  This will update <Strong>{issueKey}</Strong> by setting priority
                  to <Strong>High</Strong> (if not already higher), adding the{' '}
                  <Strong>critical-result</Strong> label, posting an @mention
                  comment, and recording an audit entry.
                </Text>

                {escalateError && (
                  <SectionMessage appearance="error" title="Escalation failed">
                    <Text>{escalateError}</Text>
                  </SectionMessage>
                )}

                <Box>
                  <UserPicker
                    label="Assign Reviewer"
                    placeholder="Select a reviewer"
                    name="reviewer"
                    onChange={(value) => setReviewer(value)}
                  />
                </Box>

                <Box>
                  <Label labelFor="escalate-reason">Reason</Label>
                  <TextArea
                    id="escalate-reason"
                    placeholder="Needs physician sign-off today"
                    onChange={(e) => setReason(e.target.value)}
                    isRequired
                  />
                  <HelperMessage>
                    1–500 characters. Do not include patient names, patient IDs,
                    sample IDs, or specific lab values.
                  </HelperMessage>
                </Box>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={closeModal} isDisabled={escalating}>
                Cancel
              </Button>
              <LoadingButton
                appearance="danger"
                isLoading={escalating}
                onClick={handleEscalate}
                isDisabled={!reviewer || !reason.trim()}
              >
                Confirm Escalation
              </LoadingButton>
            </ModalFooter>
          </Modal>
        )}
      </ModalTransition>
    </Box>
  );
};

export default ResultsTab;