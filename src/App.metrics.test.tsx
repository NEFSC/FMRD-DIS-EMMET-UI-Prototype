import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

describe('App run metrics', () => {
  it('passes a run at 85% and fails a run below 85%', () => {
    render(<App />);

    fireEvent.change(screen.getByRole('combobox', { name: 'Run' }), {
      target: { value: 'batch_9942_cvision_run_3' },
    });

    expect(screen.getByText('85.0%')).toBeInTheDocument();
    expect(screen.getByText('PASS')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Run' }), {
      target: { value: 'batch_9942_cvision_run_2' },
    });

    expect(screen.getByText('78.6%')).toBeInTheDocument();
    expect(screen.getByText('FAIL')).toBeInTheDocument();
  });

  it('reports overall and per-species length accuracy and shows fish measurements', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Average error (bias)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Root mean square error (RMSE)' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('row', { name: /cm/ }).length,
    ).toBeGreaterThan(1);

    const fishRow = screen.getByRole('row', { name: /FISH-001/ });
    expect(fishRow).toHaveTextContent('35.0 cm');
    expect(fishRow).toHaveTextContent('37.0 cm');

    const cvisionRmse = screen.getByText('Root mean square error (RMSE)')
      .nextElementSibling?.textContent;
    fireEvent.click(screen.getByRole('button', { name: 'IM' }));
    const imRmse = screen.getByText('Root mean square error (RMSE)')
      .nextElementSibling?.textContent;

    expect(imRmse).not.toBe(cvisionRmse);
    expect(screen.queryByRole('row', { name: /FISH-001/ })).not.toBeInTheDocument();
  });
});
