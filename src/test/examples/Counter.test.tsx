import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { test, expect } from 'vitest';
import Counter from './Counter';

test('increments counter when clicked', async () => {
  const user = userEvent.setup();

  render(<Counter />);

  const button = screen.getByRole('button', { name: 'Count: 0' });

  await user.click(button);

  expect(screen.getByRole('button', { name: 'Count: 1' })).toBeInTheDocument();
});
