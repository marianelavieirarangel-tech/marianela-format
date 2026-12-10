import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import type { Product } from '@/data/catalog';
import App from './App.tsx';
import './index.css';

const root = document.getElementById('root')!;
const initialData = document.getElementById('initial-catalog');
const products = initialData?.textContent ? JSON.parse(initialData.textContent) as Product[] : undefined;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App initialProducts={products} partialCatalog={initialData?.dataset.partial === 'true'} />
    </BrowserRouter>
  </StrictMode>
);
if (products) hydrateRoot(root, app);
else createRoot(root).render(app);
