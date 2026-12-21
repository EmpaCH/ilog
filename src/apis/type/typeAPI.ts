import openbis from "@openbis/openbis.esm";
import {
  convertObjectTypeDefinitionToOperations,
  convertCreationsToOperations,
  convertPropertyTypesSchemaToUpdateOperations,
  convertObjectTypeDefinitionToUpdateOperations
} from "./helpersTypeAPI";
import {
  ObjectTypeDefinition,
  PropertyTypesSchema,
  findDescendants,
} from "./commonType";
import { getPropertyTypes } from "../propertyType/propertyTypeAPI";
import {
  registerObjectTypeInElnSettings,
  unregisterObjectTypeInElnSettings,
} from "../eln/elnSettings";
import {
  categoryMetadataKey,
  componentCategory,
  defaultAncestorMetadataKey,
  getTypeCategory,
  instrumentCategory,
  legacyCategoryMetadataKey,
} from "../shared/category";
import { ensureLocationAssigned } from "./locationTypes";

/**
 * Enable an object type in the ELN after it was created or updated, so it is shown in the ELN menus.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param typeCode - The code of the object type.
 * @throws An error explaining that the type itself was saved, if the ELN settings could not be updated.
 */
export async function enableObjectTypeInEln(
  api: openbis.OpenBISJavaScriptFacade,
  typeCode: string,
): Promise<void> {
  try {
    await registerObjectTypeInElnSettings(api, typeCode);
  } catch (error) {
    throw new Error(
      `The type ${typeCode} was saved, but it could not be enabled in the ELN settings, ` +
      `so it may not be shown in the ELN: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export function createObjectTypeFetchOptions(): openbis.SampleTypeFetchOptions {
  const fo = new openbis.SampleTypeFetchOptions();
  const ao = new openbis.PropertyAssignmentFetchOptions();
  const po = new openbis.PropertyTypeFetchOptions();
  po.withSampleType();
  po.withVocabulary();

  ao.withEntityType();
  ao.withPropertyTypeUsing(po);
  fo.withPropertyAssignmentsUsing(ao);

  // If you need to access validation plugins or other metadata
  fo.withValidationPlugin();
  return fo;
}

/**
 * Get all object types and apply filtering by code if search field is provided.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param search - The search string to filter types by code.
 * @returns A promise that resolves to an array of SampleType objects.
 */
export async function getAllObjectTypes(
  api: openbis.OpenBISJavaScriptFacade,
  search: string = ""
): Promise<openbis.SampleType[]> {
  const sc = new openbis.SampleTypeSearchCriteria();
  if (search && search.trim()) {
    sc.withCode().thatStartsWith(search.toUpperCase());
  }
  const fo = createObjectTypeFetchOptions();
  const result = await api.searchSampleTypes(sc, fo);
  return result.getObjects();
}


/**
 * Get all iLog object types (instrument, component and logbook entry types, not location types) and apply filtering by code if search field is provided.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param search - The search string to filter types by code.
 * @returns A promise that resolves to an array of SampleType objects.
 */
export async function getIlogObjectTypes(
  api: openbis.OpenBISJavaScriptFacade,
  search: string = ""
): Promise<openbis.SampleType[]> {
  const allTypes = await getAllObjectTypes(api, search);
  // Location types have no category: they are only referenced by iLog objects (see locationTypes.ts)
  return allTypes.filter((type) => getTypeCategory(type) !== "");
}

/**
 * Get a specific object type with requested permId.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param permId - The permId to search for.
 * @returns A promise that resolves to a SampleType object.
 */
export async function getObjectType(
  api: openbis.OpenBISJavaScriptFacade,
  permId: string,
): Promise<openbis.SampleType | undefined> {
  const sc = new openbis.SampleTypeSearchCriteria();
  sc.withCode().thatEquals(permId);
  const fo = createObjectTypeFetchOptions();
  const result = await api.searchSampleTypes(sc, fo);
  return result.getObjects()[0];
}

// /**
//  * Create a new object type and automatically enable it in ELN settings.
//  * @param api - The OpenBIS JavaScript facade instance.
//  * @param otd - The object type definition.
//  */
// export async function createObjectType(
//   api: openbis.OpenBISJavaScriptFacade,
//   otd: ObjectTypeDefinition
// ): Promise<void> {
//   const existingPropertyTypes = await getPropertyTypes(api);
//   const existingObjectTypes = await getAllObjectTypes(api);
//   const creations = convertObjectTypeDefinitionToOperations(otd);

//   const filteredPropertyTypeCreations = creations.propertyTypeCreations?.filter(
//     (creation) => {
//       // Check if there is no element in existingPropertyTypes with the same code as the current creation
//       return !existingPropertyTypes.some((type) => type.code === creation.getCode());
//     }
//   );
//   const filteredObjectTypeCreations = creations.objectTypeCreations?.filter(
//     (creation) => {
//       // Check if there is no element in existingObjectTypes with the same code as the current creation
//       return !existingObjectTypes.some((type) => type.getCode() === creation.getCode());
//     }
//   );

//   const ops = convertCreationsToOperations({
//     propertyTypeCreations: filteredPropertyTypeCreations,
//     objectTypeCreations: filteredObjectTypeCreations,
//   });
//   const props = new openbis.SynchronousOperationExecutionOptions();
//   props.setExecuteInOrder(true);
//   await api.executeOperations(ops, props);
// }

/**
 * Update an existing object type, creating property types it uses that do not exist yet.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param otd - The object type definition.
 * @param typeId - The ID of the type to update.
 */
export async function updateObjectType(
  api: openbis.OpenBISJavaScriptFacade,
  otd: ObjectTypeDefinition
): Promise<void> {
  const existingPropertyTypes = await getPropertyTypes(api);
  const existingObjectTypes = await getAllObjectTypes(api);
  const creations = convertObjectTypeDefinitionToOperations(otd);

  // First Create non existing property types and object types
  const filteredPropertyTypeCreations = creations.propertyTypeCreations?.filter(
    (creation) => {
      // Check if there is an element in existingPropertyTypes with the same code as the current creation
      return !existingPropertyTypes.some((type) => type.code === creation.getCode());
    }
  );
  const filteredObjectTypeCreations = creations.objectTypeCreations?.filter(
    (creation) => {
      // Check if there is an element in existingObjectTypes with the same code as the current creation
      return !existingObjectTypes.some((type) => type.getCode() === creation.getCode());
    }
  );

  const ops = convertCreationsToOperations({
    propertyTypeCreations: filteredPropertyTypeCreations,
    objectTypeCreations: filteredObjectTypeCreations,
  });
  const props = new openbis.SynchronousOperationExecutionOptions();
  props.setExecuteInOrder(true);
  await api.executeOperations(ops, props);

  // Then update the existing property types 
  const updatePropOps = convertPropertyTypesSchemaToUpdateOperations(
    otd.propertyTypes as PropertyTypesSchema, existingPropertyTypes);
  if (updatePropOps.length > 0) {
    const propertyUpdateOperation = new openbis.UpdatePropertyTypesOperation(updatePropOps);
    await api.executeOperations([propertyUpdateOperation], props);
  }

  // Finally update the object type
  const updateOps = convertObjectTypeDefinitionToUpdateOperations(
    otd, existingObjectTypes);
  if (updateOps.length > 0) {
    const sampleTypeUpdateOperation = new openbis.UpdateSampleTypesOperation(updateOps);
    await api.executeOperations([sampleTypeUpdateOperation], props);
  }

  // Types derived from this one get the properties it gained
  const subtypeUpdates = planSubtypePropertyAdditions(otd, existingObjectTypes);
  if (subtypeUpdates.length > 0) {
    await api.executeOperations([new openbis.UpdateSampleTypesOperation(subtypeUpdates)], props);
  }

  // Also enables types that were created before iLog registered them in the ELN
  await enableObjectTypeInEln(api, otd.code.toUpperCase());
}

/**
 * Plan adding a type's properties to all types derived from it (its children, their children,
 * ...), which only get a copy of the parent's properties when they are created. Each property a
 * derived type lacks is added in the same section as in the parent, after the derived type's own
 * properties. Properties are never removed from derived types: their objects may hold values.
 * @param parent - The parent type as it is saved.
 * @param allTypes - All object types, fetched with their property assignments.
 * @returns One update per derived type that lacks properties.
 */
export function planSubtypePropertyAdditions(
  parent: ObjectTypeDefinition,
  allTypes: openbis.SampleType[],
): openbis.SampleTypeUpdate[] {
  const parentCode = parent.code.toUpperCase();
  const descendants = findDescendants(
    parentCode,
    allTypes.map((t) => ({ code: t.getCode(), baseType: t.getMetaData()?.["baseType"] }))
  );

  const parentProperties = Object.entries(parent.propertyTypes).flatMap(([section, properties]) =>
    properties.map((property) => ({ code: property.code.toUpperCase(), section }))
  );

  const updates: openbis.SampleTypeUpdate[] = [];
  for (const type of allTypes) {
    if (type.getCode() === parentCode || !descendants.has(type.getCode().toUpperCase())) continue;
    const assignments = type.getPropertyAssignments() ?? [];
    const assigned = new Set(assignments.map((a) => a.getPropertyType()?.getCode()));
    const missing = parentProperties.filter((p) => !assigned.has(p.code));
    if (missing.length === 0) continue;

    let ordinal = Math.max(0, ...assignments.map((a) => a.getOrdinal() ?? 0));
    const creations = missing.map(({ code, section }) => {
      const creation = new openbis.PropertyAssignmentCreation();
      creation.setPropertyTypeId(new openbis.PropertyTypePermId(code));
      creation.setSection(section);
      creation.setOrdinal(++ordinal);
      creation.setShowInEditView(true);
      return creation;
    });
    const update = new openbis.SampleTypeUpdate();
    update.setTypeId(type.getPermId());
    update.getPropertyAssignments().add(creations);
    updates.push(update);
  }
  return updates;
}

/**
 * Delete an object type.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param typeId - The ID of the type to delete.
 */
export async function deleteObjectType(
  api: openbis.OpenBISJavaScriptFacade,
  typeId: openbis.EntityTypePermId
): Promise<void> {
  const stdo = new openbis.SampleTypeDeletionOptions();
  stdo.setReason("Type no longer needed.");
  await api.deleteSampleTypes([typeId], stdo);
  try {
    await unregisterObjectTypeInElnSettings(api, typeId.getPermId());
  } catch (error) {
    // The type is deleted; a leftover ELN settings entry for it does no harm
    console.warn(`Could not remove ${typeId.getPermId()} from the ELN settings:`, error);
  }
}

/**
 * Update an existing object type's metadata to automatically include it in iLog.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param permId - The ID of the type to update.
 */
// export async function importObjectTypeToIlog(
//   api: openbis.OpenBISJavaScriptFacade,
//   permId: string,
// ): Promise<void> {
//   const sc = new openbis.SampleTypeSearchCriteria();
//   sc.withCode().thatEquals(permId);
//   const fo = createObjectTypeFetchOptions();
//   const result = await api.searchSampleTypes(sc, fo);
//   const sampleType = result.getObjects()[0];
//   if (!sampleType) return;

//   const existingMetadata: Record<string, string> = sampleType.getMetaData() ?? {};
//   const update = new openbis.SampleTypeUpdate();
//   update.setTypeId(sampleType.getPermId());
//   update.getMetaData().set([{ ...existingMetadata, ilog: "true" }]);

//   const props = new openbis.SynchronousOperationExecutionOptions();
//   props.setExecuteInOrder(true);
//   await api.executeOperations([new openbis.UpdateSampleTypesOperation([update])], props);
// }

/**
 * Remove an existing object type from iLog by removing the category keys from its metadata.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param permId - The ID of the type to update.
 */
export async function removeObjectTypeFromIlog(
  api: openbis.OpenBISJavaScriptFacade,
  permId: string,
): Promise<void> {
  const sc = new openbis.SampleTypeSearchCriteria();
  sc.withCode().thatEquals(permId);
  const fo = createObjectTypeFetchOptions();
  const result = await api.searchSampleTypes(sc, fo);
  const sampleType = result.getObjects()[0];
  if (!sampleType) return;

  const existingMetadata: Record<string, string> = { ...(sampleType.getMetaData() ?? {}) };
  delete existingMetadata[categoryMetadataKey];
  delete existingMetadata[legacyCategoryMetadataKey];
  delete existingMetadata[defaultAncestorMetadataKey];

  const update = new openbis.SampleTypeUpdate();
  update.setTypeId(sampleType.getPermId());
  update.getMetaData().set([existingMetadata]);

  const props = new openbis.SynchronousOperationExecutionOptions();
  props.setExecuteInOrder(true);
  await api.executeOperations([new openbis.UpdateSampleTypesOperation([update])], props);
}

/**
 * Set the default ancestor of new types of a category: the type of that category preselected as
 * ancestor when the category is chosen in the Types page. Any other default of the category is
 * cleared.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param category - The category (e.g. "INSTRUMENT").
 * @param code - The code of the type to use, "" for none.
 */
export async function setDefaultAncestor(
  api: openbis.OpenBISJavaScriptFacade,
  category: string,
  code: string,
): Promise<void> {
  const types = await getIlogObjectTypes(api);
  const updates = types
    .filter((type) => getTypeCategory(type) === category)
    .flatMap((type) => {
      const isDefault = type.getMetaData()?.[defaultAncestorMetadataKey] === "true";
      const shouldBeDefault = type.getCode() === code;
      if (isDefault === shouldBeDefault) return [];
      const update = new openbis.SampleTypeUpdate();
      update.setTypeId(type.getPermId());
      if (shouldBeDefault) {
        update.getMetaData().put(defaultAncestorMetadataKey, "true");
      } else {
        update.getMetaData().remove([defaultAncestorMetadataKey]);
      }
      return [update];
    });
  if (updates.length > 0) {
    await api.updateSampleTypes(updates);
  }
}

/**
 * Set the iLog category of an object type.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param permId - The code/permId of the type to update.
 * @param category - The category to set (e.g. "INSTRUMENT").
 */
export async function setObjectTypeCategory(
  api: openbis.OpenBISJavaScriptFacade,
  permId: string,
  category: string,
): Promise<void> {
  const sc = new openbis.SampleTypeSearchCriteria();
  sc.withCode().thatEquals(permId);
  const fo = createObjectTypeFetchOptions();
  const result = await api.searchSampleTypes(sc, fo);
  const sampleType = result.getObjects()[0];
  if (!sampleType) return;

  const existingMetadata: Record<string, string> = { ...(sampleType.getMetaData() ?? {}) };
  delete existingMetadata[legacyCategoryMetadataKey];
  // A default ancestor of another category is not the default of its new category
  if (getTypeCategory(sampleType) !== category) {
    delete existingMetadata[defaultAncestorMetadataKey];
  }
  const update = new openbis.SampleTypeUpdate();
  update.setTypeId(sampleType.getPermId());
  update.getMetaData().set([{ ...existingMetadata, [categoryMetadataKey]: category }]);

  const props = new openbis.SynchronousOperationExecutionOptions();
  props.setExecuteInOrder(true);
  await api.executeOperations([new openbis.UpdateSampleTypesOperation([update])], props);

  // Instruments and components have a location. The category is already set at this point, so a
  // failure here leaves the type in its category without LOCATION: say so, and how to fix it.
  if (category === instrumentCategory || category === componentCategory) {
    try {
      await ensureLocationAssigned(api, sampleType);
    } catch (error) {
      const label = category === instrumentCategory ? "Instrument" : "Component";
      throw new Error(
        `The type ${sampleType.getCode()} was set as ${label}, but the LOCATION property could not ` +
        `be added to it: ${error instanceof Error ? error.message : String(error)}. ` +
        `It is listed as missing LOCATION until the property is added.`
      );
    }
  }
}
