import openbis from "@openbis/openbis.esm";
import {
  PropertyType,
  LocalPropertyTypeVariants,
  LocalControlledVocabularyPropertyType,
  LocalObjectPropertyType,
  LocalPrimitivePropertyType,
  LocalPropertyType,
} from "../propertyType/commonPropertyType";
import { iLogGeneralInfoGroup } from "../shared/types";
import { defaultCollectionMetadataKey, colorMetadataKey, iconMetadataKey } from "../shared/environment";
import { getTypeCategory, logbookEntryCategory } from "../shared/category";

// Define primitive data types
const PRIMITIVE_DATA_TYPES = [
  "VARCHAR",
  "MULTILINE_VARCHAR",
  "DATE",
  "REAL",
  "BOOLEAN",
  "XML",
  "INTEGER",
  "TIMESTAMP",
  "HYPERLINK",
  "JSON",
] as const;

// Define reference data types
const REFERENCE_DATA_TYPES = ["OBJECT", "CONTROLLEDVOCABULARY"] as const;

// Define array data types
const ARRAY_DATA_TYPES = [
  "REAL[]",
  "TIMESTAMP[]",
  "INTEGER[]",
  "STRING[]",
] as const;

// Combine all data types
export const ALL_DATA_TYPES = [
  ...PRIMITIVE_DATA_TYPES,
  ...REFERENCE_DATA_TYPES,
  ...ARRAY_DATA_TYPES,
] as const;

// Define type aliases for different data types
type ReferenceDataType = (typeof REFERENCE_DATA_TYPES)[number];

type ArrayDataType = (typeof ARRAY_DATA_TYPES)[number];

export type PrimitiveDataType = (typeof PRIMITIVE_DATA_TYPES)[number];

export type DataType = ReferenceDataType | PrimitiveDataType | ArrayDataType;

// Interface for propertytypes schema
export interface PropertyTypesSchema {
  [group: string]: PropertyType[];
}

// Interface for object type definition
export interface ObjectTypeDefinition {
  code: string;
  generatedCodePrefix: string;
  description: string;
  propertyTypes: PropertyTypesSchema | ResolvedPropertyTypeSchema;
  baseType?: string;
  // iLog category of the type (see apis/shared/category.ts), "" if not an iLog type
  category: string;
  // Identifier of the collection new objects of this type are stored in by default
  defaultCollection?: string;
  // Color (hex) used to show objects of this type, e.g. logbook entries in the logbook
  color?: string;
  // Optional icon of a logbook entry type, stored in the type metadata
  icon?: string;
  metadata?: Record<string, string>;
}

// A resolved property type can be any `PropertyType` (either local variants or reference)
export type ResolvedPropertyType = PropertyType;

export interface ResolvedPropertyTypeSchema {
  [group: string]: PropertyType[];
}

export interface ResolvedObjectTypeDefinition extends ObjectTypeDefinition {
  propertyTypes: ResolvedPropertyTypeSchema;
}

// Interface for structured creations
export interface StructuredCreations {
  propertyTypeCreations?: openbis.PropertyTypeCreation[];
  propertyTypeUpdates?: openbis.PropertyTypeUpdate[];
  objectTypeCreations?: openbis.SampleTypeCreation[];
  objectTypeUpdates?: openbis.SampleTypeUpdate[];
}

/**
 * Converts a custom data type to an openBIS data type.
 * @param dataType - The custom data type to convert.
 * @returns The corresponding openBIS data type.
 */
export function convertDataTypeToOpenBISDataType(
  dataType: DataType
): openbis.DataType {
  let returnDataType;
  switch (dataType) {
    case "OBJECT": {
      returnDataType = openbis.DataType.SAMPLE;
      break;
    }
    case "BOOLEAN": {
      returnDataType = openbis.DataType.BOOLEAN;
      break;
    }
    case "MULTILINE_VARCHAR": {
      returnDataType = openbis.DataType.MULTILINE_VARCHAR;
      break;
    }
    case "CONTROLLEDVOCABULARY": {
      returnDataType = openbis.DataType.CONTROLLEDVOCABULARY;
      break;
    }
    case "REAL": {
      returnDataType = openbis.DataType.REAL;
      break;
    }
    case "INTEGER": {
      returnDataType = openbis.DataType.INTEGER;
      break;
    }
    case "TIMESTAMP": {
      returnDataType = openbis.DataType.TIMESTAMP;
      break;
    }
    case "JSON": {
      returnDataType = openbis.DataType.JSON;
      break;
    }
    case "HYPERLINK": {
      returnDataType = openbis.DataType.HYPERLINK;
      break;
    }
    case "XML": {
      returnDataType = openbis.DataType.XML;
      break;
    }
    case "REAL[]": {
      returnDataType = openbis.DataType.ARRAY_REAL;
      break;
    }
    case "INTEGER[]": {
      returnDataType = openbis.DataType.ARRAY_INTEGER;
      break;
    }
    case "TIMESTAMP[]": {
      returnDataType = openbis.DataType.ARRAY_TIMESTAMP;
      break;
    }
    case "STRING[]": {
      returnDataType = openbis.DataType.ARRAY_STRING;
      break;
    }
    case "DATE": {
      returnDataType = openbis.DataType.DATE;
      break;
    }
    case "VARCHAR": {
      returnDataType = openbis.DataType.VARCHAR;
      break;
    }
    default: {
      throw Error("Missing");
    }
  }
  return returnDataType;
}

