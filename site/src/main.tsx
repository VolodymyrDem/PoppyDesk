import {createRoot, hydrateRoot} from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './theme/poppy.css';
import './site.css';
import {App} from './App';
import {installSprings} from './spring';

installSprings();

// The build renders the page into #root; in development it starts empty.
const root = document.getElementById('root')!;
if (root.firstChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
