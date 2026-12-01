import '@fontsource-variable/libre-franklin';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');
const app = <App path={window.location.pathname}/>;
if (root.querySelector('main')) hydrateRoot(root, app);
else createRoot(root).render(app);
