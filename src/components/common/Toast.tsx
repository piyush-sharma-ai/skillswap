import { Toaster } from 'sonner';
import { useApp } from '../../hooks/useApp';

export function ToastContainer() {
  const { state } = useApp();

  return (
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      mobileOffset={{ bottom: 76 }}
      theme={state.darkMode ? 'dark' : 'light'}
      toastOptions={{
        className: 'rounded-xl font-sans',
      }}
    />
  );
}
