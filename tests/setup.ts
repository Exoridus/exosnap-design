import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
// Component fixtures exercise the desktop authoring layout. Responsive geometry is
// qualified in Playwright, where viewport width and CSS layout are both real.
Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1600 });
afterEach(cleanup);
