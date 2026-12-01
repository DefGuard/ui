import { uniq } from 'lodash-es';
import { isPresent } from '../../../utils/isPresent';

export type FlexCandidate = {
  id: string;
  visible: boolean;
  flex: boolean;
  locked: boolean;
};

const findClosestHeir = (columns: readonly FlexCandidate[], index: number) => {
  for (let distance = 1; distance < columns.length; distance++) {
    // the following column wins a tie with the preceding one
    for (const candidate of [columns[index + distance], columns[index - distance]]) {
      if (isPresent(candidate) && candidate.visible && !candidate.locked) {
        return candidate;
      }
    }
  }
  return null;
};

export const resolveFlexColumnIds = (columns: readonly FlexCandidate[]): string[] => {
  const visibleFlexIds = columns
    .filter((column) => column.visible && column.flex)
    .map((column) => column.id);
  if (visibleFlexIds.length > 0) return visibleFlexIds;

  const heirIds = columns.flatMap((column, index) => {
    if (!column.flex) return [];
    const heir = findClosestHeir(columns, index);
    return isPresent(heir) ? [heir.id] : [];
  });
  return uniq(heirIds);
};
