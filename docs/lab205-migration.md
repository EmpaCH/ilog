# Migrating Lab 205 to the instance-agnostic iLog

Lab 205 was the only lab running the old iLog version, which only worked with Lab 205's fixed setup in openBIS. In December 2026 it moved to the version from the `refactor/instance-agnostic` branch (see [Status](#status-december-2026)). This document describes how it moved, what the new version still keeps for Lab 205's old data, and how that is removed afterwards. What the branch changes in general is described in [instance-agnostic.md](instance-agnostic.md).

Lab 205's data stays where it is: nothing is moved or deleted. The existing Instrument, Component and Logbook entry types were recognised through their old `collectionType` key during the migration, until each type got the new `category` key and that fallback was removed (see section 4). The migration is mainly about telling iLog where things are, and fixing a few old values with the buttons in Settings → Maintenance.

## Status (December 2026)

**The switch is done.** `refactor/instance-agnostic` was merged into `master` on 21 December 2026, and ilog.empa.ch runs the new version.

Dev 205 was very slow, so there was no rehearsal on it: the migration steps were done directly on Lab 205's data, with the branch on ilog-dev (deployed with **deploy_dev**, Lab 205 chosen in the instance dropdown), before the merge.

**Done on Lab 205:**
- [Before the switch](#before-the-switch), steps 1 to 4: numbers noted, logbook entry types checked and fixed, `LOCATION` and `ELN_PREVIEW` checked. Step 5 (rehearsal on Dev 205) was skipped.
- [Right after deployment](#right-after-deployment-an-admin-in-ilog), steps 1 to 3, from ilog-dev. Component locations found nothing to fix ([section 5](#5-verification-of-code-changes)); Types in the ELN was registered.
- Section 4, [Before removing anything](#before-removing-anything): all five checks. `ILOG` and `ILOG_LOGBOOK` were unassigned from Lab 205's types.
- Removed before the merge (see [What to remove](#what-to-remove)): the hiding of `ILOG` / `ILOG_LOGBOOK`, the `collectionType` fallback, and reading the icon from the start of the description. Checked on ilog-dev against Lab 205 before the merge: no form or object history shows `ILOG` / `ILOG_LOGBOOK`, logbook entry types show their icons, and all types and their objects are listed.
- The Settings → Maintenance section is no longer shown.
- After the merge, ilog.empa.ch looked good in a first check.
- openBIS cleanup: the `ILOG`, `ILOG_LOGBOOK` and `ILOG_BASE_TYPES` property types, the `ILOG_BASE_TYPES` vocabulary and the metadata `baseType = ILOG` and `ilog = true` were removed in the openBIS admin UI. A search of Lab 205 afterwards found no property type or vocabulary with ILOG in its code, no such property assigned, and no `baseType = ILOG`, `collectionType` or ilog metadata key on object, collection or dataset types.
- Check 4: Lab 205 has no dataset of type `IMAGES` (all datasets were counted by type, and the counts added up), so iLog no longer shows `IMAGES` datasets as images.

A rollback to the old version is no longer useful: Lab 205's data has been changed for the new version (see [Rollback limitation](#before-the-switch), step 7, and the unassigned `ILOG_LOGBOOK`). Problems are fixed forward on `master`.

**Still to do:**
1. Go through [Check](#check) on ilog.empa.ch, as an admin and as a normal user, if not done fully yet.
2. Remove the Settings → Maintenance code ([What to remove](#what-to-remove)). `<Maintenance />` and its import are commented out in `settings.tsx`.

## 1. What the new version does with Lab 205's old setup

| Old setup | What the new version does | Removed when |
|---|---|---|
| Fixed space and collections: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`, `COMPONENT_COLLECTION`, `LOGBOOK_COLLECTION` | Nothing is fixed any more. Each type gets a **default collection** (set by the admin, see [Right after deployment](#right-after-deployment-an-admin-in-ilog)); users can pick another one. Existing entries in `LOGBOOK_COLLECTION` stay there and are listed because of their type. | Nothing to remove. |
| Type category in the metadata `collectionType = INSTRUMENT_COLLECTION` etc. | No longer read: only `category = …` counts. Saving a type in the Types page or setting it in Settings writes `category`; an old `collectionType` key left on a type is ignored. | Removed from the code. |
| Logbook entry types recognised by the `ILOG_LOGBOOK` property | **Not used any more.** Logbook entry types are recognised only by their metadata (`category`). There is deliberately no fallback to `ILOG_LOGBOOK`, so that iLog doesn't depend on anything specific to Lab 205: a type without the metadata has to get it before the switch, with Settings → Maintenance → Logbook entry types (Lab 205) (check 2 below). | The button, once it lists no type without a category. |
| The `ILOG` and `ILOG_LOGBOOK` properties assigned to the types | Not used. They are to be unassigned in openBIS; until then, the forms and the object history show them like any other property (see [section 4](#4-removing-the-lab-205-leftovers)). | Removed from the code, and from Lab 205 in openBIS. |
| The `ILOG_BASE_TYPES` vocabulary and the metadata `baseType = ILOG` on types | No longer created. `baseType = ILOG` points to a type that doesn't exist; such a type counts as having no ancestor and works normally (see [step 3](#right-after-deployment-an-admin-in-ilog) below). | Removed from Lab 205 in openBIS ([section 4](#4-removing-the-lab-205-leftovers)). |
| The metadata `ilog = true` on types, the marker of iLog types in versions before the September 2026 pilot | Not read: those versions replaced it with `collectionType`, which is now replaced by `category`. Types that still have it are not affected. | Removed from Lab 205 in openBIS ([section 4](#4-removing-the-lab-205-leftovers)). |
| Logbook entry type icon at the start of the description (e.g. `🔥 Bakeout`) | No longer read: the icon comes only from the `icon` metadata, and an emoji at the start of the description stays part of it. A type saved once in the Types page before this was removed has its icon in the metadata already. | Removed from the code. |
| Components whose `LOCATION` holds the instrument's **code** (e.g. `INSTRUMENT12`) instead of its permId (e.g. `20251028024642022-252`), written by older versions | The component's page still shows the instrument (looked up by code in `SpecificPropertyEditor`). The instrument's page may not list these components (only the first one is added back), the Location column of the object list shows the code, and they aren't recognised as attached when detaching, when blocking them from a second instrument, or when blocking their deletion. Saving the instrument again doesn't fix them. **Settings → Maintenance → Component locations** rewrites them to permIds. | The check found nothing on Lab 205: the button can be removed. |
| Images in the `IMAGES` dataset type | No longer shown: iLog only shows `ELN_PREVIEW` datasets as images. Lab 205 has no `IMAGES` datasets. | Removed from the code. |
| `ROOM` hardcoded as the only location type | Location types are chosen in Settings → Import Object Types. They are stored in the `object_subtypes` metadata of the `LOCATION` property type, which on Lab 205 already listed places and instrument types; iLog never offers instruments as locations, whatever the list says. | Nothing to remove; `ROOM` has to be marked as Location once. |
| New types got the type whose code equals the category (`INSTRUMENT`, `COMPONENT`) as ancestor | Rule removed. Settings → Default Ancestors chooses it explicitly. | Nothing to remove. |
| Types created by the old version may not be registered in the ELN menus | Settings → Maintenance → Types in the ELN registers, once, all iLog types that lack an ELN entry. | The button, with the rest of Settings → Maintenance, once its check lists nothing. |

## 2. Decisions

- **No `ILOG_LOGBOOK` fallback.** Recognising logbook entry types by the `ILOG_LOGBOOK` property would have saved check 2 below, but it would keep Lab 205's old marker in the code for good. iLog has to stay instance-agnostic, so the data is fixed instead, with a Maintenance button. `ILOG_LOGBOOK` is hardcoded only in that button's code ([`lab205LogbookTypes.ts`](../src/apis/maintenance/lab205LogbookTypes.ts)), so that deleting the button leaves nothing behind.
- **Old `LOCATION` codes are fixed in the data, not worked around in the code.** Instead of teaching attach, detach, the component picker and the delete check to accept codes, an admin rewrites the values once with Settings → Maintenance → Component locations. Only the read-only lookup on the component's page stays until then.
- **iLog registers in the ELN only the types it creates or saves.** A type created or saved in iLog's Types page is registered in the ELN settings by iLog. A type created in the openBIS UI and only set as Instrument or Component in Settings → Import Object Types is not: whether the ELN shows it is decided in openBIS, where the type was made. Removing a type from iLog doesn't unregister it either. Lab 205's types were created by the old iLog, so they are registered once with Settings → Maintenance → Types in the ELN, which is removed afterwards. Registering imported types automatically was considered and rejected.
- **Settings → Maintenance exists only for the migration.** All three buttons are removed after it, including Types in the ELN, which isn't specific to Lab 205's data but is only needed once (see [section 4](#4-removing-the-lab-205-leftovers)).

## 3. Migration steps

### Before the switch

1. **Note the current numbers** in the old iLog version (or in openBIS):
   - logbook entries in `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`;
   - instruments and components in their collections.
2. **Check the logbook entry types.** The old version recognised logbook entry types by the `ILOG_LOGBOOK` property; the new version only by the type metadata. Every type with the `ILOG_LOGBOOK` property must have the metadata `category = LOGBOOK_ENTRY`. A type without it is not a logbook entry type for the new version, and its entries disappear from the logbook (nothing is deleted: adding the metadata later brings them back). Also check that `LOGBOOK_COLLECTION` only holds objects of such types.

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
   - **Settings → Maintenance → Component locations:** on Lab 205, the check found nothing to fix (see [Verification](#6-verification-of-code-changes)). If it lists components, compare a few of them with openBIS first, then press **Fix** to write the instrument's permId into the listed components. Components it can't resolve (no instrument with that code, or several in other spaces) are only listed: fix them by hand, in iLog by removing the component from the instrument, saving, adding it again and saving, or by setting the permId in openBIS.
   - **Settings → Maintenance → Types in the ELN:** after the check, press **Register** to add the listed iLog types to the ELN menus. Saving a type in the Types page (step 3) also registers it, so this mainly matters for types you don't save there. Existing ELN entries are not changed. Do this before the Maintenance section is removed: afterwards, a type that isn't registered has to be added in the ELN settings by hand.
3. **Types:** for each type, set the **default collection**:
   - instrument types: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`;
   - component types: `/LAB205_EQUIPMENT/ILOG/COMPONENT_COLLECTION`;
   - logbook entry types: `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`.

   Otherwise users have to pick the collection each time they create an object or entry. Saving a type here also switches it to the new `category` key (see the rollback limitation above), registers it in the ELN menus, fixes its property order (so Name is shown first), and makes its properties visible in openBIS edit views. For logbook entry types, set the icon in the type's icon field; an emoji at the start of the description is not read as the icon. The legacy `ILOG` / `ILOG_LOGBOOK` properties are shown in the type editor; they are unassigned in openBIS (see [section 4](#4-removing-the-lab-205-leftovers)), not here.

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

The Lab 205 leftovers are removed as described in the next section. Some of them were already removed in this branch, before the switch (see [Status](#status-december-2026)).

## 4. Removing the Lab 205 leftovers

Each item is its own small commit. The first ones were done in `refactor/instance-agnostic`, after the checks below were done on Lab 205 and before the switch (see [Status](#status-december-2026)); the rest follow on branches from `master`.

All code that exists only for the migration is marked with the comment `Lab 205 migration only`. Code spanning several lines inside a file that otherwise stays is enclosed between `---- Lab 205 migration only: …` and `---- End of Lab 205 migration only: …` markers. Delete everything from the start marker to the end marker, including both markers. When everything below is removed, `grep -rn "Lab 205 migration only" src` should find nothing. After each removal, run `npx vitest run` and `npm run build`. The build also reports imports that are no longer used.

### Before removing anything

Each removal takes away something Lab 205's data may still rely on. Check on Lab 205, as an admin:

1. **Settings → Maintenance, all three checks**, pressed once more:
   - **Logbook entry types (Lab 205)** lists no type without a category. Types listed with another category have been decided by hand;
   - **Component locations** lists nothing, neither to fix nor to fix by hand;
   - **Types in the ELN** lists nothing, or the types it lists are deliberately left out of the ELN menus.

   After the Maintenance section is removed, none of this can be checked in iLog any more.

   **Done on Lab 205:** in December 2026, the checks were pressed again; Types in the ELN was registered.
2. **Every Lab 205 type has `category`**, for the `collectionType` fallback. In the openBIS admin UI (Types → Object Types), open each instrument, component and logbook entry type and look at its metadata: it must have `category`, not only `collectionType`. iLog can't show this: "Imported as" in Settings → Import Object Types looks the same for both. Save a type that only has `collectionType` once in iLog's Types page, or set it again in Settings → Import Object Types (logbook entry types only in the Types page).

   **Done on Lab 205:** in December 2026, every type was checked in the openBIS admin UI and has the `category` metadata.
3. **Every logbook entry type has its icon in the metadata**, for the icon fallback: in the openBIS admin UI, the type has the metadata `icon`, or its description doesn't start with an emoji. Otherwise save the type once in iLog's Types page.

   **Done on Lab 205:** in December 2026.
4. **No object relies on the `IMAGES` dataset type**, for the `IMAGES` handling: in openBIS, search for datasets of type `IMAGES`. If there are any, decide with the lab whether their images may stop showing in iLog (they stay in openBIS), or keep this handling.

   **Done on Lab 205:** in December 2026, all datasets were counted by type: none is of type `IMAGES`, and the number counted matched the number openBIS reports.
5. **The lab agrees to unassigning `ILOG` and `ILOG_LOGBOOK`**, which deletes their values on existing objects.

   **Done on Lab 205:** in December 2026, with the lab's agreement, `ILOG` and `ILOG_LOGBOOK` were unassigned from Lab 205's types.

### What to remove

- **Settings → Maintenance**, with all three buttons: Component locations, Types in the ELN and Logbook entry types (Lab 205). This is also the only code where `ILOG_LOGBOOK` and `LOGBOOK_COLLECTION` are hardcoded. Checklist:
  - delete the folder [`src/apis/maintenance/`](../src/apis/maintenance/) (`maintenanceAPI.ts`, `useMaintenance.ts`, `lab205LogbookTypes.ts`, `useLab205LogbookTypes.ts`);
  - delete [`Maintenance.tsx`](../src/components/auth/Maintenance.tsx) and [`Lab205LogbookTypes.tsx`](../src/components/auth/Lab205LogbookTypes.tsx);
  - delete the tests [`maintenance.test.ts`](../src/tests/maintenance.test.ts) and [`lab205LogbookTypes.test.ts`](../src/tests/lab205LogbookTypes.test.ts) (17 tests);
  - in [`settings.tsx`](../src/routes/_auth/settings.tsx), the commented-out `<Maintenance />` and its import;
  - keep [`elnSettings.ts`](../src/apis/eln/elnSettings.ts): Types in the ELN only borrows from it, and the Types page uses it to register types;
  - the read-only lookup of a component's instrument by code, which only matters for the values Component locations fixes:
    - in [`SpecificPropertyEditor.tsx`](../src/components/object/SpecificPropertyEditor.tsx), the marked fallback: `permIdPattern`, `looksLikePermId`, `linkedByCodeQuery` and the `useGetObjectsByCode` import. `linkedData` and `linkedIsLoading` then come from `linkedByPermIdQuery` only;
    - `useGetObjectsByCode` and `GET_OBJECTS_BY_CODE_QUERY_PREFIX` in [`useGetObject.ts`](../src/apis/object/useGetObject.ts), and `getObjectsByCode` from its import;
    - `getObjectsByCode` in [`objectAPI.ts`](../src/apis/object/objectAPI.ts);
  - not part of this: the `permIdPattern` checks in `useUpdateObjectWithComponentLocations.ts`. They tell object-property values apart when attaching components, and stay;
  - docs:
    - in [instance-agnostic.md](instance-agnostic.md): the "Maintenance" bullet and its three sub-bullets under Admin features; the sentence about old codes in the Locations row of "Where things are stored"; the mention of Types in the ELN in "ELN integration"; "the Settings → Maintenance actions" and the number of unit tests (17 fewer) under Build, CI and tests;
    - in this document: note in sections 1, 2 and 3 that the Maintenance section was removed.
- **The `ILOG` / `ILOG_LOGBOOK` properties.** iLog doesn't use them any more. The code that hid them (`legacyIlogPropertyCodes` in `environment.ts`, used by the object form, the logbook entry form and the object history) **has been removed**. The forms and the object history now show them like any other property, as long as they are assigned to Lab 205's types. So, before deploying this removal:
  1. agree with the lab, then unassign `ILOG` and `ILOG_LOGBOOK` from Lab 205's types in the openBIS admin UI. This deletes their values on existing objects; they are only flags;
  2. after deploying, open an object, a logbook entry and an object history in iLog: neither property is shown.

  Afterwards, in openBIS, if nothing else uses them:
  - delete the `ILOG`, `ILOG_LOGBOOK` and `ILOG_BASE_TYPES` property types. A property type that is still assigned to a type can't be deleted: unassign it first;
  - then delete the `ILOG_BASE_TYPES` vocabulary, which openBIS only deletes once no property type uses it;
  - remove the metadata `baseType = ILOG` and `ilog = true` from the types that have them (Types → Object Types → the type's metadata). iLog reads neither.

  **Done on Lab 205:** in December 2026, all of this was removed, and a search of Lab 205 afterwards found nothing left.
- **The `collectionType` fallback** (`legacyCategoryMetadataKey` and `legacyCategories` in [`category.ts`](../src/apis/shared/category.ts)): **removed**, together with the code that deleted the old key when a type was saved. The Logbook entry types (Lab 205) button was changed with it: a type with only `collectionType` now counts as having no category, and the button gives it `category = LOGBOOK_ENTRY`. A Lab 205 type that still had only `collectionType` is no longer an iLog type: it disappears from iLog's lists, and its objects from the object list and the logbook. Nothing is deleted. To bring it back, add the metadata `category` (`INSTRUMENT`, `COMPONENT` or `LOGBOOK_ENTRY`) to the type in the openBIS admin UI, or set it again as Instrument or Component in Settings → Import Object Types.
- **Reading the logbook type icon from the start of the description** (`legacyLeadingIconPattern` in `commonType.ts`): **removed**. A logbook entry type whose description still starts with an emoji now shows no icon, and the emoji appears in its description. To fix one, edit the type in the Types page: choose the icon, remove the emoji from the description, and save.
- **The `IMAGES` dataset type handling** in image display ([`ImageDatasetEditor.tsx`](../src/components/widgets/ImageDatasetEditor.tsx)): **removed**. The image field shows only `ELN_PREVIEW` datasets (check 4 above).

## 5. Verification of code changes

For every code change above: `npx vitest run`, `npm run build`, then a manual check on ilog-dev. Dev 205 was very slow, so the checks were done against Lab 205.

**Component locations had nothing to fix on Lab 205.** In December 2026, Dev 205 was very slow, so the Maintenance buttons were first tested on an almost empty test instance, with Lab 205's setup created there by hand. Types in the ELN and Logbook entry types were tested that way and worked as expected. Component locations could not be tested there: the test instance's `LOCATION` is an Object property, and an instrument code entered there could not be stored as text, so no component with an old code value could be created. Finding and rewriting code values is covered only by the unit tests in [`maintenance.test.ts`](../src/tests/maintenance.test.ts), which use a fake openBIS.

The migration then went directly to Lab 205. There, the check reported that all component locations hold a permId. This was double-checked by hand:
- the component types are recognised as Component in Settings → Import Object Types, and the number of components in the object list matches the number noted before the switch, so the check saw all components;
- the Location column of the object list shows no bare codes, instruments list their components, and `LOCATION` of the components checked in openBIS links to an object.

Lab 205's `LOCATION` is an Object property, which keeps object references, not text; this is probably why no code values are left. The Fix button has therefore never run against openBIS. Since its check finds nothing, the button can be removed (see [section 4](#4-removing-the-lab-205-leftovers)).
