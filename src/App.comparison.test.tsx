import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

describe('App run comparison', () => {
  it('compares selected runs and keeps at least two selected', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Compare runs' }));

    expect(
      screen.getByRole('heading', { name: 'Compare model performance' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Metrics for selected model runs' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 runs selected')).toBeInTheDocument();
    expect(
      screen.queryByRole('table', { name: 'Fish identification results' }),
    ).not.toBeInTheDocument();

    expect(screen.getByLabelText('Cvision Run 1')).toBeInTheDocument();
    expect(screen.queryByLabelText('IM Run 1')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Cvision Run 3'));

    expect(screen.getByText('3 runs selected')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('table', { name: 'Metrics for selected model runs' }),
      ).getByRole('columnheader', { name: /Run 3/ }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Cvision Run 3'));
    expect(screen.getByText('2 runs selected')).toBeInTheDocument();
    expect(screen.getByLabelText('Cvision Run 1')).toBeDisabled();

    fireEvent.change(screen.getByRole('combobox', { name: 'Company' }), {
      target: { value: 'im' },
    });

    expect(screen.getByText('2 runs selected')).toBeInTheDocument();
    expect(screen.getByLabelText('IM Run 1')).toBeInTheDocument();
    expect(screen.getByLabelText('IM Run 2')).toBeInTheDocument();
    expect(screen.queryByLabelText('Cvision Run 1')).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Company' }), {
      target: { value: 'cvision' },
    });

    expect(screen.getByLabelText('Cvision Run 1')).toBeInTheDocument();
    expect(screen.queryByLabelText('IM Run 1')).not.toBeInTheDocument();
  });
});
