export * from "../eln/elnSettings";
export * from "./environment";
export * from "./category";
export * from "./types";

/**
 * The property values for a newly selected type: one entry per property of the type, keeping the
 * value already entered for it (e.g. a name typed before switching types) and dropping the values
 * of properties the type doesn't have, which openBIS would reject on creation.
 * @param values - The current property values
 * @param propertyCodes - The codes of the selected type's properties
 */
export function keepPropertyValues(
  values: { [code: string]: any },
  propertyCodes: string[],
): { [code: string]: any } {
  return Object.fromEntries(propertyCodes.map((code) => [code, values[code]]));
}

/**
 * Strips the vocabulary name from a property value if it's in the format "VALUE [VOCABULARY]"
 * @param propertyValue - The property value potentially containing vocabulary name
 * @returns The cleaned property value without the vocabulary name
 */
export function stripVocabularyName(propertyValue: any): any {
  if (!propertyValue || typeof propertyValue !== 'string') {
    return propertyValue;
  }
  // Remove trailing " [VOCABULARY_NAME]" pattern
  return propertyValue.replace(/\s*\[[^\]]*\]$/, '').trim();
}

/**
 * The collection to show after the type of a new object or logbook entry changes. The new type's
 * default collection is preselected. Without one, a collection that the previous type filled in is
 * cleared, since it belonged to that type; a collection the user chose is kept.
 * @param current - The collection chosen so far, "" if none.
 * @param previousDefault - The default collection of the previous type, if any.
 * @param newDefault - The default collection of the new type, if any.
 */
export function collectionAfterTypeChange(
  current: string,
  previousDefault: string | undefined,
  newDefault: string | undefined,
): string {
  if (newDefault) return newDefault;
  return previousDefault && current === previousDefault ? "" : current;
}
