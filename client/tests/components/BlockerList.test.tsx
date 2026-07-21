import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BlockerList } from '../../src/components/shared/BlockerList';

/**
 * Renders the proposal's exact closure-helper format — the one place the
 * client tells a Compliance Manager why a case can't close. Worth a real
 * test since it's read directly off server-computed data with no
 * transformation logic to trust blindly.
 */
describe('BlockerList', () => {
  it('shows the ready-to-close message when canClose is true', () => {
    render(<BlockerList canClose={true} blockers={[]} />);
    expect(screen.getByText('This case is ready to close.')).toBeInTheDocument();
  });

  it('lists every blocker reason when canClose is false', () => {
    render(
      <BlockerList
        canClose={false}
        blockers={['Investigation outcome is missing.', 'Corrective action is still open.']}
      />,
    );
    expect(screen.getByText('This case cannot be closed because:')).toBeInTheDocument();
    expect(screen.getByText('Investigation outcome is missing.')).toBeInTheDocument();
    expect(screen.getByText('Corrective action is still open.')).toBeInTheDocument();
  });
});
