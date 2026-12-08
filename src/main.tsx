import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { NativeOverlay } from './components/NativeOverlay.tsx';
import './index.css';

const isNativeOverlay = new URLSearchParams(window.location.search).has('nativeOverlay');
createRoot(document.getElementById('root')!).render(isNativeOverlay ? <NativeOverlay /> : <App />);
