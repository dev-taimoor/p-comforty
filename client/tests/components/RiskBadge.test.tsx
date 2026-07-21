import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RiskBadge } from '../../src/components/shared/RiskBadge';

describe('RiskBadge', () => {
  it('shows "Not yet triaged" when riskLevel is null', () => {
    render(<RiskBadge riskLevel={null} />);
    expect(screen.getByText('Not yet triaged')).toBeInTheDocument();
  });

  it('shows the risk level once triaged', () => {
    render(<RiskBadge riskLevel="Critical" />);
    expect(screen.getByText('Critical risk')).toBeInTheDocument();
  });
});
