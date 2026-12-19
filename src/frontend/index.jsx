import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  SectionMessage,
  Spinner,
  Stack,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  Text,
  Strong,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import ResultsTab from './resultsTab';
import CompareTab from './compareTab';
import AuditTab from './auditTab';

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;

  const [labCase, setLabCase] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!issueKey) return;
    setLoading(true);
    setError(null);

    invoke('getCase', { issueKey })
      .then((res) => {
        if (res?.ok) {
          setLabCase(res.data);
        } else {
          setError(res?.error?.message || 'Failed to load case data.');
        }
      })
      .catch(() => setError('Unexpected error while fetching case data.'))
      .finally(() => setLoading(false));
  }, [issueKey]);

  return (
    <Stack space="space.200">
      <SectionMessage appearance="information" title="Disclaimer — Not Medical Advice">
        <Text>
          <Strong>MedTriage Ops</Strong> is an operational workflow, administrative
          prioritization, and decision-support tool built for clinical and diagnostic
          lab triage—it is <Strong>not</Strong> a medical or clinical diagnostic device.
          All automated urgency classifications, comparisons, and summaries require
          independent clinical evaluation and sign-off by a licensed physician or
          qualified healthcare provider.
        </Text>
      </SectionMessage>

      {loading && <Spinner size="medium" />}

      {error && (
        <SectionMessage appearance="error" title="Error">
          <Text>{error}</Text>
        </SectionMessage>
      )}

      {!loading && !error && (
        <Tabs id="medtriage-tabs">
          <TabList>
            <Tab>Results</Tab>
            <Tab>Compare</Tab>
            <Tab>Audit</Tab>
          </TabList>

          <TabPanel>
            <ResultsTab
              issueKey={issueKey}
              labCase={labCase}
              onCaseUpdated={setLabCase}
            />
          </TabPanel>

          <TabPanel>
            <CompareTab labCase={labCase} />
          </TabPanel>

          <TabPanel>
            <AuditTab issueKey={issueKey} />
          </TabPanel>
        </Tabs>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);