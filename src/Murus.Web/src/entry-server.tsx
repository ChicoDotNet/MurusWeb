import { renderToString } from 'react-dom/server';
import { App } from './App';
import { pageMeta, routes, renderDataFor } from './site';
export { routes, pageMeta, renderDataFor };
export function render(path: string): string {
  return renderToString(<App path={path}/>);
}