/**
 * Converts an openBIS data type to a custom data type.
 * @param dataType - The openBIS data type to convert.
 * @returns The corresponding custom data type.
 */
function convertOpenBISDataTypeToDataType(
  dataType: openbis.DataType
): DataType {
  switch (dataType) {
    case openbis.DataType.SAMPLE: {
      return "OBJECT";
    }
    case openbis.DataType.VARCHAR: {
      return "VARCHAR";
    }
    case openbis.DataType.BOOLEAN: {
      return "BOOLEAN";
    }
    case openbis.DataType.MULTILINE_VARCHAR: {
      return "MULTILINE_VARCHAR";
    }
    case openbis.DataType.CONTROLLEDVOCABULARY: {
      return "CONTROLLEDVOCABULARY";
    }
    case openbis.DataType.REAL: {
      return "REAL";
    }
    case openbis.DataType.INTEGER: {
      return "INTEGER";
    }
    case openbis.DataType.TIMESTAMP: {
      return "TIMESTAMP";
    }
    case openbis.DataType.JSON: {
      return "JSON";
    }
    case openbis.DataType.HYPERLINK: {
      return "HYPERLINK";
    }
    case openbis.DataType.XML: {
      return "XML";
    }
    case openbis.DataType.ARRAY_REAL: {
      return "REAL[]";
    }
    case openbis.DataType.ARRAY_INTEGER: {
      return "INTEGER[]";
    }
    case openbis.DataType.ARRAY_TIMESTAMP: {
      return "TIMESTAMP[]";
    }
    case openbis.DataType.ARRAY_STRING: {
      return "STRING[]";
    }
    case openbis.DataType.DATE: {
      return "DATE";
    }
  }
  return "VARCHAR";
}

/**
 * Converts an openBIS property type to a local property type variant.
 * @param propertyType - The openBIS property type to convert.
 * @returns The corresponding local property type variant.
 */
export function convertOpenBISPropertyType(
  propertyType: openbis.PropertyType
): LocalPropertyTypeVariants {
  const dataType = propertyType.getDataType();
  const common = {
    code: propertyType.getCode(),
    label: propertyType.getLabel(),
    description: propertyType.getDescription(),
    dataType: convertOpenBISDataTypeToDataType(propertyType.getDataType()),
    multivalued: propertyType.isMultiValue(),
    metadata: propertyType.getMetaData(),
  };
  if (dataType == "CONTROLLEDVOCABULARY") {
    return {
      ...common,
      type: "local",
      vocabulary: propertyType.getVocabulary().getCode(),
    } as LocalControlledVocabularyPropertyType;
  } else if (dataType == "SAMPLE") {
    return {
      ...common,
      type: "local",
      objectType: propertyType.getSampleType() ? propertyType.getSampleType().getCode() : "any", // TODO: We need to fetch the actual object type here
    } as LocalObjectPropertyType;
  } else {
    return {
      ...common,
      type: "local",
    } as LocalPrimitivePropertyType;
  }
}

/**
 * Creates a new type schema based on a base type.
 * Currently, we only allow single inheritance
 * @param baseType
 * @param newType
 */
export function deriveType(
  baseType: ObjectTypeDefinition,
  newTypeCode: string
): ObjectTypeDefinition {
  return {
    ...baseType,
    code: newTypeCode,
    baseType: baseType.code,
  };
}

type Branded<T, B extends string> = T & { __brand: B };
type SerializedPropertyKey = Branded<`${string}:${DataType}`, "SerializedPropertyKey">;

/**
 * Transforms a property type into a serialized key.
 * This is used to create a unique key for the property type used to verify structural compatibility
 * @param key 
 * @returns 
 */
