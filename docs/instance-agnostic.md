# iLog on any openBIS instance

Until now iLog only worked with the Lab 205 setup in openBIS: fixed space, project and collection codes, and a one-time "Initialize Workspace" step. With the changes in the `refactor/instance-agnostic` branch (together with the login and build fixes already merged to `master`), iLog works on any openBIS instance with the ELN installed. Everything instance-specific is now configured by an openBIS admin inside iLog.

This document describes what the branch changes compared to `master`. How Lab 205 moves to this version, and the Lab 205 leftovers still in the code, are described in [lab205-migration.md](lab205-migration.md). What an openBIS instance needs, and how to set up iLog for a new lab, is in the [user guide](user-guide.md#1-setting-up-ilog-for-a-new-lab).

## 1. What changed

### Where things are stored

| | Before | Now |
|---|---|---|
| Instruments, components and logbook entries | Fixed `INSTRUMENT_COLLECTION` / `COMPONENT_COLLECTION` / `LOGBOOK_COLLECTION` | Any collection. When creating an object or a logbook entry, the user picks the collection. Each type can have a **default collection** (type metadata `defaultCollection`), which is filled in automatically. |
| Logbook entries | Fixed collection `LOGBOOK_COLLECTION` (in `/LAB205_EQUIPMENT/ILOG`); entries were the objects in that collection, and logbook entry types were the types with the `ILOG_LOGBOOK` property | Any collection, like instruments and components. Entries are recognised by their type: every object of a logbook entry type is listed in the logbook, whatever collection it is in. Logbook entry types are recognised only by their type metadata (see the category row), no longer by the `ILOG_LOGBOOK` property. |
| Type category (Instrument / Component / Logbook entry) | Type metadata `collectionType = INSTRUMENT_COLLECTION` etc. | Type metadata `category = INSTRUMENT \| COMPONENT \| LOGBOOK_ENTRY`. The old `collectionType` key is still read, and it is replaced by `category` when the type is saved in the Types page or set as Instrument or Component in Settings. |
| Locations | Only objects of the hardcoded type `ROOM` | Any type marked as **Location** in Settings. The list of Location types is stored on the `LOCATION` property type itself, in its `object_subtypes` metadata (the same list as a property set to "Multiple" object types), not as a category on each type. The location picker lists objects of those types; a component's location can also be the instrument it is attached to. `LOCATION` holds the permId of the location or instrument. Older versions wrote the instrument's code instead; Settings → Maintenance fixes such values (see [Admin features](#admin-features-settings-page)). |
| The `LOCATION` property | Only on component types | On instrument and component types. The `LOCATION` property type is created the first time it is needed: when the first instrument or component type is created, or when a type is first set as Location. Setting an existing type as Instrument or Component in Settings adds `LOCATION` to it if it doesn't have it. |
| Logbook entry type look | Shown by their description, in their color (metadata `color`) | Logbook entry types have a color (metadata `color`) and an optional icon (metadata `icon`). In the log type dropdown, the log entry list, and the parent logbook entry table and its type filter, they are shown as icon + code in title case (e.g. `🔥 Bakeout`, or `Sample Prep` for `SAMPLE_PREP` without an icon). The type list (Types page) shows every type by its plain code, without icon. Other types are shown by their code everywhere. An icon at the start of the description (as written by the old version, e.g. `🔥 Bakeout`) is still read, and it moves to the metadata when the type is saved in iLog. |
| Property order of types | Every property in a section was saved with the same ordinal, so openBIS showed them in an arbitrary order (e.g. Name not first) | Each property gets its own ordinal in the order of the type creator, and iLog sorts by it when loading a type. Existing types keep the old ordinals until they are saved in iLog. |
| Properties in openBIS edit views | Properties assigned by iLog were hidden when editing an object in the openBIS UI (openBIS default) | Properties assigned by iLog are shown in openBIS edit views. Existing types get this when they are saved in iLog's Types page. |

#### Why Location types are not a category

Instrument, Component and Logbook entry are categories stored on the type, but the list of Location types is stored on the `LOCATION` property type. This is deliberate. An earlier state of this branch stored `category = LOCATION` on the type and was changed. `getCategoryFromMetadata` in `category.ts` still ignores that value from that time.

- **iLog doesn't manage location types.** Instrument, component and logbook entry types are iLog's own: iLog creates, lists and edits their objects. A category says "this type belongs to iLog, in this role", which is a statement about the type. Rooms and other places are the lab's own objects, often shared with the ELN or other tools; iLog never creates, lists or edits them. It only needs to know which objects may be the value of `LOCATION`. That is a rule about the property, so it is stored on the property.
- **It uses the existing mechanism for object properties.** An object property set to "Multiple" object types stores its allowed types in the same `object_subtypes` metadata. `LOCATION` is an object property whose allowed places are the Location types.
- **The lab's types are left alone.** Marking `ROOM` as Location writes nothing onto `ROOM`.
- **Location types don't become iLog types.** Everything with a category is treated as an iLog type: it is listed in the Types page, registered in the ELN, can be a default ancestor, and so on. A Location category would have needed an exception in each of these places.

What this costs, and why it doesn't cause conflicts:

- **There are two mechanisms instead of one.** "Imported as" in Settings → Import Object Types reads both the type metadata and the `LOCATION` property's list.
- **The list depends on a usable `LOCATION` property type.** iLog creates it the first time a type is set as Location, and refuses to set types as Instrument or Component when the instance's `LOCATION` property type can't be used.
- **`object_subtypes` is iLog's own metadata key.** openBIS doesn't know or enforce it; only iLog's pickers read it.
- **The Location list and "Multiple" share the key without conflict.**
  - Both mean "this object property accepts objects of these types".
  - "Set as Location" and removing a type from iLog only ever write the list on `LOCATION`.
  - Saving a type in the Types page only updates the label and description of existing property types, never their metadata, so it can't overwrite the Location list.
  - The Location code removes the key when the list becomes empty, instead of leaving it empty, so the Types page's rule that a "Multiple" list needs at least one type never blocks saving a type with `LOCATION`.
- **For `LOCATION`, the list says "which types are places", not "everything allowed".** A component's `LOCATION` can also hold the instrument it is attached to, and instrument types aren't in the list. This works because `LOCATION` has its own picker in the object form, which offers locations and instruments, and doesn't use the generic object property picker. Keep it that way.
- **The Types page may show `LOCATION` confusingly.** When an instrument or component type is edited, `LOCATION` is probably shown as "Multiple" with the Location types selected, which aren't among the options offered there. A change there is ignored on save (see above). The Location types are only changed in Settings.

### Admin features (Settings page)

The **Settings** page (previously "Import") is only visible to openBIS instance admins, directly or through a user group.

- **Import Object Types**
  - Marks existing openBIS types as Instrument, Component or Location, or removes them from iLog. The "Imported as" column shows Location for the types in the `LOCATION` property's list. A type can't be set to the category it already has.
  - Logbook entry types are not listed here: they can only be created and managed in the Types page. Instrument and component types created in the Types page are listed, with their category.
  - Setting a type as Instrument or Component adds the `LOCATION` property to it if missing. **This can create a duplicate:** if the lab already records where things are with another property (e.g. `ROOM`, `STORAGE` or the ELN storage properties), the type then has both, and iLog only uses `LOCATION`.
  - A warning lists Instrument and Component types that lack the `LOCATION` property. Without it, components can't be attached to an instrument, and the location of instruments and components can't be recorded. To fix a type, remove it from iLog and set it again as Instrument or Component, which adds `LOCATION`. If it was a default ancestor, it has to be chosen again. Alternatively, add the property in the Types page or the openBIS admin UI.
  - An error is shown, and types can't be set as Instrument or Component, if the instance's `LOCATION` property type isn't of data type Object or only accepts one object type (see [What an openBIS instance needs](user-guide.md#what-an-openbis-instance-needs)). Errors from setting a category are now shown on the page; before, they failed silently.
  - Setting a type as Instrument or Component writes the category first and then adds `LOCATION`. If adding `LOCATION` fails, the error says that the type was set to its category without `LOCATION`, and the type is then listed in the warning above. When several types are selected, the others are still set, and all errors are shown together.
  - After a type is set or removed, the object list, the logbook and the type lists are reloaded, so the type's objects appear or disappear without reloading the page.
- **Default Ancestors:** for each category (Instrument, Component, Logbook entry), the admin can choose a type of that category as **default ancestor**. When a new type of that category is created in the Types page, it is preselected as ancestor, so the new type starts with its properties; the ancestor can still be changed or removed. The choice is stored as the metadata `defaultAncestor = true` on the chosen type, and is cleared when the type is removed from iLog or gets another category. Before, the type creator picked a type whose code equals the category (`INSTRUMENT`, `COMPONENT`) automatically, a convention of the old Lab 205 setup; that rule is gone.
- **Maintenance:** one-off fixes for the Lab 205 migration, each checked first: the check only reads and lists what would change, and a second button applies exactly that. The whole section is removed after the migration (see [lab205-migration.md](lab205-migration.md#4-removing-the-lab-205-leftovers)).
  - **Component locations:** writes the instrument's permId into the `LOCATION` of components that hold the instrument's code, as older iLog versions wrote it. When several instruments have the code, the one in the component's space is used; components it can't resolve (no instrument with that code, or several in other spaces) are only listed, to be fixed by hand.
  - **Types in the ELN:** registers the iLog types (instrument, component and logbook entry types) that have no entry in the ELN settings, with the same default settings as types created in the Types page. Existing entries are not changed, and nothing is unregistered.
  - **Logbook entry types (Lab 205):** for the Lab 205 migration only. Gives the logbook entry category to the types the old version recognised as logbook entry types by their `ILOG_LOGBOOK` property, and lists the objects of the old logbook collection that the logbook won't show. It is the only code that knows `ILOG_LOGBOOK`, and it is removed with the other Lab 205 leftovers (see [lab205-migration.md](lab205-migration.md)).

### Other changes

- **Admin-only areas:** the Types, Settings and Trashcan pages are hidden from users who are not openBIS admins (they couldn't use them anyway).
- **ELN integration:** when a type is created in iLog's Types page, or an existing type is edited there and updated, iLog registers it in the ELN settings (`sampleTypeDefinitionsExtension`), so it appears in the ELN menus. Existing ELN configuration of a type is never overwritten. Deleting a type removes its entry. Setting an existing type as Instrument or Component in Settings → Import Object Types doesn't register it: a type created in the openBIS UI is added to the ELN menus there, in the ELN settings, or by saving it once in iLog's Types page. For the Lab 205 migration, Settings → Maintenance → Types in the ELN registers the types the old version created.
- **Object properties:** an object property can allow one object type, **All** types, or **Multiple** selected types (stored in the property type's `object_subtypes` metadata). The widget setting is only offered for text (VARCHAR) properties. Objects listed in an object property link to their pages.
- **Attaching components:** saving an instrument sets the `LOCATION` of the objects added to its object properties to the instrument's permId, but only for objects of component types (persons, rooms etc. selected on the instrument are left alone, and so is the instrument's own `LOCATION`). When a component is removed from an instrument, its `LOCATION` is cleared if it was still pointing to that instrument. In edit mode, components attached to another instrument are shown with that instrument's name and a link to it. Multivalued property values are now saved as a list.
- **Object history:** the History page is rebuilt from when each value starts and ends, so cleared properties no longer stay in later versions and multivalued properties keep all their values. A cleared property is shown as empty on the object page.
- **Uploads:** the preview image and AFS files can be uploaded by drag and drop, and the AFS upload folder may contain subfolders. A changed preview image is shown in the object list.
- **After saving:** updating a type, an object or a logbook entry returns to its view page instead of staying in edit mode (a logbook entry previously went back to the list); creating one returns to the list (a logbook entry previously stayed on an empty creator). **Reset** on an edit page puts the form back to the saved state without reloading the browser page; for objects it also drops files queued for upload or deletion.
- **Object pages are opened by permId:** object and history page addresses use `permid=…` instead of `objectcode=…`, because codes are only unique within a space or collection. Old bookmarks with `objectcode=` no longer open the object.
- **Switching type while creating:** when creating an object or a logbook entry, switching to another type keeps the values entered for properties the new type also has and drops the others. Before, the previous type's values were sent along, and openBIS refused to create the object because those properties aren't assigned to the new type. Switching an object between Instrument and Component clears the type, so a type of the new category has to be picked. The category and type of an existing object can no longer be changed in its edit mode, since saving never changed them. The type dropdown is sorted alphabetically.
- **Lists:** the logbook list shows a spinner while loading, and an error when the entries can't be loaded, instead of an empty table. All type lists refresh after creating, changing or deleting a type; the trashcan, logbook and object lists refresh after deleting or restoring.
- **Type code from the ancestor:** when creating a type in the Types page, choosing an ancestor prefills the code with the ancestor's code and a dot (e.g. `LASER.`). The user can complete, change or delete it. Choosing another ancestor replaces the prefix and keeps the rest; a code typed without the prefix is left alone. The ancestor's **default collection** is taken over the same way: it fills an empty Default collection field, follows when the ancestor changes, and a collection the user chose is kept. This also applies when choosing the category preselects its default ancestor (see [Admin features](#admin-features-settings-page)). When the Prefix (of generated object codes) is left empty, iLog now uses the first 4 characters after the last dot of the code, so `LASER.FIBER` gets `FIBE` instead of sharing `LASE` with `LASER`; codes without a dot are unchanged. Clearing the ancestor of a new type puts back the base properties of its category (Name, Description and Location for instruments and components; Name, Description and Valid From for logbook entries, in this order; before, Valid From came second). Before, the type was left without any properties.
- **Adding a property to a type:** the list of existing property types shows those not assigned to any object type first, then those already used by other types, each alphabetically. Used ones show how many types use them (e.g. "used by 3 types").
- **Derived types follow their parent:** saving a type in the Types page adds the properties it has to all types derived from it (children, grandchildren, …) that lack them. Before, derived types only got a copy of the parent's properties when they were created. Properties removed from a parent are not removed from derived types, since their objects may hold values. Existing derived types that already lack some of their parent's properties are fixed the next time the parent is saved.
- **Adding an ancestor to an existing type:** a type without an ancestor can get one in its edit page. The type keeps its own properties and gets the ancestor's properties it lacks. It also takes over the ancestor's default collection if it has none of its own, as when creating a type; its code is not changed. The ancestor can be set only once: after saving, it can't be changed or removed. Types derived from the type are not offered, since that would make a cycle. Before, the ancestor could be picked after pressing Edit on a type's view page, but saving dropped it, and the type's own properties were replaced by the ancestor's in the form. A type whose ancestor doesn't exist counts as having none.
- **Renaming property groups:** renaming a group after pressing Edit on a type's view page is now saved. A group can be given the name of another group: it keeps its own tab (shown in italics) while editing, so properties can still be added to it, and the groups of the same name are merged when the type is saved. Names that differ only in case or spacing (`General Info`, `general info`) count as the same: picking an ancestor puts its properties into the type's group of that name, and a type saved with such groups shows them as one group, named as the first, and saves them as one the next time it is saved. Before, the tab showed the new name but saving kept the old one (e.g. `GROUP1`), so groups that looked alike were not merged. Spaces around a group name are dropped, and Enter finishes the name.
- **Collection pickers** show collections as "Name (identifier)", sorted by name, with unnamed collections first.
- **Renamed columns:** "iLog Type" is now "Category" in the object and type lists and "Imported as" in Import Object Types; the type list's "Code" column is now "Name"; the trashcan's "Category" column is now "Kind".
- **Item count of filtered lists:** the object, type and logbook lists showed the total number of items even when filtered. With a search or filter, they now show how many items match, e.g. "3 of 42 items".
- **Light mode only:** iLog no longer switches to dark colors when the browser or OS is in dark mode.

### Removed

- The "Initialize Workspace" flow and everything that created the fixed Lab 205 space, project, collections, and the `ILOG` property / `ILOG_BASE_TYPES` vocabulary.
- **Object and administrative-data import/export, and type export/import.** These only worked against a localhost openBIS and wrote into the fixed Lab 205 locations.
- The start-up code meant to create the `ELN_PREVIEW` dataset type. It never actually ran. iLog relies on the ELN providing that type.

The legacy properties `ILOG` and `ILOG_LOGBOOK` are **not** deleted from existing types by iLog. They are unassigned in openBIS (see [lab205-migration.md](lab205-migration.md#4-removing-the-lab-205-leftovers)); until then, iLog shows them like any other property.

### Login (merged to master via `fix-login`)

- **Session token:** stored in a cookie named `openbis` (path `/`, kept for 7 days), the same as the openBIS UI. This prepares iLog to run as an openBIS plugin that shares the openBIS login.
- **Start-up:** the stored session is checked with openBIS. It is only cleared when openBIS rejects it.
- **No redirect on reload:** a spinner is shown until the session check is done, so a reload no longer jumps to the login page.
- **Cleanup:** old `token`/`user` entries in localStorage are removed.
- **Instance dropdown** (changed in this branch): lists Lab 205, Dev 205, Lab 308 and Dev 003 ([`src/config/instances.ts`](../src/config/instances.ts)).

### Build, CI and tests

- **Docker build:** the Docker image is built from a committed `package-lock.json` with `npm ci` on `node:24-alpine`, so builds are reproducible (merged to master via `fix/lockfile-dockerfile`).
- **Unit tests:** the old tests needed a local openBIS and no longer loaded. They were replaced by 122 unit tests with a fake openBIS. The tests cover type categories, the Location types list, the object history, derived types, attaching components to instruments, the login session handling, file uploads, type ancestors, switching type while creating, the check of an existing `LOCATION` property type, prefilling a new type's code and default collection from its ancestor, its default prefix, default ancestors, adding an ancestor to an existing type, renaming property groups, property type usage, setting a type's category and the Settings → Maintenance actions, and run with `npx vitest run`.
- **CI:** a `test` stage runs the tests on `node:24-alpine` before the image is built. A failing test stops the build.
- **Deployment config:** the prod and dev overlays no longer set `OPENBIS_URL` (Lab 205 / Dev 205), and `.env.example` no longer has `OPENBIS_URL` / `VITE_OPENBIS_URL`. Nothing had read them since the login dropdown was added: Caddy picks the openBIS instance from the login cookie. The overlays also no longer contain `env-patch.yaml` and `dev/openbis.yaml`, which weren't listed in any `kustomization.yaml` and so were never deployed. Prod no longer sets `CADDY_LOG_LEVEL=DEBUG`, so it uses the image default, `INFO`. The prod and dev pods restart once on the next deploy, because their `ilog-env` ConfigMap changes.

---

## 2. What is left to do

### Next steps

1. **Lab 205 migration and its leftovers:** see [lab205-migration.md](lab205-migration.md).
2. **Dependencies and vulnerabilities**, in their own branch:
   - `npm audit` reports 35 vulnerabilities (6 critical), including `dompurify`, which is shipped in the app.
   - `npm audit fix` is currently blocked: `@tanstack/router-plugin` needs Vite 6+, and the project uses Vite 5. Upgrading means updating Vite together with `@vitejs/plugin-react-swc`, the router plugin and vitest.
   - npm also warns that the install scripts of `@swc/core` and `esbuild` are not covered by `allowScripts`. This should be handled so that a future npm version doesn't break `npm ci`.
3. **iLog as an openBIS plugin:** when served by openBIS (e.g. under `/openbis/webapp/ilog/`), use the shared `openbis` session cookie and skip the login page and instance dropdown.

### Possible improvements

- **The openBIS proxy accepts any hostname.** Caddy (and the Vite dev server) forward `/openbis`, `/datastore_server` and `/afs-server` requests to whatever hostname is in the `openbis-instance` cookie, without checking it against `instances.ts`. Restricting this to the known instances would be safer. Caddy verifies the instance's TLS certificate; only the Vite dev server skips the check (for local openBIS instances with self-signed certificates).
- **The login tests fail on Node 26.** The 9 tests in `src/tests/useAuth.test.ts` fail locally on Node 26, where `localStorage` is undefined in the test environment. CI runs on Node 24. The test setup should provide `localStorage` itself, so the tests don't depend on the Node version.
