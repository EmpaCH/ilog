import openbis from "@openbis/openbis.esm";
import { getAllObjectTypes } from "../type/typeAPI";
import {
  categoryMetadataKey,
  getTypeCategory,
  legacyCategoryMetadataKey,
  logbookEntryCategory,
} from "../shared/category";

// Lab 205 migration only (see docs/lab205-migration.md, check 2). The old iLog version recognised
// logbook entry types by the ILOG_LOGBOOK property; iLog now only goes by the type's category
// metadata. This finds the types with ILOG_LOGBOOK that lack the category and gives it to them.
// ILOG_LOGBOOK and the old logbook collection are only hardcoded here. Delete this file, its hooks
// (useLab205LogbookTypes.ts), its section (Lab205LogbookTypes.tsx, used in Maintenance.tsx) and its
// test (lab205LogbookTypes.test.ts) with the other Lab 205 leftovers.

const legacyLogbookProperty = "ILOG_LOGBOOK";
export const lab205LogbookCollection = "/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION";

export interface Lab205LogbookTypePlan {
  /** Types with ILOG_LOGBOOK that already are logbook entry types. */
  alreadyLogbook: string[];
  /** Types with ILOG_LOGBOOK and no category: the fix gives them the logbook entry category. */
  missing: string[];
  /** Types with ILOG_LOGBOOK and another category: not changed, to be decided by hand. */
  conflicting: { code: string; category: string }[];
  /** The objects of the old logbook collection, or null if the collection doesn't exist. */
  collection: {
    identifier: string;
    total: number;
    /** Objects not shown in the logbook, even after the fix, by type code. */
    notListed: { typeCode: string; count: number }[];
  } | null;
}

const hasLegacyLogbookProperty = (type: openbis.SampleType): boolean =>
  (type.getPropertyAssignments() ?? []).some(
    (assignment) => assignment.getPropertyType()?.getCode() === legacyLogbookProperty
  );

// The category as stored, to show for a type that has another one
const storedCategory = (type: openbis.SampleType): string => {
  const metadata = type.getMetaData() ?? {};
  if (metadata[categoryMetadataKey]) return metadata[categoryMetadataKey];
  if (metadata[legacyCategoryMetadataKey]) return `${legacyCategoryMetadataKey} = ${metadata[legacyCategoryMetadataKey]}`;
  return "";
};

/**
 * Sort the types with the ILOG_LOGBOOK property by what the fix would do with them, and count the
 * objects of the old logbook collection that the logbook won't show even after the fix.
 * @param types - All object types, fetched with their property assignments and property types.
 * @param collectionSamples - The objects of the old logbook collection, with their type, or null if
 *   the collection doesn't exist.
 */
export function planLab205LogbookTypes(
  types: openbis.SampleType[],
  collectionSamples: openbis.Sample[] | null,
): Lab205LogbookTypePlan {
  const plan: Lab205LogbookTypePlan = { alreadyLogbook: [], missing: [], conflicting: [], collection: null };
  for (const type of types.filter(hasLegacyLogbookProperty)) {
    const code = type.getCode();
    if (getTypeCategory(type) === logbookEntryCategory) {
      plan.alreadyLogbook.push(code);
    } else if (storedCategory(type) === "") {
      plan.missing.push(code);
    } else {
      plan.conflicting.push({ code, category: storedCategory(type) });
    }
  }
  const byCode = (a: string, b: string) => a.localeCompare(b);
  plan.alreadyLogbook.sort(byCode);
  plan.missing.sort(byCode);
  plan.conflicting.sort((a, b) => byCode(a.code, b.code));

  if (collectionSamples) {
    // Logbook entry types after the fix
    const logbookTypes = new Set([
      ...types.filter((type) => getTypeCategory(type) === logbookEntryCategory).map((type) => type.getCode()),
      ...plan.missing,
    ]);
    const counts = new Map<string, number>();
    for (const sample of collectionSamples) {
      const typeCode = sample.getType()?.getCode() ?? "?";
      if (!logbookTypes.has(typeCode)) {
        counts.set(typeCode, (counts.get(typeCode) ?? 0) + 1);
      }
    }
    plan.collection = {
      identifier: lab205LogbookCollection,
      total: collectionSamples.length,
      notListed: [...counts.entries()]
        .map(([typeCode, count]) => ({ typeCode, count }))
        .sort((a, b) => byCode(a.typeCode, b.typeCode)),
    };
  }
  return plan;
}

/**
 * Check the types with the ILOG_LOGBOOK property and the old logbook collection. Only reads.
 * @param api - The OpenBIS JavaScript facade instance.
 */
export async function checkLab205LogbookTypes(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<Lab205LogbookTypePlan> {
  const types = await getAllObjectTypes(api);
  const fo = new openbis.ExperimentFetchOptions();
  fo.withSamples().withType();
  const experiments = await api.getExperiments([new openbis.ExperimentIdentifier(lab205LogbookCollection)], fo);
  const collection = Object.values(experiments ?? {})[0];
  return planLab205LogbookTypes(types, collection ? collection.getSamples() ?? [] : null);
}

/**
 * Give the types the check listed as missing the logbook entry category, keeping their other metadata.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param typeCodes - The missing types returned by the check.
 */
export async function applyLab205LogbookTypes(
  api: openbis.OpenBISJavaScriptFacade,
  typeCodes: string[],
): Promise<void> {
  if (typeCodes.length === 0) {
    return;
  }
  const updates = typeCodes.map((code) => {
    const update = new openbis.SampleTypeUpdate();
    update.setTypeId(new openbis.EntityTypePermId(code, openbis.EntityKind.SAMPLE));
    update.getMetaData().put(categoryMetadataKey, logbookEntryCategory);
    return update;
  });
  await api.updateSampleTypes(updates);
}
