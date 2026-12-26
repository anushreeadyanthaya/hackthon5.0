import React from 'react';
import { createRoot } from 'react-dom/client';
import CloudRoot from './CloudRoot';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CloudRoot />
  </React.StrictMode>
);

