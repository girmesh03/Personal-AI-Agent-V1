/**
 * @module main
 * @description Application entry point bundling font typography (@fontsource/inter, @fontsource/noto-sans-ethiopic),
 * Redux Store + PersistGate, Material UI CSS-variable AppTheme, LocalizationProvider, global ErrorBoundary,
 * ToastContainer, and React Router RouterProvider.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { RouterProvider } from 'react-router';
import { ErrorBoundary } from 'react-error-boundary';
import { ToastContainer } from 'react-toastify';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/noto-sans-ethiopic/400.css';
import '@fontsource/noto-sans-ethiopic/700.css';
import 'react-toastify/dist/ReactToastify.css';

import { persistor, store } from './redux/app/store.js';
import AppTheme from './theme/AppTheme.jsx';
import router from './router.jsx';
import GlobalErrorFallback from './components/common/GlobalErrorFallback.jsx';
import RootHydrateFallback from './components/common/RootHydrateFallback.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate loading={<RootHydrateFallback />} persistor={persistor}>
        <AppTheme>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <ErrorBoundary FallbackComponent={GlobalErrorFallback}>
              <ToastContainer
                position="bottom-right"
                autoClose={4000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnFocusLoss
                draggable
                pauseOnHover
                limit={4}
                theme="colored"
              />
              <RouterProvider router={router} />
            </ErrorBoundary>
          </LocalizationProvider>
        </AppTheme>
      </PersistGate>
    </Provider>
  </StrictMode>
);
