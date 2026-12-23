import { useMemo, useState } from 'react';
import AppFooter from './components/AppFooter';
import AppHeader from './components/AppHeader';
import LengthMetrics from './components/LengthMetrics';
import ResultsPanels from './components/ResultsPanels';
import RunSummary from './components/RunSummary';
import RunComparison, {
  type RunComparisonEntry,
} from './components/RunComparison';
import type { ModelId, ResultRow, ViewMode } from './components/types';
import ViewControls from './components/ViewControls';
import sampleResults from './data/fish-test-results.json';
import sampleLabels from './data/fish-test-labels.json';
import type { FishResultsBatch, FishResult } from './data/fish-test-contract';
import runMetrics from './data/fish-run-metrics.json';
import { mockCompanies } from './data/mock-companies';

const passingAccuracyThreshold = 85;
const batches = sampleResults as FishResultsBatch[];
const models = [
  { id: 'cvision', name: 'Cvision' },
  { id: 'im', name: 'IM' },
] as const;

const initialModelId: ModelId = models[0].id;
const initialRunId = findFirstRun(initialModelId).run_id;
const initialComparisonRunIds = mockCompanies[0].runIds.slice(0, 2);

const labelsBySubmissionId = new Map(
  sampleLabels.submissions.map((submission) => [
    submission.submission_id,
    submission,
  ]),
);

