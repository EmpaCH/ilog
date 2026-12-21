import openbis from "@openbis/openbis.esm";
import { setCollectionIds } from "../collection/collectionIdentifier";
import { componentCategory, getSampleCategory, instrumentCategory } from "../shared/category";

/**
 * Get all objects from the inventory.
 * @param api - The OpenBIS JavaScript facade instance.
 * @returns A promise that resolves to an array of Sample objects.
 */
export async function getAllObjects(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<openbis.Sample[]> {
  const sc = new openbis.SampleSearchCriteria();
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  fo.withPropertiesHistory();
  fo.withExperiment().withProject().withSpace();

  const ao = new openbis.PropertyAssignmentFetchOptions();
  const po = new openbis.PropertyTypeFetchOptions();
  po.withSampleType();
  po.withVocabulary();
  ao.withEntityType();
  ao.withPropertyTypeUsing(po);
  fo.withType().withPropertyAssignmentsUsing(ao);

  const result = await api.searchSamples(sc, fo);
  return result.getObjects();
}

/**
 * Get all objects from the iLog inventory Equipment collection.
 * @param api - The OpenBIS JavaScript facade instance.
 * @returns A promise that resolves to an array of Sample objects.
 */
export async function getIlogObjects(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<openbis.Sample[]> {
  const sc = new openbis.SampleSearchCriteria();
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  fo.withPropertiesHistory();
  fo.withExperiment().withProject().withSpace();

  const ao = new openbis.PropertyAssignmentFetchOptions();
  const po = new openbis.PropertyTypeFetchOptions();
  po.withSampleType();
  po.withVocabulary();
  ao.withEntityType();
  ao.withPropertyTypeUsing(po);
  fo.withType().withPropertyAssignmentsUsing(ao);

  const result = await api.searchSamples(sc, fo);
  return result.getObjects().filter(
    (sample) => getSampleCategory(sample) === componentCategory
      || getSampleCategory(sample) === instrumentCategory
  );
}

/**
 * Get all objects of a specific type.
 * @param api - The OpenBIS JavaScript facade instance.
 * @returns A promise that resolves to an array of Sample objects.
 */
export async function getObjectsOfType(
  api: openbis.OpenBISJavaScriptFacade,
  type: string,
): Promise<openbis.Sample[]> {
  const sc = new openbis.SampleSearchCriteria();
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  fo.withPropertiesHistory();
  fo.withExperiment().withProject().withSpace();

  const ao = new openbis.PropertyAssignmentFetchOptions();
  const po = new openbis.PropertyTypeFetchOptions();
  po.withSampleType();
  po.withVocabulary();
  ao.withEntityType();
  ao.withPropertyTypeUsing(po);
  fo.withType().withPropertyAssignmentsUsing(ao);

  const result = await api.searchSamples(sc, fo);
  return result.getObjects().filter(
    (sample) => sample.getType().getCode() === type
  );
}

/**
 * Get an object with its history and type, by permId. Codes are only unique within a space or
 * collection, so an object page must not look objects up by code.
 */
export async function getObject(
  api: openbis.OpenBISJavaScriptFacade,
  permId: string,
): Promise<openbis.Sample[]>{
  const sc = new openbis.SampleSearchCriteria();
  sc.withPermId().thatEquals(permId);
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  fo.withPropertiesHistory();
  fo.withExperiment().withProject().withSpace();

  const ao = new openbis.PropertyAssignmentFetchOptions();
  const po = new openbis.PropertyTypeFetchOptions();
  po.withSampleType();
  po.withVocabulary();
  ao.withEntityType();
  ao.withPropertyTypeUsing(po);
  fo.withType().withPropertyAssignmentsUsing(ao);

  const result = await api.searchSamples(sc, fo);
  return result.getObjects();
}

/**
 * Get the objects with a code. Only for old values that hold a code instead of a permId:
 * several objects can share a code.
 * Lab 205 migration only (component locations, see docs/lab205-migration.md): delete with
 * useGetObjectsByCode.
 */
export async function getObjectsByCode(
  api: openbis.OpenBISJavaScriptFacade,
  code: string,
): Promise<openbis.Sample[]> {
  const sc = new openbis.SampleSearchCriteria();
  sc.withCode().thatEquals(code);
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  const result = await api.searchSamples(sc, fo);
  return result.getObjects();
}

export async function getObjectByPermId(
  api: openbis.OpenBISJavaScriptFacade,
  permId: string,
): Promise<openbis.Sample | null> {
  const sc = new openbis.SampleSearchCriteria();
  sc.withId().thatEquals(new openbis.SamplePermId(permId));
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();

  const result = await api.searchSamples(sc, fo);
  const objects = result.getObjects();
  return objects.length > 0 ? objects[0] : null;
}

/**
 * Create a new object.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param type - The object type.
 * @param properties - The object properties.
 * @param collectionIdentifier - The identifier of the collection to store the object in (e.g. "/SPACE/PROJECT/COLLECTION").
 * @returns The permId of the created object.
 */
export async function createObject(
  api: openbis.OpenBISJavaScriptFacade,
  type: string,
  properties: object,
  collectionIdentifier: string,
): Promise<openbis.SamplePermId> {
  const newObj = new openbis.SampleCreation();
  newObj.setTypeId(new openbis.EntityTypePermId(type));
  newObj.setAutoGeneratedCode(true);
  setCollectionIds(newObj, collectionIdentifier);
  for (const [key, value] of Object.entries(properties)) {
    newObj.setProperty(key, value);
  }
  const [permId] = await api.createSamples([newObj]);
  return permId;
}

/**
 * Update an existing object.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param sampleId - The ID of the object to update.
 * @param name - The object updated name.
 */
export async function updateObject(
  api: openbis.OpenBISJavaScriptFacade,
  sampleId: openbis.ISampleId,
  properties: object,
): Promise<void> {
  const updateObj = new openbis.SampleUpdate();
  updateObj.setSampleId(sampleId);
  for (const [key, value] of Object.entries(properties)) {
    if (Array.isArray(value) && value.length === 0) {
      updateObj.setProperty(key, null);
    } else if (Array.isArray(value) && value.length === 1) {
      updateObj.setProperty(key, value[0]);
    } else if (Array.isArray(value) && value.length > 1) {
      // Multivalued properties take a list. A comma-joined string would be read as one value,
      // e.g. a single object whose permId is "A,B", which doesn't exist.
      updateObj.setProperty(key, value);
    } else if (value === "" || value === undefined || value === null) {
      updateObj.setProperty(key, null);
    } else {
      updateObj.setProperty(key, value);
    }
  }
  await api.updateSamples([updateObj]);
}

/**
 * Attach components to an instrument and detach them, by setting or clearing their LOCATION.
 * Only objects of component types are changed, so other objects selected in the instrument's
 * object properties (e.g. persons, rooms) are left alone. A component is only detached if it is
 * still attached to this instrument, not if it has been moved elsewhere in the meantime.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param instrumentPermId - The permId of the instrument.
 * @param attach - PermIds of the objects added to the instrument.
 * @param detach - PermIds of the objects removed from the instrument.
 */
export async function updateComponentLocations(
  api: openbis.OpenBISJavaScriptFacade,
  instrumentPermId: string,
  { attach = [], detach = [] }: { attach?: string[]; detach?: string[] },
): Promise<void> {
  const permIds = [...new Set([...attach, ...detach])];
  if (permIds.length === 0) {
    return;
  }
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  const samples = await api.getSamples(permIds.map((id) => new openbis.SamplePermId(id)), fo);

  const updates: openbis.SampleUpdate[] = [];
  for (const permId of permIds) {
    const sample = samples[permId];
    if (!sample || getSampleCategory(sample) !== componentCategory) {
      continue;
    }
    const isAttached = sample.getProperty("LOCATION") === instrumentPermId;
    let location: string | null | undefined;
    if (attach.includes(permId)) {
      location = isAttached ? undefined : instrumentPermId;
    } else if (isAttached) {
      location = null;
    }
    if (location !== undefined) {
      const update = new openbis.SampleUpdate();
      update.setSampleId(new openbis.SamplePermId(permId));
      update.setProperty("LOCATION", location);
      updates.push(update);
    }
  }
  if (updates.length > 0) {
    await api.updateSamples(updates);
  }
}

/**
 * Delete an object.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param sampleId - The ID of the object to delete.
 */
export async function deleteObject(
  api: openbis.OpenBISJavaScriptFacade,
  sampleId: openbis.SamplePermId,
  reason: string,
): Promise<void> {
  const sdo = new openbis.SampleDeletionOptions();
  sdo.setReason(reason);
  await api.deleteSamples([sampleId], sdo);
}
