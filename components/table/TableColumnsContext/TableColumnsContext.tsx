import { createContext, useContext } from 'react';

export type TableColumnsContextValue = {
  visibleColumnIds: string[];
  hasSelectColumn: boolean;
  hasExpandColumn: boolean;
};

export const TableColumnsContext = createContext<TableColumnsContextValue | null>(null);

export const useTableColumnsContext = () => {
  const context = useContext(TableColumnsContext);
  if (!context) {
    throw new Error('useTableColumnsContext must be used inside TableBody');
  }
  return context;
};
