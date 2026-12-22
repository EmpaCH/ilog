import openbis from "@openbis/openbis.esm";

export interface ComponentSort {
  column: string | number | undefined;
  direction: "ascending" | "descending" | undefined;
}

// The text a row is sorted by for a column: its name (or code), its code, or its type
const sortText = (sample: openbis.Sample, column: ComponentSort["column"]): string => {
  if (column === "code") return sample.getCode();
  if (column === "name") return sample.getProperty("NAME") || sample.getCode();
  return sample.getType().getCode();
};

/**
 * The order of the rows in a component selection list: sorted by the chosen column, then grouped,
 * keeping that order within each group:
 * 1. the selected components: while editing an instrument, those attached to it, and in any mode
 *    the ones the user selects;
 * 2. the components available to attach;
 * 3. the components attached to another instrument, which can't be selected.
 * @param components - The rows to show.
 * @param sort - The column and direction to sort by.
 * @param selectedPermIds - The permIds of the selected components.
 * @param disabledPermIds - The permIds of the components attached to another instrument.
 */
export function orderComponentRows(
  components: openbis.Sample[],
  sort: ComponentSort,
  selectedPermIds: Set<string>,
  disabledPermIds: Set<string>,
): openbis.Sample[] {
  const sorted = [...components].sort((a, b) => {
    const cmp = sortText(a, sort.column).localeCompare(sortText(b, sort.column), undefined, { numeric: true });
    return sort.direction === "descending" ? -cmp : cmp;
  });
  const group = (sample: openbis.Sample) => {
    const permId = sample.getPermId().getPermId();
    if (selectedPermIds.has(permId)) return 0;
    return disabledPermIds.has(permId) ? 2 : 1;
  };
  // Array.prototype.sort is stable, so the column order is kept within each group
  return sorted.sort((a, b) => group(a) - group(b));
}
