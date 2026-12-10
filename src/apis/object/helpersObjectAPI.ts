import openbis from "@openbis/openbis.esm";
import {
  ObjectDefinition,
  ReconstructedHistory,
} from "./commonObject";
import { stripVocabularyName } from "../shared/common";
import { getSampleCategory } from "../shared/category";


export function createEmptyObjectDefinition(): ObjectDefinition {
  return {
    id: null,
    category: "",
    collectionIdentifier: "",
    type: "",
    propertiesSchema: {},
    propertyValues: {},
  };
}

/**
 * Converts an openBIS Sample and a list of property history entries to a local ObjectDefinition.
 * Each entry's property value is used as-is; vocabulary prefixes are stripped.
 * If the same property appears more than once in the list, the values are collected into an array.
 * @param sample - The openBIS Sample to convert.
 * @param history - The property history entries representing the object state at a given point in time.
 * @returns The corresponding local ObjectDefinition.
 */
export function convertOpenBISPropertyHistoryEntryListToObjectDefinition(
  sample: openbis.Sample,
  history: openbis.PropertyHistoryEntry[],
): ObjectDefinition {
  const transformedHistory = history.reduce((acc: { [key: string]: any }, curr) => {
    const propertyName = curr.getPropertyName();
    let propertyValue = curr.getPropertyValue();
    
    // Strip vocabulary name from the value if present
    if (typeof propertyValue === 'string') {
      propertyValue = stripVocabularyName(propertyValue);
    }

    // If property already exists, convert to array or append to existing array
    if (acc[propertyName]) {
      if (Array.isArray(acc[propertyName])) {
        acc[propertyName].push(propertyValue);
      } else {
        acc[propertyName] = [acc[propertyName], propertyValue];
      }
    } else {
      acc[propertyName] = propertyValue;
    }
    return acc;
  }, {});

  return {
    id: sample.getIdentifier(),
    category: getSampleCategory(sample),
    collectionIdentifier: sample.getExperiment()?.getIdentifier()?.getIdentifier() ?? "",
    type: sample.getType().getCode(),
    propertiesSchema: {},
    propertyValues: transformedHistory,
  };
}

/**
 * Reconstructs the full object state at each point in time from its property history entries.
 *
 * There is a snapshot for every time an entry starts or ends, holding every entry
 * valid at that time, so each snapshot contains the complete set of properties
 * (with all values of multi-value properties), and cleared properties are gone.
 *
 * @param history - The list of property history entries from openBIS.
 * @returns A map from timestamp (ms, as string) to the full list of property
 *   history entries representing the object state at that point in time.
 */
export function reconstructHistory(
  history: openbis.PropertyHistoryEntry[],
): ReconstructedHistory {
  const validFromDict: { [key: string]: openbis.PropertyHistoryEntry[] } = {};

  // Every entry holds one value of a property from validFrom until validTo (none while it is
  // still the current value). A change ends the old entry and starts a new one; clearing a
  // property only ends its entry; a multi-value property has one entry per value. So the state
  // at a point in time is every entry valid at that time, and it changes whenever an entry
  // starts or ends.
  const validTo = (entry: openbis.PropertyHistoryEntry): number | null =>
    (entry.getValidTo() as number | null | undefined) ?? null;
  const times = new Set<number>();
  history.forEach(entry => {
    times.add(entry.getValidFrom() as number);
    const end = validTo(entry);
    if (end !== null) {
      times.add(end);
    }
  });

  Array.from(times).sort((a, b) => a - b).forEach(time => {
    validFromDict[time.toString()] = history.filter(entry => {
      const end = validTo(entry);
      return (entry.getValidFrom() as number) <= time && (end === null || end > time);
    });
  });

  return validFromDict;
};