function serializePropertyType(key: LocalPropertyType): SerializedPropertyKey {
  return `${key.code}:${key.dataType}` as SerializedPropertyKey;
}


/**
 * Extract the list of all fields on an object as a set of
 * tuples (code, type)
 * @param type E
 * @returns
 */
function extractFields(type: ResolvedObjectTypeDefinition) {
  return new Set(
    Object.entries(type?.propertyTypes).flatMap(([propertyGroup, properties]) => {
      // Only serialize local property types (reference types don't have dataType)
      return properties
        .filter((prop) => (prop as any).type === "local")
        .map((prop) => {
          return serializePropertyType(prop as LocalPropertyType);
        });
    })
  );
}

/**
 * Check if the derived type is structurally compatible with the base type
 * TODO: recursively check all object types that are declared as properties
 * @param baseType C
 * @param derivedType
 */
export function checkValidSubType(
  baseType: ResolvedObjectTypeDefinition,
  derivedType: ResolvedObjectTypeDefinition
) {
  const baseFieldSet = extractFields(baseType);
  const derivedFieldSet = extractFields(derivedType);
  // `Set.prototype.isSupersetOf` is not standard across lib targets; implement explicitly
  for (const key of baseFieldSet) {
    if (!derivedFieldSet.has(key)) {
      return false;
    }
  }
  return true;
}

/**
 * Find the inheritance tree of a type
 * @param type
 * @param allTypes
 */
export function findAncestors(
  type: ResolvedObjectTypeDefinition,
  allTypes: ResolvedObjectTypeDefinition[]
) {
  function inner(
    type: ResolvedObjectTypeDefinition,
    allTypes: ResolvedObjectTypeDefinition[],
    ancestors: string[] = []
  ): string[] {
    // IF the type has a base type, we continue searching for its ancestors
    if (type.baseType !== undefined && type.baseType !== null) {
      // Find the base type in allTypes
      const baseType = allTypes.find((t) => t.code === type.baseType);
      if (baseType !== undefined) {
        const newAncestors = [baseType.code,...ancestors];
        return inner(baseType, allTypes, newAncestors);
      }
      // If the base type is not found, return the current ancestors
      return [...ancestors];
    }else{
      return ancestors;
    }
  }
  return inner(type, allTypes);
}

// A property group renamed to the name of another group keeps its own tab until the type is
// saved: its key gets this invisible separator and a number, which `groupName` leaves out
const duplicateGroupMarker = "⁣";

/**
 * The name of a property group, as shown and saved, from its key in the editor.
 * @param key - The key of the group in the property types schema.
 */
export function groupName(key: string): string {
  return key.split(duplicateGroupMarker)[0];
}

/**
 * Whether two group keys name the same group: names that differ only in case or spacing, such as
 * `General Info` and `general  info`, are the same group.
 * @param a - A group key or name.
 * @param b - Another group key or name.
 */
export function isSameGroup(a: string, b: string): boolean {
  const normalize = (key: string) => groupName(key).replace(/\s+/g, " ").trim().toLowerCase();
  return normalize(a) === normalize(b);
}

/**
 * The key for a group of the given name: the name itself, or the name with a hidden number when
 * another group already has that name.
 * @param name - The name of the group.
 * @param existingKeys - The keys of the other groups.
 */
export function uniqueGroupKey(name: string, existingKeys: string[]): string {
  if (!existingKeys.some((key) => isSameGroup(key, name))) return name;
  let n = 2;
  while (existingKeys.includes(`${name}${duplicateGroupMarker}${n}`)) n++;
  return `${name}${duplicateGroupMarker}${n}`;
}

/**
 * Merge the groups that have the same name, for saving: the properties of a later group are added
 * after those of the first group of that name, which keeps its position and its spelling.
 * @param schema - The properties by group key.
 */
export function mergeGroupsByName(schema: PropertyTypesSchema): PropertyTypesSchema {
  const merged: PropertyTypesSchema = {};
  for (const [key, properties] of Object.entries(schema)) {
    const name = Object.keys(merged).find((existing) => isSameGroup(existing, key)) ?? groupName(key);
    merged[name] = [...(merged[name] ?? []), ...properties];
  }
  return merged;
}

/**
 * Find the codes of all types derived from a type: its children, their children, and so on.
 * @param code - The code of the type.
 * @param allTypes - All types, with the code of their ancestor in `baseType`.
 */
