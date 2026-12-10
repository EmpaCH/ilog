import openbis from "@openbis/openbis.esm";
import {
  OBJECT_SUBTYPES_KEY,
  convertPropertyTypeToCreation,
} from "../propertyType/commonPropertyType";
import { LOCATION_PROPERTY_CODE, iLogGeneralInfoGroup, locationPropertyType } from "../shared/types";

const parseCodes = (value: string | undefined): string[] =>
  (value ?? "").split(",").map((code) => code.trim()).filter(Boolean);

async function getLocationPropertyType(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<openbis.PropertyType | undefined> {
  const result = await api.getPropertyTypes(
    [new openbis.PropertyTypePermId(LOCATION_PROPERTY_CODE)],
    new openbis.PropertyTypeFetchOptions(),
  );
  return result[LOCATION_PROPERTY_CODE];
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
