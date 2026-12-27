import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {aplicarTemaMarcaEnDocumento} from './config/marca';
import './index.css';

aplicarTemaMarcaEnDocumento();

createRoot(document.getElementById('root')!).render(<App />);
