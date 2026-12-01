import { createRoot } from 'react-dom/client';
import { App } from './App';

const raiz = document.getElementById('app');
if (raiz) {
  createRoot(raiz).render(<App />);
}
