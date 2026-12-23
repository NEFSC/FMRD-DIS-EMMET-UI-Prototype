import { formatRunLabel } from '../utils/formatters';

export type RunComparisonEntry = {
  runId: string;
  modelName: string;
  companyId: string;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  errorCount: number;
  errorRate: number;
  lengthRmse: number;
  runtimeSeconds: number;
  passed: boolean;
};

type CompanyOption = {
  id: string;
  name: string;
};

type RunComparisonProps = {
  runs: RunComparisonEntry[];
  companies: readonly CompanyOption[];
  selectedCompanyId: string;
  selectedRunIds: string[];
  onCompanyChange: (companyId: string) => void;
  onSelectionChange: (runIds: string[]) => void;
};

function RunComparison({
  runs,
  companies,
  selectedCompanyId,
  selectedRunIds,
  onCompanyChange,
  onSelectionChange,
}: RunComparisonProps) {
  const companyRuns = runs.filter(
    (run) => run.companyId === selectedCompanyId,
  );
  const selectedRuns = companyRuns.filter((run) =>
    selectedRunIds.includes(run.runId),
  );
  const highestAccuracy = Math.max(
    ...selectedRuns.map((run) => run.accuracy),
  );
  const fastestRuntime = Math.min(
    ...selectedRuns.map((run) => run.runtimeSeconds),
  );

  const toggleRun = (runId: string) => {
    if (selectedRunIds.includes(runId)) {
      if (selectedRunIds.length > 2) {
        onSelectionChange(selectedRunIds.filter((id) => id !== runId));
      }
      return;
    }

    onSelectionChange([...selectedRunIds, runId]);
  };

  return (
    <section className="comparison-view" aria-labelledby="comparison-title">
      <div className="comparison-heading">
        <div>
          <p className="eyebrow">Model benchmark</p>
          <h2 id="comparison-title">Compare model runs</h2>
          <p>
            Select at least two runs to compare performance across the same
            benchmark.
          </p>
        </div>
        <span className="comparison-count">
          {selectedRuns.length} runs selected
        </span>
      </div>

      <label className="comparison-company-filter">
        <span className="usa-label">Company</span>
        <select
          className="usa-select"
          aria-label="Company"
          value={selectedCompanyId}
          onChange={(event) => onCompanyChange(event.currentTarget.value)}
        >
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
        <span className="comparison-hint">
          Synthetic company data for this prototype; not an access-control
          boundary.
        </span>
      </label>

      <fieldset className="comparison-run-picker">
        <legend>Runs to compare</legend>
        <div className="comparison-run-options">
          {companyRuns.map((run) => {
            const checked = selectedRunIds.includes(run.runId);
            return (
              <label
                className={`comparison-run-option${checked ? ' is-selected' : ''}`}
                key={run.runId}
              >
                <input
                  type="checkbox"
                  aria-label={`${run.modelName} ${formatRunLabel(run.runId)}`}
                  checked={checked}
                  disabled={checked && selectedRunIds.length <= 2}
                  onChange={() => toggleRun(run.runId)}
                />
                <span>
                  <strong>{run.modelName}</strong>
                  <span>{formatRunLabel(run.runId)}</span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="comparison-hint">
          At least two runs must remain selected for a meaningful comparison.
        </p>
      </fieldset>

      <section
        className="usa-card usa-card--bordered comparison-panel"
        aria-labelledby="comparison-results-title"
      >
        <div className="usa-card__container">
          <div className="panel-heading usa-card__header">
            <div>
              <h3 id="comparison-results-title">Performance comparison</h3>
              <p>Higher accuracy and lower error and runtime are better.</p>
            </div>
          </div>
          <div className="comparison-content usa-card__body">
            <div className="comparison-accuracy">
              <h4>Identification accuracy</h4>
              {selectedRuns.map((run) => (
                <div className="accuracy-row" key={run.runId}>
                  <div className="accuracy-label">
                    <span>
                      {run.modelName} · {formatRunLabel(run.runId)}
                    </span>
                    <strong>{run.accuracy.toFixed(1)}%</strong>
                  </div>
                  <div
                    className="accuracy-track"
                    role="img"
                    aria-label={`${run.modelName} ${formatRunLabel(run.runId)} accuracy ${run.accuracy.toFixed(1)}%`}
                  >
                    <span
                      className={`accuracy-fill${run.accuracy === highestAccuracy ? ' is-best' : ''}`}
                      style={{ width: `${run.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="table-wrap">
              <table className="usa-table usa-table--striped comparison-table">
                <caption className="usa-sr-only">
                  Metrics for selected model runs
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Metric</th>
                    {selectedRuns.map((run) => (
                      <th scope="col" key={run.runId}>
                        {run.modelName}
                        <span className="comparison-column-label">
                          {formatRunLabel(run.runId)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Run result</th>
                    {selectedRuns.map((run) => (
                      <td key={run.runId}>
                        <span
                          className={`usa-tag result-pill ${run.passed ? 'is-correct' : 'is-incorrect'}`}
                        >
                          {run.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <ComparisonRow
                    label="Correct identifications"
                    runs={selectedRuns}
                    value={(run) => run.correctCount.toString()}
                  />
                  <ComparisonRow
                    label="Incorrect identifications"
                    runs={selectedRuns}
                    value={(run) => run.incorrectCount.toString()}
                  />
                  <ComparisonRow
                    label="Inference errors"
                    runs={selectedRuns}
                    value={(run) => run.errorCount.toString()}
                  />
                  <ComparisonRow
                    label="Error rate"
                    runs={selectedRuns}
                    value={(run) => `${run.errorRate.toFixed(1)}%`}
                  />
                  <ComparisonRow
                    label="Length RMSE"
                    runs={selectedRuns}
                    value={(run) => `${run.lengthRmse.toFixed(1)} cm`}
                  />
                  <ComparisonRow
                    label="Runtime"
                    runs={selectedRuns}
                    value={(run) => `${run.runtimeSeconds.toFixed(1)} s`}
                    bestValue={fastestRuntime}
                    numericValue={(run) => run.runtimeSeconds}
                  />
                </tbody>
              </table>
            </div>
            <p className="comparison-footnote">
              PASS requires at least 85% identification accuracy. Length RMSE
              measures average error magnitude; lower values are better.
            </p>
          </div>
        </div>
      </section>
    </section>
  );
}

type ComparisonRowProps = {
  label: string;
  runs: RunComparisonEntry[];
  value: (run: RunComparisonEntry) => string;
  bestValue?: number;
  numericValue?: (run: RunComparisonEntry) => number;
};

function ComparisonRow({
  label,
  runs,
  value,
  bestValue,
  numericValue,
}: ComparisonRowProps) {
  return (
    <tr>
      <th scope="row">{label}</th>
      {runs.map((run) => (
        <td
          className={
            bestValue !== undefined &&
            numericValue?.(run) === bestValue
              ? 'comparison-best-value'
              : undefined
          }
          key={run.runId}
        >
          {value(run)}
        </td>
      ))}
    </tr>
  );
}

export default RunComparison;
