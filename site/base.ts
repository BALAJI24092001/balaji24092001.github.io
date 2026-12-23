// BASE_PATH is "/portfolio" on GitHub Pages and empty everywhere else.
const path = (process.env.BASE_PATH ?? '').replace(/^\/|\/$/g, '');
export const BASE = path ? `/${path}/` : '/';
