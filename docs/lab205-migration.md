# Migrating Lab 205 to the instance-agnostic iLog

Lab 205 was the only lab running the old iLog version, which only worked with Lab 205's fixed setup in openBIS. In December 2026 it moved to the instance-agnostic version from the `refactor/instance-agnostic` branch. This document records how the migration was done, what the new version kept for Lab 205's old data during the migration, and how that was removed afterwards. What the new version changes in general is described in [instance-agnostic.md](instance-agnostic.md).

Lab 205's data stayed where it was: nothing was moved or deleted. The migration was mainly about telling iLog where things are, and fixing a few old values.

## Summary

**The migration is complete.**

- `refactor/instance-agnostic` was merged into `master` on 21 December 2026, and ilog.empa.ch runs the new version.
- On 22 December 2026 the last Lab 205 leftover was removed and deployed: no code specific to Lab 205 is left (see [section 3](#3-lab-205-leftovers)).
- Dev 205 was very slow, so there was no rehearsal on it: the migration steps were done directly on Lab 205's data, with the branch on ilog-dev, before the merge to `master`.
- After the merge, the full [Check](#check) was done on ilog.empa.ch, as an admin and as a normal user, and everything worked as expected.
- A rollback to the old version is no longer possible: Lab 205's data has been changed for the new version (see [Rollback limitation](#before-the-switch), step 7, and the removed `ILOG_LOGBOOK`). Problems are fixed forward on `master`.

## 1. Decisions

- **No `ILOG_LOGBOOK` fallback.** Recognising logbook entry types by the `ILOG_LOGBOOK` property would have saved [step 2](#before-the-switch) of the migration, but it would have kept Lab 205's old marker in the code for good. iLog has to stay instance-agnostic, so the data was fixed instead, with a temporary Maintenance button. `ILOG_LOGBOOK` was hardcoded only in that button's code, so deleting the button left nothing behind.
- **Old `LOCATION` codes are fixed in the data, not worked around in the code.** An admin rewrites the values once with Settings → Maintenance → Component locations. Only a read-only lookup on the component's page stayed until then; it was removed with the button.
- **iLog registers in the ELN only the types it creates.** A type created in iLog's Types page is registered in the ELN settings by iLog. A type created in the openBIS UI and only set as Instrument or Component in Settings → Import Object Types is not: whether the ELN shows it is decided in openBIS, where the type was made. Removing a type from iLog doesn't unregister it either. Lab 205's types were created by the old iLog, so they were registered once with Settings → Maintenance → Types in the ELN.
- **Settings → Maintenance existed only for the migration.** All three of its buttons were removed after it, including Types in the ELN, which isn't specific to Lab 205's data but was only needed once.

## 2. Migration steps

These are the steps as they were done on Lab 205. The Settings → Maintenance buttons they use have since been removed, so they can't be repeated with the current version.

Until the merge, the old version was still on ilog.empa.ch, so the new version was used on ilog-dev: the manual **deploy_dev** button in the merge request pipeline deploys the branch there. An admin logged in there, choosing **Lab 205** in the instance dropdown.

### Before the switch

1. **Note the current numbers** in the old iLog version (or in openBIS):
   - logbook entries in `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`;
   - instruments and components in their collections.
2. **Check the logbook entry types.** The old version recognised logbook entry types by the `ILOG_LOGBOOK` property; the new version only by the type metadata `category = LOGBOOK_ENTRY`. A type without it is not a logbook entry type for the new version, and its entries disappear from the logbook (nothing is deleted: adding the metadata later brings them back). `LOGBOOK_COLLECTION` should also only hold objects of such types.

   **Settings → Maintenance → Logbook entry types (Lab 205)** did both checks. **Check logbook entry types** only read, and listed:
   - how many types have `ILOG_LOGBOOK`, and how many of them already are logbook entry types;
   - the types with `ILOG_LOGBOOK` and no category;
   - the types with `ILOG_LOGBOOK` and another category. These were never changed, but decided by hand;
   - the objects in `LOGBOOK_COLLECTION` whose type is not a logbook entry type, per type. The new version doesn't show these in the logbook.

   **Set N type(s) as logbook entry types** then added `category = LOGBOOK_ENTRY` to the types with no category. It kept their other metadata, and the old version, which goes by `ILOG_LOGBOOK`, wasn't affected, so it was safe before the switch.
3. **Check that the `LOCATION` property type has the data type Object** and accepts objects of any type (see [What an openBIS instance needs](user-guide.md#what-an-openbis-instance-needs)).
4. **Rehearse on Dev 205.** This was planned as the only chance to test Component locations against openBIS before Lab 205. Dev 205 was very slow, so it was **skipped**.
5. **Rollback limitation:** as soon as an admin saves a type in the Types page or sets a type as Instrument or Component in Settings, the type's old `collectionType` key is replaced by `category`, and the old iLog version no longer recognises that type as an instrument or component. So the read-only checks came first, and only then were types edited or Maintenance fix buttons pressed.

Steps 1 to 4 were done on Lab 205: the numbers were noted, the logbook entry types checked and fixed, and `LOCATION` property type was checked.

### The switch

- **Deploy:** merge `refactor/instance-agnostic` into `master`. Done on 21 December 2026.

### Setting up iLog for Lab 205 (an admin)

These steps were done from ilog-dev against Lab 205 before the merge, so iLog was ready when the new version went live on ilog.empa.ch.

1. **Read-only checks first:**
   - **Compare the numbers** of logbook entries, instruments and components with the ones noted before.
   - **Settings → Import Object Types:** check that the instrument and component types show the right category in "Imported as", and that no error about the `LOCATION` property type is shown. The warning about a missing `LOCATION` was expected to list the instrument types created by the old version (fixed in step 2). A **component** type in that list would have been unexpected: the old version gave component types `LOCATION`.
   - **Settings → Maintenance:** press **Check logbook entry types**, **Check component locations** and **Check types in the ELN**. They only read.
2. **Settings:**
   - Mark `ROOM` (and any other place types) as **Location**. Before, `ROOM` was hardcoded; without this step, the location picker is empty. This writes the list of Location types into the `object_subtypes` metadata of Lab 205's existing `LOCATION` property type; the property and its values on existing components are not changed. On Lab 205 this list already held places and instrument types. iLog never offers instruments as locations, whatever the list says.
   - Instrument types now also have `LOCATION`, which instrument types created by the old version don't have. The warning in Settings → Import Object Types lists the instrument and component types without it. To add it, remove each listed type in Settings → Import Object Types and set it again as Instrument or Component (this only changes the type's metadata, not its objects; a default ancestor has to be chosen again), or add the `LOCATION` property to the type in the Types page. Check first that the lab doesn't already record instrument locations in another property, to avoid a duplicate.
   - **Settings → Default Ancestors:** choose Lab 205's `INSTRUMENT` and `COMPONENT` base types as the default ancestors of Instrument and Component. Before, the type creator picked a type whose code equals the category automatically; without this step, new types start without an ancestor.
   - **Settings → Maintenance → Component locations:** found nothing to fix on Lab 205 (see [Component locations holding the instrument's code](#component-locations-holding-the-instruments-code)).
   - **Settings → Maintenance → Types in the ELN:** **Register** added the listed iLog types to the ELN menus.
3. **Types:** for each type, set the **default collection**:
   - instrument types: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`;
   - component types: `/LAB205_EQUIPMENT/ILOG/COMPONENT_COLLECTION`;
   - logbook entry types: `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`.

   Otherwise users have to pick the collection each time they create an object or entry. Saving a type here also switches it to the new `category` key (see the rollback limitation above), registers it in the ELN menus, fixes its property order (so Name is shown first), and makes its properties visible in openBIS edit views. For logbook entry types, set the icon in the type's icon field.

   Types created by the old version may have the metadata `baseType = ILOG`, a parent type that doesn't exist. They work normally, but the type editor doesn't lock their base properties (Name, Description, Location), so take care not to remove them. Such a type can be given a real ancestor (e.g. `INSTRUMENT`) in its edit page; this locks the ancestor's properties from then on. The ancestor can't be changed afterwards.

The existing entries in `LOGBOOK_COLLECTION` show up in the logbook without any setting, because they are of logbook entry types. Access stays as it is: users keep their openBIS roles on `/LAB205_EQUIPMENT`.

### Check

Done after the merge on ilog.empa.ch; everything worked as expected.

1. **As an admin:**
   - create a test instrument with an image, a component, and a logbook entry; attach the component to the instrument and detach it again; then delete them;
   - instruments list their components;
   - the types registered by Maintenance appear in the ELN menus;
   - Settings → Import Object Types shows no warning about a missing `LOCATION`.
2. **As a normal user:**
   - Types, Settings and Trashcan are not in the menu;
   - the logbook list shows the entries;
   - creating an entry works.

### For the users

What changed for Lab 205's users:

- Objects and logbook entries are stored in a collection they can choose; the type's default collection is filled in.
- Bookmarks of object pages with `objectcode=` in the address no longer open the object; the pages now use `permid=`.
- Types, Settings and Trashcan are only shown to openBIS admins.

## 3. Lab 205 leftovers now removed

During the migration, the new version kept a few things for Lab 205's old data. Each was removed in its own small commit, once a check on Lab 205 showed the data no longer needed it. The first ones were removed in `refactor/instance-agnostic`, before the merge; the rest on branches from `master` afterwards. All of them are removed.

All code that existed only for the migration was marked with the comment `Lab 205 migration only`. Code spanning several lines inside a file that otherwise stays was enclosed between `---- Lab 205 migration only: …` and `---- End of Lab 205 migration only: …` markers, and everything from the start marker to the end marker was deleted, including both markers. With everything removed, `grep -rn "Lab 205 migration only" src` finds nothing. After each removal, `npx vitest run` and `npm run build` were run (the build also reports imports that are no longer used), then a manual check on ilog-dev against Lab 205.

Each leftover below says what it was, what was checked on Lab 205 before removing it, what was removed, and what happens now if old data still has it.

### The `collectionType` type category

- **What it was:** the old version stored the type category in the metadata `collectionType = INSTRUMENT_COLLECTION` etc. During the migration, the new version also read it, until each type had the new `category` key.
- **Checked:** every instrument, component and logbook entry type was opened in the openBIS admin UI (Types → Object Types) and has the `category` metadata. iLog can't show this: "Imported as" in Settings → Import Object Types looks the same for both.
- **Removed** before the merge: `legacyCategoryMetadataKey` and `legacyCategories` in [`category.ts`](../src/apis/shared/category.ts), together with the code that deleted the old key when a type was saved. Checked on ilog-dev against Lab 205: all types and their objects are listed.
- **Now:** only `category` counts. A type with only `collectionType` is not an iLog type: it doesn't appear in iLog's lists, and its objects don't appear in the object list or the logbook. Nothing is deleted. To bring it back, add the metadata `category` (`INSTRUMENT`, `COMPONENT` or `LOGBOOK_ENTRY`) in the openBIS admin UI, or set it again as Instrument or Component in Settings → Import Object Types.

### Logbook entry types recognised by `ILOG_LOGBOOK`

- **What it was:** the old version recognised logbook entry types by the `ILOG_LOGBOOK` property. The new version never did (see [Decisions](#1-decisions)); Lab 205's types got `category = LOGBOOK_ENTRY` with Settings → Maintenance → Logbook entry types (Lab 205), before the switch ([step 2](#before-the-switch)).
- **Checked:** before the removal, the button listed no type without a category; types with another category had been decided by hand.
- **Removed** with Settings → Maintenance (see [below](#settings--maintenance)).
- **Now:** logbook entry types are recognised only by `category`. `ILOG_LOGBOOK` no longer exists on Lab 205 (see the next section).

### The `ILOG` and `ILOG_LOGBOOK` properties, `ILOG_BASE_TYPES`, `baseType = ILOG` and `ilog = true`

- **What it was:**
  - the `ILOG` and `ILOG_LOGBOOK` properties, flags assigned to the types. During the migration, the new version hid them in the object form, the logbook entry form and the object history (`legacyIlogPropertyCodes` in `environment.ts`);
  - the `ILOG_BASE_TYPES` vocabulary and property type, and the metadata `baseType = ILOG` on types, which points to a type that doesn't exist. The new version doesn't create them; a type with `baseType = ILOG` counts as having no ancestor and works normally;
  - the metadata `ilog = true`, the marker of iLog types in versions before the September 2026 pilot, which replaced it with `collectionType`. The new version doesn't read it.
- **Checked:** the lab agreed to unassigning `ILOG` and `ILOG_LOGBOOK`, which deletes their values on existing objects; they are only flags.
- **Removed:**
  - in iLog, before the merge: the code that hid the two properties. Checked on ilog-dev against Lab 205: no form or object history shows them;
  - in openBIS, in the admin UI: `ILOG` and `ILOG_LOGBOOK` were unassigned from Lab 205's types; then the `ILOG`, `ILOG_LOGBOOK` and `ILOG_BASE_TYPES` property types were deleted (a property type still assigned to a type can't be deleted), then the `ILOG_BASE_TYPES` vocabulary (openBIS only deletes it once no property type uses it), and the metadata `baseType = ILOG` and `ilog = true` were removed from the types. A search of Lab 205 afterwards found no property type or vocabulary with ILOG in its code, no such property assigned, and no `baseType = ILOG`, `collectionType` or ilog metadata key on object, collection or dataset types.
- **Now:** if such a property were assigned to a type again, the forms and the object history would show it like any other property.

### The logbook type icon at the start of the description

- **What it was:** the old version put a logbook entry type's icon at the start of its description (e.g. `🔥 Bakeout`). The new version stores it in the metadata `icon`; during the migration, it also read it from the description.
- **Checked:** every logbook entry type has the metadata `icon` in the openBIS admin UI, or its description doesn't start with an emoji. A type saved once in iLog's Types page has its icon in the metadata already.
- **Removed** before the merge: `legacyLeadingIconPattern` in `commonType.ts`. Checked on ilog-dev against Lab 205: logbook entry types show their icons.
- **Now:** a logbook entry type whose description still starts with an emoji shows no icon, and the emoji appears in its description. To fix one, edit the type in the Types page: choose the icon, remove the emoji from the description, and save.

### The `IMAGES` dataset type

- **What it was:** iLog showed datasets of type `IMAGES` as images, as well as `ELN_PREVIEW`.
- **Checked:** all of Lab 205's datasets were counted by type: none is of type `IMAGES`, and the number counted matched the number openBIS reports.
- **Removed** after the merge, in [`ImageDatasetEditor.tsx`](../src/components/widgets/ImageDatasetEditor.tsx).
- **Now:** the image field shows only `ELN_PREVIEW` datasets. `IMAGES` datasets would stay in openBIS, but not be shown in iLog.

### Component locations holding the instrument's code

- **What it was:** older versions wrote the instrument's **code** (e.g. `INSTRUMENT12`) into a component's `LOCATION`, instead of its permId (e.g. `20251028024642022-252`). During the migration, the component's page still showed the instrument, looked up by code in `SpecificPropertyEditor`, and Settings → Maintenance → Component locations rewrote such values to permIds. When several instruments had the code, it used the one in the component's space; components it couldn't resolve were only listed, to be fixed by hand. Other places (the instrument's page, the Location column, attaching, detaching and the delete check) never accepted codes (see [Decisions](#1-decisions)).
- **Checked:** on Lab 205, the check reported that all component locations hold a permId. This was double-checked by hand:
  - the component types are recognised as Component in Settings → Import Object Types, and the number of components in the object list matches the number noted before the switch, so the check saw all components;
  - the Location column of the object list shows no bare codes, instruments list their components, and `LOCATION` of the components checked in openBIS links to an object.

  Lab 205's `LOCATION` is an Object property, which keeps object references, not text; this is probably why no code values were left. The Fix button has therefore never run against openBIS. Without a rehearsal on Dev 205, it was tested only on an almost empty test instance, with Lab 205's setup created there by hand, and there no component with a code value could be created, for the same reason. Finding and rewriting code values was covered only by unit tests with a fake openBIS. The other two Maintenance buttons were tested on that instance and worked as expected.
- **Removed** with Settings → Maintenance (see [below](#settings--maintenance)), together with the lookup by code.
- **Now:** `LOCATION` is only read as a permId. A component holding a code would show the location picker instead of its instrument, the instrument's page may not list it, and it isn't recognised as attached when detaching, when blocking it from a second instrument, or when blocking its deletion.

### Types not registered in the ELN

- **What it was:** types created by the old version may not have been registered in the ELN menus. Settings → Maintenance → Types in the ELN registered, once, all iLog types that lacked an ELN entry, with the same default settings as types created in the Types page. Existing entries were not changed, and nothing was unregistered (see [Decisions](#1-decisions)).
- **Checked:** Lab 205's types were registered with the button, and its check then listed nothing.
- **Removed** with Settings → Maintenance (see [below](#settings--maintenance)).
- **Now:** a type that isn't registered is added in the ELN settings, or by saving it once in iLog's Types page.

### Settings → Maintenance

- **What it was:** the three migration buttons above: Component locations, Types in the ELN and Logbook entry types (Lab 205). Each was checked first: the check only read and listed what would change, and a second button applied exactly that. It was the only code where `ILOG_LOGBOOK` and `LOGBOOK_COLLECTION` were hardcoded.
- **Checked:** in December 2026, all three checks were pressed once more on Lab 205: Logbook entry types listed no type without a category, Component locations listed nothing, and Types in the ELN listed nothing once its types were registered.
- **Removed:** the section was hidden before the merge (commented out in `settings.tsx`), and its code removed on 22 December 2026:
  - the folder `src/apis/maintenance/` (`maintenanceAPI.ts`, `useMaintenance.ts`, `lab205LogbookTypes.ts`, `useLab205LogbookTypes.ts`);
  - `Maintenance.tsx` and `Lab205LogbookTypes.tsx` in `src/components/auth/`;
  - the tests `maintenance.test.ts` and `lab205LogbookTypes.test.ts` (17 tests);
  - in [`settings.tsx`](../src/routes/_auth/settings.tsx), the commented-out `<Maintenance />` and its import;
  - the read-only lookup of a component's instrument by code: the fallback in [`SpecificPropertyEditor.tsx`](../src/components/object/SpecificPropertyEditor.tsx), `useGetObjectsByCode` in [`useGetObject.ts`](../src/apis/object/useGetObject.ts) and `getObjectsByCode` in [`objectAPI.ts`](../src/apis/object/objectAPI.ts).

  Kept: [`elnSettings.ts`](../src/apis/eln/elnSettings.ts), which Types in the ELN only borrowed from and the Types page uses to register types, and the `permIdPattern` checks in `useUpdateObjectWithComponentLocations.ts`, which tell object-property values apart when attaching components.
- **Now:** none of these checks can be done in iLog any more.
