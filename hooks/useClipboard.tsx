import { useCallback } from 'react';

export const useClipboard = () => {
  const writeToClipboard = useCallback(async (value: string): Promise<boolean> => {
    if (!window.isSecureContext) {
      console.warn('Cannot access clipboard in insecure contexts');
      return false;
    }
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }, []);
  return {
    writeToClipboard,
  };
};
