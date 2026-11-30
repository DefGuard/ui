import { createContext } from 'react';

// lets cells rendered inside a column, including custom expanded row cells, size themselves
export const TableColumnIdContext = createContext<string | null>(null);
