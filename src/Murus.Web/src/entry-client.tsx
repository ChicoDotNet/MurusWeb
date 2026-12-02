import '@fontsource-variable/libre-franklin';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
document.documentElement.classList.add('js');
const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');
// A genuine 404 must not hydrate as a different known route and mask HTTP failure.
const route=document.title==='Página no encontrada | Murus Studio'?'/404/':window.location.pathname;
const app = <App path={route}/>;
if (root.querySelector('main')) hydrateRoot(root, app);
else createRoot(root).render(app);
