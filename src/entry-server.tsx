import {renderToString} from 'react-dom/server';
import type {Page} from '../site/types.ts';
import {App} from './App.tsx';

export const render = (page: Page) => renderToString(<App page={page} />);
