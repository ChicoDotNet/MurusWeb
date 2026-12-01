import { renderToString } from 'react-dom/server';
import { App } from './App';
import { pageMeta, routes } from './site';
export { routes, pageMeta };
export function render(path: string): string {
  return renderToString(<App path={path}/>);
}
