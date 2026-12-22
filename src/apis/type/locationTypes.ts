import openbis from "@openbis/openbis.esm";
import {
  OBJECT_SUBTYPES_KEY,
  convertPropertyTypeToCreation,
} from "../propertyType/commonPropertyType";
import { LOCATION_PROPERTY_CODE, iLogGeneralInfoGroup, locationPropertyType } from "../shared/types";
import { getSampleCategory } from "../shared/category";

const parseCodes = (value: string | undefined): string[] =>
  (value ?? "").split(",").map((code) => code.trim()).filter(Boolean);

async function getLocationPropertyType(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<openbis.PropertyType | undefined> {
  const fetchOptions = new openbis.PropertyTypeFetchOptions();
  fetchOptions.withSampleType();
  const result = await api.getPropertyTypes(
    [new openbis.PropertyTypePermId(LOCATION_PROPERTY_CODE)],
    fetchOptions,
  );
  return result[LOCATION_PROPERTY_CODE];
}

/**
 * Why an existing LOCATION property type can't be used by iLog, which stores permIds of
 * locations and instruments in it. iLog only creates LOCATION when it is missing, so a lab may
 * already have one of another kind.
 * @param propertyType - The LOCATION property type, fetched with its object type, or undefined
 *   if it doesn't exist yet (iLog then creates a suitable one).
 * @returns A description of the problem, or null if iLog can use it.
 */
export function getLocationPropertyProblem(propertyType: openbis.PropertyType | undefined): string | null {
  if (!propertyType) {
    return null;
  }
  const dataType = String(propertyType.getDataType());
  if (dataType !== "SAMPLE") {
    return `LOCATION is a property of data type ${dataType}, not Object.`;
  }
  const objectType = propertyType.getSampleType()?.getCode();
  if (objectType) {
    return `LOCATION only accepts objects of type ${objectType}, so components can't be attached to instruments and only ${objectType} objects can be locations.`;
  }
  return null;
}

/**
 * Check whether iLog can use the LOCATION property type of this openBIS instance.
 * @param api - The OpenBIS JavaScript facade instance.
 * @returns A description of the problem, or null if iLog can use it or it doesn't exist yet.
 */
export async function checkLocationPropertyType(api: openbis.OpenBISJavaScriptFacade): Promise<string | null> {
  return getLocationPropertyProblem(await getLocationPropertyType(api));
}

/**
 * Create the LOCATION property type if it doesn't exist yet.
 * @param api - The OpenBIS JavaScript facade instance.
 */
async function ensureLocationPropertyType(api: openbis.OpenBISJavaScriptFacade): Promise<void> {
  if (!(await getLocationPropertyType(api))) {
    await api.createPropertyTypes([convertPropertyTypeToCreation(locationPropertyType)!]);
  }
}

/**
 * Get the codes of the object types marked as Location.
 * @param api - The OpenBIS JavaScript facade instance.
 * @returns The type codes, empty if the LOCATION property type doesn't exist yet.
 */
export async function getLocationTypeCodes(api: openbis.OpenBISJavaScriptFacade): Promise<string[]> {
  const propertyType = await getLocationPropertyType(api);
  return parseCodes(propertyType?.getMetaData()?.[OBJECT_SUBTYPES_KEY]);
}

/**
 * Add object types to and remove them from the Location types, creating the LOCATION property
 * type first if needed.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param add - Codes of the types to mark as Location.
 * @param remove - Codes of the types that are no longer Location.
 */
export async function updateLocationTypeCodes(
  api: openbis.OpenBISJavaScriptFacade,
  { add = [], remove = [] }: { add?: string[]; remove?: string[] },
): Promise<void> {
  const current = await getLocationTypeCodes(api);
  const codes = [...new Set([...current, ...add])].filter((code) => !remove.includes(code)).sort();
  if (codes.join(",") === [...current].sort().join(",")) {
    return;
  }
  await ensureLocationPropertyType(api);
  const update = new openbis.PropertyTypeUpdate();
  update.setTypeId(new openbis.PropertyTypePermId(LOCATION_PROPERTY_CODE));
  if (codes.length > 0) {
    update.getMetaData().put(OBJECT_SUBTYPES_KEY, codes.join(","));
  } else {
    update.getMetaData().remove([OBJECT_SUBTYPES_KEY]);
  }
  await api.updatePropertyTypes([update]);
}

/**
 * Assign the LOCATION property to an object type that doesn't have it yet, at the end of its
 * General Info section, creating the property type first if needed.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param sampleType - The object type, fetched with its property assignments.
 */
export async function ensureLocationAssigned(
  api: openbis.OpenBISJavaScriptFacade,
  sampleType: openbis.SampleType,
): Promise<void> {
  const assignments = sampleType.getPropertyAssignments() ?? [];
  if (assignments.some((a) => a.getPropertyType()?.getCode() === LOCATION_PROPERTY_CODE)) {
    return;
  }
  await ensureLocationPropertyType(api);
  const creation = new openbis.PropertyAssignmentCreation();
  creation.setPropertyTypeId(new openbis.PropertyTypePermId(LOCATION_PROPERTY_CODE));
  creation.setSection(iLogGeneralInfoGroup);
  creation.setOrdinal(Math.max(0, ...assignments.map((a) => a.getOrdinal() ?? 0)) + 1);
  creation.setShowInEditView(true);
  const update = new openbis.SampleTypeUpdate();
  update.setTypeId(sampleType.getPermId());
  update.getPropertyAssignments().add([creation]);
  await api.updateSampleTypes([update]);
}

/**
 * Whether an object can be picked as a location: its type is in the Location types list and is not
 * an iLog type. The list is the LOCATION property's object_subtypes, which a lab may have filled
 * before using iLog, e.g. with instrument types as well (as on Lab 205). An instrument is never
 * picked as a location: a component gets one only by being attached to it, from the instrument.
 * @param object - The object, fetched with its type.
 * @param locationTypeCodes - The Location types, or undefined while they are loading.
 */
export function isLocationObject(object: openbis.Sample, locationTypeCodes: Set<string> | undefined): boolean {
  return !!locationTypeCodes?.has(object.getType().getCode()) && getSampleCategory(object) === "";
}
