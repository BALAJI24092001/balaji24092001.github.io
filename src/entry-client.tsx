import {hydrateRoot} from 'react-dom/client';
import type {Page} from '../site/types.ts';
import {App} from './App.tsx';

const page = JSON.parse(document.getElementById('page')!.textContent!) as Page;
// The article is already in the page, so it isn't sent a second time as data.
if (page.kind === 'post') page.html = document.getElementById('article')!.innerHTML;
hydrateRoot(document.getElementById('root')!, <App page={page} />);
