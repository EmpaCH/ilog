import openbis from "@openbis/openbis.esm";
import { getIlogObjectTypes } from "../type/typeAPI";
import {
  ElnSettingsProperties,
  newTypeSettings,
  parseElnSettingsProperties,
  updateElnSettings,
} from "../eln/elnSettings";
// Lab 205 migration only (component locations): the next two imports
import { LOCATION_PROPERTY_CODE } from "../shared/types";
import {
  componentCategory,
  getSampleCategory,
  getTypeCategory,
  instrumentCategory,
} from "../shared/category";

// One-off maintenance actions for the admin, in Settings → Maintenance. Each has a check, which
// only reads and lists what would change, and an apply step, which changes exactly what the check
// listed.

// ---- Lab 205 migration only: component locations. Delete from here to the matching end marker,
// with the imports above, once the check finds nothing left to fix (see docs/lab205-migration.md).

// A permId as openBIS writes it, e.g. 20251028024642022-252
const permIdPattern = /^\d+-\d+$/;

/** A component whose LOCATION holds an instrument's code, and the instrument's permId to write instead. */
export interface ComponentLocationFix {
  componentPermId: string;
  componentCode: string;
  oldValue: string;
  instrumentPermId: string;
  instrumentCode: string;
}

/** A component whose LOCATION is not a permId, but that can't be fixed automatically. */
export interface UnresolvedComponentLocation {
  componentPermId: string;
  componentCode: string;
  value: string;
  reason: string;
}

export interface ComponentLocationPlan {
  fixes: ComponentLocationFix[];
  unresolved: UnresolvedComponentLocation[];
}

const spaceCode = (sample: openbis.Sample): string | undefined => {
  try {
    return sample.getSpace()?.getCode();
  } catch {
    // Space not fetched
    return undefined;
  }
};

/**
 * Find the components whose LOCATION holds an instrument's code instead of its permId, as older
 * iLog versions wrote it. Codes are only unique within a space, so when several instruments have
 * the code, the one in the component's space is used; if that doesn't decide it, the component is
 * listed as unresolved and left alone.
 * @param objects - The instruments and components, fetched with their type, properties and space.
 */
export function planComponentLocationFixes(objects: openbis.Sample[]): ComponentLocationPlan {
  const instruments = objects.filter((o) => getSampleCategory(o) === instrumentCategory);
  const components = objects.filter((o) => getSampleCategory(o) === componentCategory);
  const plan: ComponentLocationPlan = { fixes: [], unresolved: [] };

  for (const component of components) {
    const raw = component.getProperty(LOCATION_PROPERTY_CODE);
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value === "" || permIdPattern.test(value)) {
      continue;
    }
    const componentPermId = component.getPermId().getPermId();
    const componentCode = component.getCode();

    let matches = instruments.filter((i) => i.getCode() === value);
    if (matches.length > 1) {
      const sameSpace = matches.filter((i) => spaceCode(i) === spaceCode(component));
      if (sameSpace.length > 0) {
        matches = sameSpace;
      }
    }
    if (matches.length === 1) {
      plan.fixes.push({
        componentPermId,
        componentCode,
        oldValue: value,
        instrumentPermId: matches[0].getPermId().getPermId(),
        instrumentCode: matches[0].getCode(),
      });
    } else {
      plan.unresolved.push({
        componentPermId,
        componentCode,
        value,
        reason: matches.length === 0
          ? "No instrument has this code"
          : `${matches.length} instruments have this code`,
      });
    }
  }
  return plan;
}

/**
 * Check which components have an instrument's code in their LOCATION (see planComponentLocationFixes).
 * Only reads.
 * @param api - The OpenBIS JavaScript facade instance.
 */
export async function checkComponentLocations(
  api: openbis.OpenBISJavaScriptFacade,
): Promise<ComponentLocationPlan> {
  const typeCodes = (await getIlogObjectTypes(api))
    .filter((type) => [instrumentCategory, componentCategory].includes(getTypeCategory(type)))
    .map((type) => type.getCode());
  if (typeCodes.length === 0) {
    return { fixes: [], unresolved: [] };
  }

  const sc = new openbis.SampleSearchCriteria();
  sc.withOrOperator();
  for (const code of typeCodes) {
    sc.withType().withCode().thatEquals(code);
  }
  const fo = new openbis.SampleFetchOptions();
  fo.withType();
  fo.withProperties();
  fo.withSpace();
  const result = await api.searchSamples(sc, fo);
  return planComponentLocationFixes(result.getObjects());
}

/**
 * Write the instrument's permId into the LOCATION of the components listed by the check.
 * Unresolved components are not changed.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param fixes - The fixes returned by checkComponentLocations.
 */
export async function applyComponentLocationFixes(
  api: openbis.OpenBISJavaScriptFacade,
  fixes: ComponentLocationFix[],
): Promise<void> {
  if (fixes.length === 0) {
    return;
  }
  const updates = fixes.map((fix) => {
    const update = new openbis.SampleUpdate();
    update.setSampleId(new openbis.SamplePermId(fix.componentPermId));
    update.setProperty(LOCATION_PROPERTY_CODE, fix.instrumentPermId);
    return update;
  });
  await api.updateSamples(updates);
}

// ---- End of Lab 205 migration only: component locations

/**
 * Get the type codes that have no entry in the ELN settings, so they aren't shown in the ELN menus.
 * @param typeCodes - The codes of the types to check.
 * @param settings - The ELN settings.
 */
export function planElnRegistrations(typeCodes: string[], settings: ElnSettingsProperties): string[] {
  const registered = settings.sampleTypeDefinitionsExtension ?? {};
  return typeCodes.filter((code) => !registered[code]).sort((a, b) => a.localeCompare(b));
}

/**
 * Check which iLog types (instrument, component and logbook entry types) are not registered in the
 * ELN settings. Types set as Instrument or Component in Settings → Import Object Types, or created
 * by older iLog versions, may not be. Only reads.
 * @param api - The OpenBIS JavaScript facade instance.
 */
export async function checkElnRegistrations(api: openbis.OpenBISJavaScriptFacade): Promise<string[]> {
  const typeCodes = (await getIlogObjectTypes(api)).map((type) => type.getCode());
  const settings = await parseElnSettingsProperties(api);
  return planElnRegistrations(typeCodes, settings);
}

/**
 * Register types in the ELN settings with the default settings of new types, in one update.
 * The settings are read again right before writing; types that got an entry in the meantime keep it,
 * so the lab's own ELN configuration of a type is never overwritten.
 * @param api - The OpenBIS JavaScript facade instance.
 * @param typeCodes - The codes returned by checkElnRegistrations.
 */
export async function applyElnRegistrations(
  api: openbis.OpenBISJavaScriptFacade,
  typeCodes: string[],
): Promise<void> {
  const settings = await parseElnSettingsProperties(api);
  const missing = planElnRegistrations(typeCodes, settings);
  if (missing.length === 0) {
    return;
  }
  settings.sampleTypeDefinitionsExtension = {
    ...settings.sampleTypeDefinitionsExtension,
    ...Object.fromEntries(missing.map((code) => [code, { ...newTypeSettings }])),
  };
  await updateElnSettings(api, settings);
}
