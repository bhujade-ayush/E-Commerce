import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ProductsProvider } from './context/ProductsContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { AssistantProvider } from './context/AssistantContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <ProductsProvider>
          <CartProvider>
            <AssistantProvider>
              <App />
            </AssistantProvider>
          </CartProvider>
        </ProductsProvider>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