function getResult<T extends FishResult['method']>(
  results: FishResult[],
  method: T,
): Extract<FishResult, { method: T }> {
  const result = results.find(
    (item): item is Extract<FishResult, { method: T }> =>
      item.method === method,
  );

  if (!result) {
    throw new Error(`Submission is missing its "${method}" result.`);
  }

  return result;
}

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('administrator');
  const [administratorModelId, setAdministratorModelId] =
    useState<ModelId>(initialModelId);
  const [selectedRunId, setSelectedRunId] = useState(initialRunId);
  const [selectedComparisonRunIds, setSelectedComparisonRunIds] = useState(
    initialComparisonRunIds,
  );
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    mockCompanies[0].id,
  );
  const selectedModelId =
    viewMode === 'administrator' || viewMode === 'comparison'
      ? administratorModelId
      : viewMode;
  const modelRuns = useMemo(
    () =>
      batches.filter((batch) =>
        batch.run_id.startsWith(`batch_9942_${selectedModelId}_run_`),
      ),
    [selectedModelId],
  );
  const selectedModel = useMemo(
    () => models.find((model) => model.id === selectedModelId),
    [selectedModelId],
  );
  const selectedRun = useMemo(
    () => modelRuns.find((batch) => batch.run_id === selectedRunId),
    [modelRuns, selectedRunId],
  );
  const selectedRunMetrics = useMemo(
    () => runMetrics.find((metrics) => metrics.run_id === selectedRunId),
    [selectedRunId],
  );
  const comparisonRuns = useMemo<RunComparisonEntry[]>(
    () =>
      batches.map((batch) => {
        let correctCount = 0;
        let errorCount = 0;
        let lengthSquaredError = 0;

        for (const submission of batch.submissions) {
          const label = labelsBySubmissionId.get(submission.submission_id);
          if (!label) {
            throw new Error(
              `Submission references unknown ID "${submission.submission_id}".`,
            );
          }

          if (submission.errors.length > 0) {
            errorCount += 1;
          } else if (
            getResult(submission.results, 'species').classification ===
            label.actual_species
          ) {
            correctCount += 1;
          }

          const length = getResult(submission.results, 'length');
          lengthSquaredError +=
            (length.length - label.actual_length_cm) ** 2;
        }

        const successfulCount = batch.submissions.length - errorCount;
        const accuracy = successfulCount
          ? (correctCount / successfulCount) * 100
          : 0;
        const runtime = runMetrics.find(
          (metrics) => metrics.run_id === batch.run_id,
        );
        const model = models.find((item) =>
          batch.run_id.includes(`_${item.id}_run_`),
        );
        const company = mockCompanies.find((item) =>
          item.runIds.includes(batch.run_id),
        );

        if (!runtime || !model || !company) {
          throw new Error(
            `Missing model, runtime, or mock company for "${batch.run_id}".`,
          );
        }

        return {
          runId: batch.run_id,
          modelName: model.name,
          companyId: company.id,
          accuracy,
          correctCount,
          incorrectCount: successfulCount - correctCount,
          errorCount,
          errorRate: batch.submissions.length
            ? (errorCount / batch.submissions.length) * 100
            : 0,
          lengthRmse: batch.submissions.length
            ? Math.sqrt(lengthSquaredError / batch.submissions.length)
            : 0,
          runtimeSeconds: runtime.runtime_seconds,
          passed: accuracy >= passingAccuracyThreshold,
        };
      }),
    [],
  );

  if (!selectedModel || !selectedRun || !selectedRunMetrics) {
    throw new Error(
      `Invalid model or run selection: "${selectedModelId}", "${selectedRunId}".`,
    );
  }

  const results = useMemo<ResultRow[]>(
    () =>
      selectedRun.submissions.map((submission) => {
        const label = labelsBySubmissionId.get(submission.submission_id);

        if (!label) {
          throw new Error(
            `Submission references unknown ID "${submission.submission_id}".`,
          );
        }

        const length = getResult(submission.results, 'length');
        const hasInferenceError = submission.errors.length > 0;
        const species = hasInferenceError
          ? undefined
          : getResult(submission.results, 'species');

        return {
          fishId: label.fish_id,
          actualSpecies: label.actual_species,
          predictedSpecies: species?.classification ?? null,
          confidence: species?.confidence_score ?? null,
          actualLength: label.actual_length_cm,
          reportedLength: length.length,
          lengthError: length.length - label.actual_length_cm,
          lengthUnit: length.unit,
          isCorrect:
            !hasInferenceError &&
            species?.classification === label.actual_species,
          hasInferenceError,
        };
      }),
    [selectedRun],
  );
  const {
    accuracy,
    correctCount,
    errorCount,
    errorRate,
    failRate,
    incorrectCount,
    successfulResults,
  } = useMemo(() => {
    const errorCount = results.filter(
      (result) => result.hasInferenceError,
    ).length;
    const successfulResults = results.length - errorCount;
    const correctCount = results.filter(
      (result) => !result.hasInferenceError && result.isCorrect,
    ).length;
    const incorrectCount = successfulResults - correctCount;
    const accuracy = successfulResults
      ? (correctCount / successfulResults) * 100
      : 0;
    const failRate = successfulResults
      ? (incorrectCount / successfulResults) * 100
      : 0;
    const errorRate = results.length
      ? (errorCount / results.length) * 100
      : 0;

    return {
      accuracy,
      correctCount,
      errorCount,
      errorRate,
      failRate,
      incorrectCount,
      successfulResults,
    };
  }, [results]);

  const handleViewChange = (view: ViewMode) => {
    if (view === 'comparison') {
      setViewMode(view);
      return;
    }

    const modelId = view === 'administrator' ? administratorModelId : view;
    const firstRun = findFirstRun(modelId);

    setSelectedRunId(firstRun.run_id);
    setViewMode(view);
  };

  const handleAdministratorModelChange = (modelId: string) => {
    if (!models.some((model) => model.id === modelId)) {
      throw new Error(`Unknown model "${modelId}".`);
    }

    const selectedModelId = modelId as ModelId;
    const firstRun = findFirstRun(selectedModelId);

    setAdministratorModelId(selectedModelId);
    setSelectedRunId(firstRun.run_id);
  };

  const handleCompanyChange = (companyId: string) => {
    const company = mockCompanies.find((item) => item.id === companyId);
    if (!company) {
      throw new Error(`Unknown company "${companyId}".`);
    }

    const companyRuns = batches.filter((batch) =>
      company.runIds.includes(batch.run_id),
    );
    const selectedRunIds = company.runIds.slice(0, 2);

    if (selectedRunIds.length < 2) {
      throw new Error(
        `Company "${companyId}" does not have enough runs to compare.`,
      );
    }

    setSelectedCompanyId(companyId);
    setSelectedComparisonRunIds(selectedRunIds);
  };

  return (
    <main className="page">
      <AppHeader />

      <section className="workspace" aria-labelledby="page-title">
        <div className="page-heading">
          <p className="eyebrow">Computer vision benchmark</p>
          <h1 id="page-title">
            {viewMode === 'comparison'
              ? 'Compare model performance'
              : 'Fish identification results'}
          </h1>
          <p className="welcome-copy">
            {viewMode === 'comparison'
              ? 'Evaluate multiple model runs side by side to find the best fit for your operation.'
              : 'Review species predictions and compare reported lengths with measured values.'}
          </p>
        </div>

        <ViewControls
          models={models}
          modelRuns={modelRuns}
          viewMode={viewMode}
          selectedModelId={selectedModelId}
          selectedRunId={selectedRunId}
          onViewChange={handleViewChange}
          onModelChange={handleAdministratorModelChange}
          onRunChange={setSelectedRunId}
        />

        {viewMode === 'comparison' ? (
          <RunComparison
            runs={comparisonRuns}
            companies={mockCompanies}
            selectedCompanyId={selectedCompanyId}
            selectedRunIds={selectedComparisonRunIds}
            onCompanyChange={handleCompanyChange}
            onSelectionChange={setSelectedComparisonRunIds}
          />
        ) : (
          <>
            <RunSummary
              accuracy={accuracy}
              correctCount={correctCount}
              incorrectCount={incorrectCount}
              failRate={failRate}
              errorRate={errorRate}
              errorCount={errorCount}
              runPassed={accuracy >= passingAccuracyThreshold}
              runtimeSeconds={selectedRunMetrics.runtime_seconds}
              modelName={selectedModel.name}
              runId={selectedRun.run_id}
              threshold={passingAccuracyThreshold}
              totalResults={successfulResults}
              submissionCount={results.length}
            />

            <LengthMetrics results={results} />

            <ResultsPanels
              viewMode={viewMode}
              modelName={selectedModel.name}
              runId={selectedRun.run_id}
              results={results}
              correctCount={correctCount}
              incorrectCount={incorrectCount}
              errorCount={errorCount}
            />
          </>
        )}
      </section>

      <AppFooter />
    </main>
  );
}

function findFirstRun(modelId: ModelId) {
  const firstRun = batches.find((batch) =>
    batch.run_id.startsWith(`batch_9942_${modelId}_run_`),
  );

  if (!firstRun) {
    throw new Error(`No runs found for model "${modelId}".`);
  }

  return firstRun;
}

export default App;
