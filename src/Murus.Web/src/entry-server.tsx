import { renderToString } from 'react-dom/server';
import { App } from './App';
import { pageMeta, routes, renderDataFor } from './site';
export { routes, pageMeta, renderDataFor };
export { sourceMedia } from './site';
export { coverReferences, logoReference } from './asset-reference';
export function render(path: string): string {
  return renderToString(<App path={path}/>);
}
