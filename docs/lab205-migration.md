# Migrating Lab 205 to the instance-agnostic iLog

Lab 205 is the only lab running the old iLog version, which only worked with Lab 205's fixed setup in openBIS. This document describes how Lab 205 moves to the version from the `refactor/instance-agnostic` branch, what the new version still keeps for Lab 205's old data, and how that is removed afterwards. What the branch changes in general is described in [instance-agnostic.md](instance-agnostic.md).

Lab 205's data stays where it is: nothing is moved or deleted. The existing Instrument, Component and Logbook entry types are recognised automatically through their old `collectionType` key, as long as they have it (see the checks below). The migration is mainly about telling iLog where things are, and fixing a few old values with the buttons in Settings → Maintenance.

## 1. What the new version does with Lab 205's old setup

| Old setup | What the new version does | Removed when |
|---|---|---|
| Fixed space and collections: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`, `COMPONENT_COLLECTION`, `LOGBOOK_COLLECTION` | Nothing is fixed any more. Each type gets a **default collection** (set by the admin, see [Right after deployment](#right-after-deployment-an-admin-in-ilog)); users can pick another one. Existing entries in `LOGBOOK_COLLECTION` stay there and are listed because of their type. | Nothing to remove. |
| Type category in the metadata `collectionType = INSTRUMENT_COLLECTION` etc. | Still read. Replaced by `category = …` when the type is saved in the Types page or set as Instrument or Component in Settings. | When every Lab 205 type has `category` ([section 4](#4-removing-the-lab-205-leftovers)). |
| Logbook entry types recognised by the `ILOG_LOGBOOK` property | **Not used any more.** Logbook entry types are recognised only by their metadata (`category`, or `collectionType` until that fallback is removed). There is deliberately no fallback to `ILOG_LOGBOOK`, so that iLog doesn't depend on anything specific to Lab 205: a type without the metadata has to get it before the switch, with Settings → Maintenance → Logbook entry types (Lab 205) (check 2 below). | The button, once it lists no type without a category. |
| The `ILOG` and `ILOG_LOGBOOK` properties assigned to the types | Still assigned, and hidden in forms and in the object history by `legacyIlogPropertyCodes` (see [section 4](#4-removing-the-lab-205-leftovers)). | After they are unassigned in openBIS. |
| The `ILOG_BASE_TYPES` vocabulary and the metadata `baseType = ILOG` on types | No longer created. `baseType = ILOG` points to a type that doesn't exist; such a type counts as having no ancestor and works normally (see [step 3](#right-after-deployment-an-admin-in-ilog) below). | Can be cleaned up in openBIS ([section 4](#4-removing-the-lab-205-leftovers)). |
| Logbook entry type icon at the start of the description (e.g. `🔥 Bakeout`) | Still read. Moves to the `icon` metadata when the type is saved in the Types page. | When every logbook entry type has been saved once. |
| Components whose `LOCATION` holds the instrument's **code** (e.g. `INSTRUMENT12`) instead of its permId (e.g. `20251028024642022-252`), written by older versions | The component's page still shows the instrument (looked up by code in `SpecificPropertyEditor`). The instrument's page may not list these components (only the first one is added back), the Location column of the object list shows the code, and they aren't recognised as attached when detaching, when blocking them from a second instrument, or when blocking their deletion. Saving the instrument again doesn't fix them. **Settings → Maintenance → Component locations** rewrites them to permIds. | When that check finds nothing left to fix. |
| Images in the `IMAGES` dataset type | Still shown, next to the new `ELN_PREVIEW` dataset type. | When no object relies on `IMAGES` any more. |
| `ROOM` hardcoded as the only location type | Location types are chosen in Settings → Import Object Types. | Nothing to remove; `ROOM` has to be marked as Location once. |
| New types got the type whose code equals the category (`INSTRUMENT`, `COMPONENT`) as ancestor | Rule removed. Settings → Default Ancestors chooses it explicitly. | Nothing to remove. |
| Types set as Instrument or Component in Settings weren't registered in the ELN menus | Settings → Maintenance → Types in the ELN registers all iLog types that lack an ELN entry. | Nothing to remove. |

## 2. Decisions

- **No `ILOG_LOGBOOK` fallback.** Recognising logbook entry types by the `ILOG_LOGBOOK` property would have saved check 2 below, but it would keep Lab 205's old marker in the code for good. iLog has to stay instance-agnostic, so the data is fixed instead, with a Maintenance button. `ILOG_LOGBOOK` is hardcoded only in that button's code ([`lab205LogbookTypes.ts`](../src/apis/maintenance/lab205LogbookTypes.ts)), so that deleting the button leaves nothing behind.
- **Old `LOCATION` codes are fixed in the data, not worked around in the code.** Instead of teaching attach, detach, the component picker and the delete check to accept codes, an admin rewrites the values once with Settings → Maintenance → Component locations. Only the read-only lookup on the component's page stays until then.
- **ELN registration of imported types is an admin action.** Settings → Maintenance → Types in the ELN registers the iLog types that lack an ELN entry. Setting a type as Instrument or Component doesn't register it automatically, and removing a type from iLog doesn't unregister it (see [Open items](#5-open-items)).

## 3. Migration steps

### Before the switch

1. **Note the current numbers** in the old iLog version (or in openBIS):
   - logbook entries in `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`;
   - instruments and components in their collections.
2. **Check the logbook entry types.** The old version recognised logbook entry types by the `ILOG_LOGBOOK` property; the new version only by the type metadata. Every type with the `ILOG_LOGBOOK` property must have the metadata `category = LOGBOOK_ENTRY` (or `collectionType = LOGBOOK_COLLECTION`). A type without it is not a logbook entry type for the new version, and its entries disappear from the logbook (nothing is deleted: adding the metadata later brings them back). Also check that `LOGBOOK_COLLECTION` only holds objects of such types.

   **Settings → Maintenance → Logbook entry types (Lab 205)** does both checks. Before the switch, the old version is still on ilog.empa.ch, so use the new version on ilog-dev (deployed with the **deploy_dev** button, see step 5): log in there as an admin, choosing **Lab 205** in the instance dropdown. Press **Check logbook entry types**. It only reads, and lists:
   - how many types have `ILOG_LOGBOOK`, and how many of them already are logbook entry types;
   - the types with `ILOG_LOGBOOK` and no category;
   - the types with `ILOG_LOGBOOK` and another category. These are never changed: decide about them by hand;
   - the objects in `LOGBOOK_COLLECTION` whose type is not a logbook entry type, per type. The new version doesn't show these in the logbook.

   Press **Set N type(s) as logbook entry types** to add `category = LOGBOOK_ENTRY` to the types with no category. This keeps their other metadata, and the old version, which goes by `ILOG_LOGBOOK`, isn't affected, so it is safe before the switch. Do it on Dev 205 first. The same can also be done by hand in the openBIS admin UI (Types → Object Types), and the button still works after the switch.
3. **Check that the `LOCATION` property type has the data type Object** and accepts objects of any type (see [What an openBIS instance needs](user-guide.md#what-an-openbis-instance-needs)). Components whose `LOCATION` holds an instrument's code are fixed after deployment (see below).
4. **Check that the `ELN_PREVIEW` dataset type exists** (openBIS admin UI → Types → Dataset Types). Otherwise image uploads fail.
5. **Rehearse on Dev 205.** If Dev 205 works again by then, rehearsing there is the only chance to test Component locations against openBIS before Lab 205 (see [Verification](#6-verification-of-code-changes)). In the merge request pipeline, the manual **deploy_dev** button deploys this branch to ilog-dev. Run all the steps below against the Dev 205 instance first, including the Maintenance fixes. Dev 205's data may not have all the cases of Lab 205's, so the read-only checks on Lab 205 still matter.
6. **Agree on a switch date** and **tell the users** (see [For the users](#for-the-users)). All users switch at once: once the new version is deployed, the old one is gone.
7. **Rollback limitation:** as soon as an admin saves a type in the Types page or sets a type as Instrument or Component in Settings, the type's old `collectionType` key is replaced by `category`, and the old iLog version no longer recognises that type as an instrument or component. If a rollback might be needed, do the read-only checks below first and only then edit types or press a Maintenance fix button.

### The switch

- **Deploy:** merge `refactor/instance-agnostic` into `master`. The `master` pipeline runs the tests, builds the image and pins it in `deploy/overlays/prod/kustomization.yaml`; ArgoCD then deploys it to ilog.empa.ch.
- **Rollback:** pin the previous image digest again in `deploy/overlays/prod/kustomization.yaml` (note it before merging), or revert the merge on `master`. See the rollback limitation above.

### Right after deployment (an admin, in iLog)

1. **Read-only checks first:**
   - **Compare the numbers** of logbook entries, instruments and components with the ones you noted.
   - **Settings → Import Object Types:** check that the instrument and component types show the right category in "Imported as", and that no error about the `LOCATION` property type is shown. The warning about a missing `LOCATION` is expected to list the instrument types created by the old version (they are fixed in step 2). A **component** type in that list is unexpected: the old version gave component types `LOCATION`, so check why it's missing before going on.
   - **Settings → Maintenance:** press **Check logbook entry types**, **Check component locations** and **Check types in the ELN**. They only read. Note what they list.
2. **Settings** (Import Object Types, Default Ancestors, then Maintenance):
   - Mark `ROOM` (and any other place types) as **Location**. Before, `ROOM` was hardcoded. Without this step, the location picker is empty. This writes the list of Location types into the metadata of Lab 205's existing `LOCATION` property type; the property and its values on existing components are not changed.
   - Instrument types now also have `LOCATION`. Instrument types created by the old version don't have it, unless someone added it. The warning in Settings → Import Object Types lists the instrument and component types without it, and a type disappears from the list once it has `LOCATION`. To add it, remove each listed type in Settings → Import Object Types and set it again as Instrument or Component (this only changes the type's metadata, not its objects; a default ancestor has to be chosen again), or add the `LOCATION` property to the type in the Types page. Check first that the lab doesn't already record instrument locations in another property, to avoid a duplicate.
   - **Settings → Default Ancestors:** if Lab 205 has `INSTRUMENT` and `COMPONENT` base types, choose them as the default ancestors of Instrument and Component. Before, the type creator picked a type whose code equals the category automatically; without this step, new types start without an ancestor.
   - **Settings → Maintenance → Component locations:** this button has only been tested with a fake openBIS (see [Verification](#6-verification-of-code-changes)), so compare a few of the listed components with openBIS first. Then press **Fix** to write the instrument's permId into the listed components. Components it can't resolve (no instrument with that code, or several in other spaces) are only listed: fix them by hand, in iLog by removing the component from the instrument, saving, adding it again and saving, or by setting the permId in openBIS.
   - **Settings → Maintenance → Types in the ELN:** after the check, press **Register** to add the listed iLog types to the ELN menus. Saving a type in the Types page (step 3) also registers it, so this mainly matters for types you don't save there. Existing ELN entries are not changed.
3. **Types:** for each type, set the **default collection**:
   - instrument types: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`;
   - component types: `/LAB205_EQUIPMENT/ILOG/COMPONENT_COLLECTION`;
   - logbook entry types: `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`.

   Otherwise users have to pick the collection each time they create an object or entry. Saving a type here also switches it to the new `category` key (see the rollback limitation above), registers it in the ELN menus, fixes its property order (so Name is shown first), and makes its properties visible in openBIS edit views. For logbook entry types with an icon at the start of their description, it also moves the icon to the `icon` metadata. The legacy `ILOG` / `ILOG_LOGBOOK` properties are shown in the type editor; leave them assigned for now (see [section 4](#4-removing-the-lab-205-leftovers)).

   Types created by the old version may have the metadata `baseType = ILOG`, a parent type that doesn't exist. They work normally, but the type editor doesn't lock their base properties (Name, Description, Location), so take care not to remove them. Such a type can be given a real ancestor (e.g. `INSTRUMENT`) in its edit page; this locks the ancestor's properties from then on. Choose carefully: the ancestor can't be changed afterwards.

The existing entries in `LOGBOOK_COLLECTION` show up in the logbook without any setting, because they are of logbook entry types. Access stays as it is: users keep their openBIS roles on `/LAB205_EQUIPMENT`.

### Check

1. **As an admin:**
   - create a test instrument with an image, a component, and a logbook entry; attach the component to the instrument and detach it again; then delete them;
   - open an instrument whose components were fixed by Maintenance: its page lists them;
   - check that the types registered by Maintenance appear in the ELN menus;
   - Settings → Import Object Types shows no warning about a missing `LOCATION`;
   - press the Maintenance checks again: Logbook entry types lists no type without a category, Component locations lists only what has to be fixed by hand, and Types in the ELN lists nothing.
2. **As a normal user:**
   - Types, Settings and Trashcan are not in the menu;
   - the logbook list shows the entries;
   - creating an entry works.

### For the users

What to tell Lab 205's users before the switch:

- Objects and logbook entries are stored in a collection they can choose; the type's default collection is filled in.
- Bookmarks of object pages with `objectcode=` in the address no longer open the object; the pages now use `permid=`.
- After saving, iLog goes back to the view page (or to the list after creating), instead of staying in edit mode.
- Types, Settings and Trashcan are only shown to openBIS admins.

### Afterwards

The legacy `ILOG` / `ILOG_LOGBOOK` properties, the `collectionType` fallback and the other Lab 205 leftovers stay for now. They can be removed once Lab 205 runs stably on the new version (see the next section).

## 4. Removing the Lab 205 leftovers

Only after the migration, once Lab 205 runs stably on the new version. Each item is its own small commit or branch.

All code that exists only for the migration is marked with the comment `Lab 205 migration only`. Code spanning several lines inside a file that otherwise stays is enclosed between `---- Lab 205 migration only: …` and `---- End of Lab 205 migration only: …` markers. Delete everything from the start marker to the end marker, including both markers. When everything below is removed, `grep -rn "Lab 205 migration only" src` should find nothing. After each removal, run `npx vitest run` and `npm run build`. The build also reports imports that are no longer used.

- **The `ILOG` / `ILOG_LOGBOOK` properties.** iLog doesn't use them any more. Apart from the Maintenance button for check 2 (see below), the only code left is `legacyIlogPropertyCodes = ["ILOG", "ILOG_LOGBOOK"]` in [`environment.ts`](../src/apis/shared/environment.ts). It decides nothing: because the properties are still assigned to Lab 205's types, openBIS returns them with every object, and the list only hides them, so they don't show up as fields or as changes. Its uses:
  - the object form: `hiddenPropertyCodes` in [`ObjectCreator.tsx`](../src/components/object/ObjectCreator.tsx);
  - the logbook entry form: the properties not shown in [`LogbookEntryCreator.tsx`](../src/components/logbook/LogbookEntryCreator.tsx);
  - the object history: changes not listed in [`ObjectHistory.tsx`](../src/components/object/ObjectHistory.tsx).

  To remove them, in this order:
  1. agree with the lab, then unassign `ILOG` and `ILOG_LOGBOOK` from Lab 205's types in the openBIS admin UI. This deletes their values on existing objects; they are only flags;
  2. remove `legacyIlogPropertyCodes` and its uses. Removing them first would show the two properties as fields while they are still assigned;
  3. in this document, drop the advice to leave them assigned.

  Afterwards, the `ILOG` and `ILOG_LOGBOOK` property types and the `ILOG_BASE_TYPES` vocabulary can be deleted in openBIS if nothing else uses them, and the metadata `baseType = ILOG` removed from the types that have it.
- **Settings → Maintenance → Logbook entry types (Lab 205)**, once its check lists no type without a category. It is the only code where `ILOG_LOGBOOK` and `LOGBOOK_COLLECTION` are hardcoded for the check. Remove it before the `collectionType` fallback (below), since it uses `legacyCategoryMetadataKey`. Checklist:
  - delete the files [`lab205LogbookTypes.ts`](../src/apis/maintenance/lab205LogbookTypes.ts), [`useLab205LogbookTypes.ts`](../src/apis/maintenance/useLab205LogbookTypes.ts), [`Lab205LogbookTypes.tsx`](../src/components/auth/Lab205LogbookTypes.tsx) and [`lab205LogbookTypes.test.ts`](../src/tests/lab205LogbookTypes.test.ts);
  - in [`Maintenance.tsx`](../src/components/auth/Maintenance.tsx):
    - the `import { Lab205LogbookTypes } …` line;
    - `<Lab205LogbookTypes />` and the `Lab 205 migration only` comment above it;
    - its mention in the comment above the imports;
  - docs:
    - in [instance-agnostic.md](instance-agnostic.md), the "Logbook entry types (Lab 205)" bullet under Admin features → Maintenance;
    - in instance-agnostic.md, the number of unit tests under Build, CI and tests (6 fewer);
    - in this document, note in check 2 and in sections 1 and 2 that the button was removed.
- **The `collectionType` fallback** (`legacyCategoryMetadataKey` and `legacyCategories` in [`category.ts`](../src/apis/shared/category.ts)). First save each Lab 205 type once in the new version, or set it again in Settings, so they all have `category`.
- **Reading the logbook type icon from the start of the description**, once every logbook entry type has been saved, so the icon is only in the metadata.
- **The `IMAGES` dataset type handling** in image display ([`ImageDatasetEditor.tsx`](../src/components/widgets/ImageDatasetEditor.tsx)), once no object relies on it.
- **Settings → Maintenance → Component locations, and looking up a component's instrument by code**, once its check lists nothing, neither to fix nor to fix by hand. Its code shares files with **Types in the ELN**, which is not Lab 205-specific and stays, so it is removed between markers instead of by deleting files. Checklist:
  - [`maintenanceAPI.ts`](../src/apis/maintenance/maintenanceAPI.ts):
    - the block between the component locations markers (`permIdPattern`, `ComponentLocationFix`, `UnresolvedComponentLocation`, `ComponentLocationPlan`, `spaceCode`, `planComponentLocationFixes`, `checkComponentLocations`, `applyComponentLocationFixes`);
    - the two imports marked above it: `LOCATION_PROPERTY_CODE`, and `componentCategory`, `getSampleCategory`, `getTypeCategory`, `instrumentCategory`;
  - [`useMaintenance.ts`](../src/apis/maintenance/useMaintenance.ts):
    - the block between the markers (`useCheckComponentLocations`, `useApplyComponentLocationFixes`);
    - from the imports: `ComponentLocationFix`, `applyComponentLocationFixes`, `checkComponentLocations` and `useQueryClient`;
  - [`Maintenance.tsx`](../src/components/auth/Maintenance.tsx):
    - the block between the markers (the `ComponentLocations` component);
    - `<ComponentLocations />` and the comment above it;
    - `useApplyComponentLocationFixes` and `useCheckComponentLocations` from the imports, and their mention in the comment above them;
  - [`maintenance.test.ts`](../src/tests/maintenance.test.ts):
    - the block between the markers (the `sample` helper and the `planComponentLocationFixes` and `applyComponentLocationFixes` tests);
    - those two names from the imports;
  - the read-only lookup by code:
    - in [`SpecificPropertyEditor.tsx`](../src/components/object/SpecificPropertyEditor.tsx), the marked fallback: `permIdPattern`, `looksLikePermId`, `linkedByCodeQuery` and the `useGetObjectsByCode` import. `linkedData` and `linkedIsLoading` then come from `linkedByPermIdQuery` only;
    - `useGetObjectsByCode` and `GET_OBJECTS_BY_CODE_QUERY_PREFIX` in [`useGetObject.ts`](../src/apis/object/useGetObject.ts), and `getObjectsByCode` from its import;
    - `getObjectsByCode` in [`objectAPI.ts`](../src/apis/object/objectAPI.ts);
  - not part of this: the `permIdPattern` checks in `useUpdateObjectWithComponentLocations.ts`. They tell object-property values apart and stay;
  - docs:
    - in [instance-agnostic.md](instance-agnostic.md), the "Component locations" bullet under Admin features → Maintenance;
    - in instance-agnostic.md, the sentence about old codes in the Locations row of "Where things are stored";
    - in instance-agnostic.md, the number of unit tests (7 fewer);
    - in this document, note in sections 1 and 3 that the button was removed.

## 5. Open items

- **Automatic ELN registration of imported types (optional).** If types set as Instrument or Component in Settings should be registered without pressing the Maintenance button, the design is decided:
  - in [`typeAPI.ts`](../src/apis/type/typeAPI.ts) `setObjectTypeCategory`: after writing the category (and `ensureLocationAssigned`), call `enableObjectTypeInEln(api, permId)`. An existing ELN entry is kept and not overwritten. If the ELN settings can't be updated, the category stays set and the existing error explains that the type couldn't be enabled in the ELN;
  - `registerObjectTypeInElnSettings` returns whether it added an entry; if it did, `setObjectTypeCategory` writes the type metadata `elnRegisteredByIlog = true`;
  - `removeObjectTypeFromIlog` calls `unregisterObjectTypeInElnSettings` only when that marker is set, catching errors with a warning like `deleteObjectType` does, and removes the marker. An entry the lab configured before the import is never removed. `deleteObjectType` keeps removing the entry as before;
  - tests: extend a fake-openBIS test (as in `src/tests/locationTypes.test.ts`) to check that setting a category registers the type, that an existing entry is kept, and that removing the type unregisters it only when iLog added it.
- **Rollback after the Maintenance fixes.** It isn't verified whether the old iLog version shows components whose `LOCATION` was rewritten from a code to a permId. If a rollback must stay possible for a while, check this on Dev 205 with the old image before pressing **Fix** on Lab 205.

## 6. Verification of code changes

For every code change above: `npx vitest run`, `npm run build`, then a manual check on ilog-dev against Dev 205.

**Component locations has not been tested against openBIS.** In December 2026, Dev 205 was out of order, so the Maintenance buttons were tested on an almost empty test instance, with Lab 205's setup created there by hand. Types in the ELN and Logbook entry types were tested that way and worked as expected. Component locations could not be tested: the test instance's `LOCATION` is an Object property, and an instrument code entered there could not be stored as text, so no component with an old code value could be created. On the test instance, the check only showed that there is nothing to fix. Finding and rewriting code values is covered only by the unit tests in [`maintenance.test.ts`](../src/tests/maintenance.test.ts), which use a fake openBIS. So, on Lab 205 (or on Dev 205, if it works again before the switch):
- before pressing **Fix**, compare a few of the listed components with openBIS: their `LOCATION` should hold the instrument's code, and the permId shown should be that instrument's;
- after the fix, open a few of the fixed instruments in iLog and check that they list their components again.

How Lab 205's components could keep a code in an Object property is not known: older openBIS versions may have stored the value as given, or `LOCATION` may have had another data type at the time. The data type is checked in [Before the switch](#before-the-switch), step 3.
