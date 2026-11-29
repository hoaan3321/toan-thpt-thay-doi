import React from 'react';
import { createRoot } from 'react-dom/client';
import GamesApp from './GamesApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><GamesApp /></React.StrictMode>);
