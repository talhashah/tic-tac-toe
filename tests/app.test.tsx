// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/components/App';

describe('App', () => {
  it('renders the game title', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Tic-Tac-Toe' }),
    ).toBeInTheDocument();
  });
});
