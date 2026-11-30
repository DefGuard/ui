import { createContext } from 'react';
import type { DgCell } from '../tableFeatures';

// biome-ignore lint/suspicious/noExplicitAny: cell generics are invariant, consumers only read column.id
export const TableCellContext = createContext<DgCell<any> | null>(null);