export function findDescendants(
  code: string,
  allTypes: { code: string; baseType?: string }[],
): Set<string> {
  const descendants = new Set<string>();
  const toVisit = [code.toUpperCase()];
  while (toVisit.length > 0) {
    const parent = toVisit.pop()!;
    for (const type of allTypes) {
      const typeCode = type.code.toUpperCase();
      // Checking `descendants` also stops at a cycle in badly edited metadata
      if (type.baseType?.toUpperCase() === parent && !descendants.has(typeCode)) {
        descendants.add(typeCode);
        toVisit.push(typeCode);
      }
    }
  }
  return descendants;
}

/**
 * Whether a type has an ancestor that exists. An ancestor is set once and can't be changed or
 * removed afterwards; a type whose `baseType` names a type that doesn't exist (such as `ILOG`,
 * written by older iLog versions) counts as having none, so it can still get one.
 * @param baseType - The code of the type's ancestor as saved, if any.
 * @param allTypeCodes - The codes of all types.
 */
export function hasExistingAncestor(baseType: string | undefined, allTypeCodes: string[]): boolean {
  return !!baseType && allTypeCodes.some((code) => code.toUpperCase() === baseType.toUpperCase());
}

/**
 * The properties of an existing type after its (not yet saved) ancestor changes. The type keeps
 * its own properties and gets the new ancestor's properties it lacks, in the same section as in
 * the ancestor, after the section's own properties. Properties that only came from the previously
 * chosen ancestor, and that the saved type doesn't have, are taken away again.
 * @param current - The properties shown in the editor.
 * @param savedCodes - The codes of the properties the saved type has.
 * @param previousAncestor - The properties of the ancestor chosen before, if any.
 * @param newAncestor - The properties of the newly chosen ancestor, if any.
 */
export function switchAncestorProperties(
  current: PropertyTypesSchema,
  savedCodes: Set<string>,
  previousAncestor: PropertyTypesSchema | undefined,
  newAncestor: PropertyTypesSchema | undefined,
): PropertyTypesSchema {
  const upperSaved = new Set([...savedCodes].map((code) => code.toUpperCase()));
  const toRemove = new Set(
    Object.values(previousAncestor ?? {})
      .flat()
      .map((property) => property.code.toUpperCase())
      .filter((code) => !upperSaved.has(code))
  );
  const result: PropertyTypesSchema = {};
  for (const [section, properties] of Object.entries(current)) {
    const kept = properties.filter((property) => !toRemove.has(property.code.toUpperCase()));
    // A section emptied only by taking the previous ancestor's properties away goes with them
    if (kept.length > 0 || properties.length === 0) {
      result[section] = kept;
    }
  }
  const present = new Set(Object.values(result).flat().map((property) => property.code.toUpperCase()));
  for (const [ancestorSection, properties] of Object.entries(newAncestor ?? {})) {
    const missing = properties.filter((property) => !present.has(property.code.toUpperCase()));
    if (missing.length > 0) {
      // Into the type's group of the same name, if it has one
      const section = Object.keys(result).find((key) => isSameGroup(key, ancestorSection)) ?? ancestorSection;
      result[section] = [...(result[section] ?? []), ...missing];
      missing.forEach((property) => present.add(property.code.toUpperCase()));
    }
  }
  return result;
}

/**
 * Adds property types to an openBIS object type.
 * @param objectType - The openBIS object type to add property types to.
 */
export function convertPropertyAssignmentsToPropertyTypesSchema(
  propertyAssignments: openbis.PropertyAssignment[]
): PropertyTypesSchema {
  const propertyTypes: PropertyTypesSchema = {};

  // Order by ordinal rather than relying on the order openBIS returns
  propertyAssignments = [...propertyAssignments].sort(
    (a, b) => (a.getOrdinal() ?? 0) - (b.getOrdinal() ?? 0)
  );

  // Sections that differ only in case or spacing are one group, named as the first of them
  for (const assignment of propertyAssignments) {
    const section = assignment.getSection()?.trim() || iLogGeneralInfoGroup;
    const group = Object.keys(propertyTypes).find((key) => isSameGroup(key, section)) ?? section;
    // Converted values are local variants
    propertyTypes[group] = [...(propertyTypes[group] ?? []), convertOpenBISPropertyType(assignment.getPropertyType())];
  }

  return propertyTypes;
}

/**
 * Converts an openBIS SampleType to a local ObjectTypeDefinition.
 * @param sampleType - The openBIS SampleType to convert.
 * @returns The corresponding local ObjectTypeDefinition.
 */
