
import { PropertyTypesSchema, ObjectTypeDefinition } from "../type/commonType";
import { LocalObjectPropertyType } from "../propertyType/commonPropertyType";
import {
  componentCategory,
  instrumentCategory,
  logbookEntryCategory,
} from "./category";

export const iLogGeneralInfoGroup = "General Info";

// Schema definitions for iLog base types
export const iLogBaseSchema: PropertyTypesSchema = {
  [iLogGeneralInfoGroup]: [
    { code: "NAME", type: "reference" },
    {
      code: "DESCRIPTION",
      type: "local",
      multivalued: false,
      dataType: "VARCHAR",
      label: "Description",
      description: "Description",
      metadata: null,
    }
  ],
};

// Empty schema and type definition
export const EMPTY_SCHEMA: PropertyTypesSchema = {};
export const EMPTY_TYPE_DEFINITION: ObjectTypeDefinition = {
  code: "",
  generatedCodePrefix: "",
  description: "",
  propertyTypes: EMPTY_SCHEMA,
  category: "",
};

export const LOCATION_PROPERTY_CODE = "LOCATION";

// The LOCATION property of instruments and components. It points to a location object (e.g. a
// room), or for a component to the instrument it is attached to. Which object types are locations
// is stored in its object_subtypes metadata, edited with "Set as Location" in the Settings
// (see apis/type/locationTypes.ts). Location types deliberately have no category: iLog doesn't
// manage them, it only needs to know which objects can be a location. The list doesn't include
// instrument types, although a component's LOCATION can hold an instrument, so LOCATION keeps its
// own picker. See "Why Location types are not a category" in docs/instance-agnostic.md.
export const locationPropertyType: LocalObjectPropertyType = {
  code: LOCATION_PROPERTY_CODE,
  type: "local",
  multivalued: false,
  dataType: "OBJECT",
  objectType: "",
  label: "Location",
  description: "Location",
  metadata: null,
};

// Component schema
export const COMPONENT_SCHEMA: PropertyTypesSchema = {
  ...iLogBaseSchema,
  [iLogGeneralInfoGroup]: [
    ...iLogBaseSchema[iLogGeneralInfoGroup],
    locationPropertyType,
  ],
};

// Instrument schema
export const INSTRUMENT_SCHEMA: PropertyTypesSchema = {
  ...iLogBaseSchema,
  [iLogGeneralInfoGroup]: [
    ...iLogBaseSchema[iLogGeneralInfoGroup],
    locationPropertyType,
  ],
  ["Components"]: [],
};

// Logbook entry schema.
// Logbook entry types are recognized by their category, and so are their entries, in whatever collection they are stored.
// VALID_FROM is always written by the logbook entry creator.
export const LOGBOOK_ENTRY_SCHEMA: PropertyTypesSchema = {
  [iLogGeneralInfoGroup]: [
    { code: "NAME", type: "reference" },
    {
      code: "DESCRIPTION",
      type: "local",
      multivalued: false,
      dataType: "VARCHAR",
      label: "Description",
      description: "Description",
      metadata: null,
    },
    {
      code: "VALID_FROM",
      type: "local",
      multivalued: false,
      dataType: "VARCHAR",
      label: "ValidFrom",
      description: "ValidFrom",
      metadata: null,
    },
  ],
};

// Base schema of each iLog category, i.e. the properties every type of that category has
export const getCategorySchema = (category: string): PropertyTypesSchema => {
  switch (category) {
    case instrumentCategory:
      return INSTRUMENT_SCHEMA;
    case componentCategory:
      return COMPONENT_SCHEMA;
    case logbookEntryCategory:
      return LOGBOOK_ENTRY_SCHEMA;
    default:
      return EMPTY_SCHEMA;
  }
};
