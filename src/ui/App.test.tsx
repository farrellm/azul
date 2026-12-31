import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';

test('renders the app title', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>Azul Scorer</h1>');
});
