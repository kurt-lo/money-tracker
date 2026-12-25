import { render, screen } from '@testing-library/react-native';

import Home from '@/app/index';

test('Home renders its heading', async () => {
  await render(<Home />);
  expect(screen.getByRole('header', { name: 'Money Tracker' })).toBeTruthy();
});
