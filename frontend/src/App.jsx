import React from 'react';
// Yahan se BrowserRouter ka import hata diya hai
import { Toaster } from 'react-hot-toast'; 
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <> {/* <-- Router ki jagah empty tag (Fragment) lagao */}
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#1a1a1a',
            color: '#fff',
            border: '1px solid #333'
          }
        }} 
      />
      <AppRoutes />
    </>
  );
}

export default App;