export function convertOpenBISSampleTypeToObjectTypeDefinition(
  sampleType: openbis.SampleType
): ObjectTypeDefinition {
  const category = getTypeCategory(sampleType);
  const { icon, description } = getIconAndDescription(sampleType);
  return {
    code: sampleType.getCode(),
    generatedCodePrefix: sampleType.getGeneratedCodePrefix(),
    description,
    propertyTypes: convertPropertyAssignmentsToPropertyTypesSchema(
      sampleType.getPropertyAssignments()
    ),
    baseType: sampleType.getMetaData()["baseType"],
    category,
    defaultCollection: sampleType.getMetaData()[defaultCollectionMetadataKey],
    color: sampleType.getMetaData()[colorMetadataKey],
    icon,
  };
}

// Older iLog versions saved the icon at the start of the description:
// a leading run of symbols (e.g. an emoji) followed by whitespace counts as the icon
const legacyLeadingIconPattern = /^([^\p{L}\p{N}\s]+)\s+(.*)$/su;

/**
 * Get the icon and description of an object type. Only logbook entry types have an icon, stored
 * in the type metadata. For types saved by older iLog versions the icon is still split off the
 * start of the description; saving the type moves it to the metadata.
 * @param type - The openBIS sample type.
 */
function getIconAndDescription(type: openbis.SampleType): { icon?: string; description: string } {
  const description = type.getDescription() ?? "";
  if (getTypeCategory(type) !== logbookEntryCategory) {
    return { description };
  }
  const icon = type.getMetaData()?.[iconMetadataKey];
  if (icon) {
    return { icon, description };
  }
  const match = description.match(legacyLeadingIconPattern);
  return match ? { icon: match[1], description: match[2] } : { description };
}

/**
 * Turn an openBIS code such as `SAMPLE_PREP` into title case, such as `Sample Prep`.
 * @param code - The code to convert.
 */
function codeToTitleCase(code: string): string {
  return code
    .split("_")
    .filter((word) => word.length > 0)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Get the name iLog shows for an object type: its code, or for logbook entry types the code in title case,
 * with the icon in front when the type has one.
 * @param type - The openBIS sample type, fetched with its metadata.
 */
export function getTypeDisplayName(type: openbis.SampleType): string {
  if (getTypeCategory(type) !== logbookEntryCategory) {
    return type.getCode();
  }
  const { icon } = getIconAndDescription(type);
  const name = codeToTitleCase(type.getCode());
  return icon ? `${icon} ${name}` : name;
}

/**
 * The code to show after the ancestor of a new type changes. The code is prefilled with
 * `ANCESTOR.`, and the user can keep, complete or delete it. When the ancestor changes again, the
 * previous ancestor's prefix is replaced and what was typed after it is kept. A code the user
 * wrote without that prefix is left alone.
 * @param code - The code entered so far.
 * @param previousAncestor - The code of the previous ancestor, "" if there was none.
 * @param newAncestor - The code of the new ancestor, "" if there is none.
 */
export function prefillCodeForAncestor(code: string, previousAncestor: string, newAncestor: string): string {
  const previousPrefix = previousAncestor ? `${previousAncestor}.` : "";
  let rest: string;
  if (previousPrefix && code.toUpperCase().startsWith(previousPrefix.toUpperCase())) {
    rest = code.slice(previousPrefix.length);
  } else if (code === "") {
    rest = "";
  } else {
    return code;
  }
  return newAncestor ? `${newAncestor}.${rest}` : rest;
}

/**
 * The prefix of generated object codes when none is given: the first 4 characters of the type
 * code's last part, so that subtypes such as `LASER.FIBER` (`FIBE`) don't share their
 * ancestor's prefix (`LASE`).
 * @param code - The type code.
 */
export function defaultCodePrefix(code: string): string {
  const lastPart = code.split(".").filter((part) => part.length > 0).pop() ?? code;
  return lastPart.slice(0, 4);
}

/**
 * The default collection of a new type after its ancestor changes: the new ancestor's default
 * collection, unless the user chose another one. A collection that is empty or was taken from the
 * previous ancestor follows the new ancestor (and is cleared if it has none).
 * @param current - The default collection chosen so far, "" for none.
 * @param previousAncestorCollection - The previous ancestor's default collection, "" for none.
 * @param newAncestorCollection - The new ancestor's default collection, "" for none.
 */
export function inheritDefaultCollection(
  current: string,
  previousAncestorCollection: string,
  newAncestorCollection: string,
): string {
  return current === "" || current === previousAncestorCollection ? newAncestorCollection : current;
}

/**
 * Count, per property type code, the object types it is assigned to.
 * @param types - The object types, fetched with their property assignments.
 */
export function countPropertyTypeUsage(types: openbis.SampleType[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const type of types) {
    for (const assignment of type.getPropertyAssignments() ?? []) {
      const code = assignment.getPropertyType()?.getCode();
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }
  return counts;
}
