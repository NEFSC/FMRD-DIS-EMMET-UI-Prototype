import { formatSpecies } from '../utils/formatters';
import type { ResultRow } from './types';

type LengthMetricsProps = {
  results: ResultRow[];
};

type SpeciesMetrics = {
  species: string;
  count: number;
  bias: number;
  rmse: number;
};

function getMetrics(errors: number[]) {
  const bias = errors.length
    ? errors.reduce((sum, error) => sum + error, 0) / errors.length
    : 0;
  const rmse = errors.length
    ? Math.sqrt(
        errors.reduce((sum, error) => sum + error ** 2, 0) / errors.length,
      )
    : 0;

  return { bias, rmse };
}

function formatBias(value: number) {
  return `${value > 0 ? '+' : ''}${value.toFixed(1)} cm`;
}

function LengthMetrics({ results }: LengthMetricsProps) {
  const overall = getMetrics(results.map((result) => result.lengthError));
  const speciesMetrics: SpeciesMetrics[] = Array.from(
    results.reduce((metrics, result) => {
      const errors = metrics.get(result.actualSpecies) ?? [];
      errors.push(result.lengthError);
      metrics.set(result.actualSpecies, errors);
      return metrics;
    }, new Map<string, number[]>()),
    ([species, errors]) => ({
      species,
      count: errors.length,
      ...getMetrics(errors),
    }),
  ).sort((left, right) =>
    formatSpecies(left.species).localeCompare(formatSpecies(right.species)),
  );

  return (
    <section
      className="usa-card usa-card--bordered length-panel"
      aria-labelledby="length-performance-title"
    >
      <div className="usa-card__container">
        <div className="panel-heading usa-card__header">
          <div>
            <h2 id="length-performance-title">
              Length measurement performance
            </h2>
            <p>
              Error is reported length minus actual length; positive bias means
              overestimation.
            </p>
          </div>
          <span className="result-count">
            {results.length} measurements
          </span>
        </div>
        <div className="length-metrics-content usa-card__body">
          <div className="length-metric-grid">
            <article className="length-metric">
              <h3>Average error (bias)</h3>
              <p>{formatBias(overall.bias)}</p>
            </article>
            <article className="length-metric">
              <h3>Root mean square error (RMSE)</h3>
              <p>{overall.rmse.toFixed(1)} cm</p>
            </article>
          </div>
          <div className="table-wrap">
            <table
              className="usa-table usa-table--striped"
              aria-label="Length performance by species"
            >
              <thead>
                <tr>
                  <th scope="col">Actual species</th>
                  <th scope="col">Measurements</th>
                  <th scope="col">Average error (bias)</th>
                  <th scope="col">RMSE</th>
                </tr>
              </thead>
              <tbody>
                {speciesMetrics.map((metrics) => (
                  <tr key={metrics.species}>
                    <th scope="row">{formatSpecies(metrics.species)}</th>
                    <td>{metrics.count}</td>
                    <td>{formatBias(metrics.bias)}</td>
                    <td>{metrics.rmse.toFixed(1)} cm</td>
                  </tr>
                ))}
                {speciesMetrics.length === 0 && (
                  <tr>
                    <td colSpan={4}>No length measurements available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LengthMetrics;
