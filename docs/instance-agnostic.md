# iLog on any openBIS instance

Until now iLog only worked with the Lab 205 setup in openBIS: fixed space, project and collection codes, and a one-time "Initialize Workspace" step. With the changes in the `refactor/instance-agnostic` branch (together with the login and build fixes already merged to `master`), iLog works on any openBIS instance with the ELN installed. Everything instance-specific is now configured by an openBIS admin inside iLog.

## 1. What changed

### Where things are stored

| | Before | Now |
|---|---|---|
| Logbook entries | Fixed collection `LOGBOOK_COLLECTION` (in `/LAB205_EQUIPMENT/ILOG`); entries were the objects in that collection, and logbook entry types were the types with the `ILOG_LOGBOOK` property | Any collection, like instruments and components (see the next row). Entries are recognised by their type: every object of a logbook entry type is listed in the logbook, whatever collection it is in. Logbook entry types are recognised by their type metadata (see the category row), no longer by the `ILOG_LOGBOOK` property. |
| Instruments, components and logbook entries | Fixed `INSTRUMENT_COLLECTION` / `COMPONENT_COLLECTION` / `LOGBOOK_COLLECTION` | Any collection. When creating an object or a logbook entry, the user picks the collection. Each type can have a **default collection** (type metadata `defaultCollection`), which is filled in automatically. |
| Type category (Instrument / Component / Logbook entry) | Type metadata `collectionType = INSTRUMENT_COLLECTION` etc. | Type metadata `category = INSTRUMENT \| COMPONENT \| LOGBOOK_ENTRY`. The old `collectionType` key is still read, and it is replaced by `category` when the type is saved in the Types page or set as Instrument or Component in Settings. |
| Locations | Only objects of the hardcoded type `ROOM` | Any type marked as **Location** in Settings. The list of Location types is stored on the `LOCATION` property type itself, in its `object_subtypes` metadata (the same list as a property set to "Multiple" object types), not as a category on each type. The location picker lists objects of those types; a component's location can also be the instrument it is attached to. LOCATION holds the permId of the location or instrument. Older versions wrote the instrument's code into the LOCATION of components attached to it; the component's page still shows the instrument, but see [Before the switch](#before-the-switch). |
| The `LOCATION` property | Only on component types | On instrument and component types. The `LOCATION` property type is created the first time it is needed: when the first instrument or component type is created, or when a type is first set as Location. Setting an existing type as Instrument or Component in Settings adds `LOCATION` to it if it doesn't have it. |
| Logbook entry type look | Shown by their description, in their color (metadata `color`) | Logbook entry types have a color (metadata `color`) and an optional icon (metadata `icon`). In the log type dropdown and the log entry list they are shown as icon + code in title case (e.g. `🔥 Bakeout`, or `Sample Prep` for `SAMPLE_PREP` without an icon). The type list (Types page) shows every type by its plain code, without icon. Other types are shown by their code everywhere. An icon at the start of the description (as in Lab 205's logbook entry types, e.g. `🔥 Bakeout`, created by the old version) is still read, and it moves to the metadata when the type is saved in iLog. |
| Property order of types | Every property in a section was saved with the same ordinal, so openBIS showed them in an arbitrary order (e.g. Name not first) | Each property gets its own ordinal in the order of the type creator, and iLog sorts by it when loading a type. Existing types keep the old ordinals until they are saved in iLog. |
| Properties in openBIS edit views | Properties assigned by iLog were hidden when editing an object in the openBIS UI (openBIS default) | Properties assigned by iLog are shown in openBIS edit views. Existing types get this when they are saved in iLog's Types page. |

### Admin features (Settings page)

The **Settings** page (previously "Import") is only visible to openBIS instance admins, directly or through a user group.


- **Import Object Types**
  - Marks existing openBIS types as Instrument, Component or Location, or removes them from iLog. The "Imported as" column shows Location for the types in the `LOCATION` property's list.
  - Logbook entry types are not listed here: they can only be created and managed in the Types page. Instrument and component types created in the Types page are listed, with their category.
  - Setting a type as Instrument or Component adds the `LOCATION` property to it if missing. **This can create a duplicate:** if the lab already records where things are with another property (e.g. `ROOM`, `STORAGE` or the ELN storage properties), the type then has both, and iLog only uses `LOCATION`.
  - A warning lists Instrument and Component types that lack the `LOCATION` property. Without it, components can't be attached to an instrument, and the location of instruments and components can't be recorded. To fix a type, remove it from iLog and set it again as Instrument or Component, which adds `LOCATION`. If it was a default ancestor, it has to be chosen again. Alternatively, add the property in the Types page or the openBIS admin UI.
  - An error is shown, and types can't be set as Instrument or Component, if the instance's `LOCATION` property type isn't of data type Object or only accepts one object type (see [What an openBIS instance needs](#2-what-an-openbis-instance-needs)). Errors from setting a category are now shown on the page; before, they failed silently.
  - Setting a type as Instrument or Component writes the category first and then adds `LOCATION`. If adding `LOCATION` fails, the error says that the type was set to its category without `LOCATION`, and the type is then listed in the warning above. When several types are selected, the others are still set, and all errors are shown together.
  - After a type is set or removed, the object list, the logbook and the type lists are reloaded, so the type's objects appear or disappear without reloading the page.
- **Default Ancestors:** for each category (Instrument, Component, Logbook entry), the admin can choose a type of that category as **default ancestor**. When a new type of that category is created in the Types page, it is preselected as ancestor, so the new type starts with its properties; the ancestor can still be changed or removed. The choice is stored as the metadata `defaultAncestor = true` on the chosen type, and is cleared when the type is removed from iLog or gets another category. Before, the type creator picked a type whose code equals the category (`INSTRUMENT`, `COMPONENT`) automatically, a convention of the old Lab 205 setup; that rule is gone.
- **Maintenance:** one-off fixes, each checked first: the check only reads and lists what would change, and a second button applies exactly that.
  - **Component locations:** writes the instrument's permId into the `LOCATION` of components that hold the instrument's code, as older iLog versions wrote it. When several instruments have the code, the one in the component's space is used; components it can't resolve (no instrument with that code, or several in other spaces) are only listed, to be fixed by hand.
  - **Types in the ELN:** registers the iLog types (instrument, component and logbook entry types) that have no entry in the ELN settings, with the same default settings as types created in the Types page. Existing entries are not changed, and nothing is unregistered.
  - **Logbook entry types (Lab 205):** for the Lab 205 migration only. Gives the logbook entry category to the types the old version recognised as logbook entry types by their `ILOG_LOGBOOK` property, and lists the objects of the old logbook collection that the logbook won't show. It is the only code that knows `ILOG_LOGBOOK`, and it is removed with the other Lab 205 leftovers (see [lab205-migration.md](lab205-migration.md)).

### Other changes

- **Admin-only areas:** the Types, Settings and Trashcan pages are hidden from users who are not openBIS admins (they couldn't use them anyway).
- **ELN integration:** when a type is created in iLog's Types page, or an existing type is edited there and updated, iLog registers it in the ELN settings (`sampleTypeDefinitionsExtension`), so it appears in the ELN menus. Existing ELN configuration of a type is never overwritten. Deleting a type removes its entry. Setting an existing type as Instrument or Component in Settings → Import Object Types doesn't register it there automatically; an admin can register all iLog types that lack an entry with Settings → Maintenance → Types in the ELN.
- **Object properties:** an object property can allow one object type, **All** types, or **Multiple** selected types (stored in the property type's `object_subtypes` metadata). The widget setting is only offered for text (VARCHAR) properties. Objects listed in an object property link to their pages.
- **Attaching components:** saving an instrument sets the `LOCATION` of the objects added to its object properties to the instrument's permId, but only for objects of component types (persons, rooms etc. selected on the instrument are left alone). When a component is removed from an instrument, its `LOCATION` is cleared if it was still pointing to that instrument. Multivalued property values are now saved as a list.
- **Object history:** the History page is rebuilt from when each value starts and ends, so cleared properties no longer stay in later versions and multivalued properties keep all their values. A cleared property is shown as empty on the object page.
- **Uploads:** the preview image and AFS files can be uploaded by drag and drop, and the AFS upload folder may contain subfolders.
- **After saving:** updating a type, an object or a logbook entry returns to its view page instead of staying in edit mode (a logbook entry previously went back to the list); creating one returns to the list (a logbook entry previously stayed on an empty creator). **Reset** on an edit page puts the form back to the saved state without reloading the browser page; for objects it also drops files queued for upload or deletion.
- **Object pages are opened by permId:** object and history page addresses use `permid=…` instead of `objectcode=…`, because codes are only unique within a space or collection. Old bookmarks with `objectcode=` no longer open the object.
- **Switching type while creating:** when creating an object or a logbook entry, switching to another type keeps the values entered for properties the new type also has and drops the others. Before, the previous type's values were sent along, and openBIS refused to create the object because those properties aren't assigned to the new type. Switching an object between Instrument and Component clears the type, so a type of the new category has to be picked. The category and type of an existing object can no longer be changed in its edit mode, since saving never changed them.
- **Logbook list:** a spinner is shown while loading, and an error is shown when the entries can't be loaded, instead of an empty table.
- **Type lists:** all type lists refresh after creating, changing or deleting a type.
- **Type code from the ancestor:** when creating a type in the Types page, choosing an ancestor prefills the code with the ancestor's code and a dot (e.g. `LASER.`). The user can complete, change or delete it. Choosing another ancestor replaces the prefix and keeps the rest; a code typed without the prefix is left alone. The ancestor's **default collection** is taken over the same way: it fills an empty Default collection field, follows when the ancestor changes, and a collection the user chose is kept. This also applies when choosing the category preselects its default ancestor (see [Admin features](#admin-features-settings-page)). When the Prefix (of generated object codes) is left empty, iLog now uses the first 4 characters after the last dot of the code, so `LASER.FIBER` gets `FIBE` instead of sharing `LASE` with `LASER`; codes without a dot are unchanged. Clearing the ancestor of a new type puts back the base properties of its category (Name, Description and Location for instruments and components; Name, Description and Valid From for logbook entries, in this order; before, Valid From came second). Before, the type was left without any properties.
- **Adding a property to a type:** the list of existing property types shows those not assigned to any object type first, then those already used by other types, each alphabetically. Used ones show how many types use them (e.g. "used by 3 types").
- **Derived types follow their parent:** saving a type in the Types page adds the properties it has to all types derived from it (children, grandchildren, …) that lack them. Before, derived types only got a copy of the parent's properties when they were created. Properties removed from a parent are not removed from derived types, since their objects may hold values. Existing derived types that already lack some of their parent's properties are fixed the next time the parent is saved.
- **Adding an ancestor to an existing type:** a type without an ancestor can get one in its edit page. The type keeps its own properties and gets the ancestor's properties it lacks. It also takes over the ancestor's default collection if it has none of its own, as when creating a type; its code is not changed. The ancestor can be set only once: after saving, it can't be changed or removed. Types derived from the type are not offered, since that would make a cycle. Before, the ancestor could be picked after pressing Edit on a type's view page, but saving dropped it, and the type's own properties were replaced by the ancestor's in the form. A type whose ancestor doesn't exist (such as `baseType = ILOG`) counts as having none.
- **Renaming property groups:** renaming a group after pressing Edit on a type's view page is now saved. A group can be given the name of another group: it keeps its own tab (shown in italics) while editing, so properties can still be added to it, and the groups of the same name are merged when the type is saved. Names that differ only in case or spacing (`General Info`, `general info`) count as the same: picking an ancestor puts its properties into the type's group of that name, and a type saved with such groups shows them as one group, named as the first, and saves them as one the next time it is saved. Before, the tab showed the new name but saving kept the old one (e.g. `GROUP1`), so groups that looked alike were not merged. Spaces around a group name are dropped, and Enter finishes the name.
- **Collection pickers** show collections as "Name (identifier)", sorted by name, with unnamed collections first.
- **Renamed columns:** "iLog Type" is now "Category" in the object and type lists and "Imported as" in Import Object Types; the type list's "Code" column is now "Name"; the trashcan's "Category" column is now "Kind".
- **Light mode only:** iLog no longer switches to dark colors when the browser or OS is in dark mode.

### Removed

- The "Initialize Workspace" flow and everything that created the fixed Lab 205 space, project, collections, and the `ILOG` property / `ILOG_BASE_TYPES` vocabulary.
- **Object and administrative-data import/export, and type export/import.** These only worked against a localhost openBIS and wrote into the fixed Lab 205 locations.
- The start-up code meant to create the `ELN_PREVIEW` dataset type. It never actually ran. iLog relies on the ELN providing that type.

The legacy properties `ILOG` and `ILOG_LOGBOOK` are **not** deleted from existing types. iLog only hides them in forms.

### Login (merged to master via `fix-login`)

- **Session token:** stored in a cookie named `openbis` (path `/`, kept for 7 days), the same as the openBIS UI. This prepares iLog to run as an openBIS plugin that shares the openBIS login.
- **Start-up:** the stored session is checked with openBIS. It is only cleared when openBIS rejects it.
- **No redirect on reload:** a spinner is shown until the session check is done, so a reload no longer jumps to the login page.
- **Cleanup:** old `token`/`user` entries in localStorage are removed.

### Build, CI and tests

- **Docker build:** the Docker image is built from a committed `package-lock.json` with `npm ci` on `node:24-alpine`, so builds are reproducible (merged to master via `fix/lockfile-dockerfile`).
- **Unit tests:** the old tests needed a local openBIS and no longer loaded. They were replaced by 122 unit tests with a fake openBIS. The tests cover type categories, the Location types list, the object history, derived types, attaching components to instruments, the login session handling, file uploads, type ancestors, switching type while creating, the check of an existing `LOCATION` property type and prefilling a new type's code and default collection from its ancestor, its default prefix, default ancestors, adding an ancestor to an existing type, renaming property groups, property type usage, setting a type's category and the Settings → Maintenance actions, and run with `npx vitest run`.
- **CI:** a `test` stage runs the tests before the image is built. A failing test stops the build.
- **Deployment config:** the prod and dev overlays no longer set `OPENBIS_URL` (Lab 205 / Dev 205). Nothing had read it since the login dropdown was added: Caddy picks the openBIS instance from the login cookie. The overlays also no longer contain `env-patch.yaml` and `dev/openbis.yaml`, which weren't listed in any `kustomization.yaml` and so were never deployed. Prod no longer sets `CADDY_LOG_LEVEL=DEBUG`, so it uses the image default, `INFO`. The prod and dev pods restart once on the next deploy, because their `ilog-env` ConfigMap changes.

---

## 2. What an openBIS instance needs

- **The openBIS ELN** must be installed. iLog uses:
  - the ELN settings in `/ELN_SETTINGS/GENERAL_ELN_SETTINGS`, only to register its types in the ELN menus (iLog stores no settings of its own; if this object is missing, types are still saved but an error says they couldn't be enabled in the ELN);
  - the `NAME` property type (shown as the name of objects and entries);
  - the `ELN_PREVIEW` dataset type (for object images).
- **Property types iLog creates when they are missing:** `LOCATION` (data type Object), `DESCRIPTION` and `VALID_FROM`. A property type that already exists is not created again: iLog uses the instance's own as it is defined (for `LOCATION`, it only writes the list of Location types into its metadata).
- **An existing `LOCATION` property type must be of data type Object and accept objects of any type.** iLog stores permIds in it: of a location (e.g. a room) for instruments and components, and of the instrument for a component attached to one. If it is of another kind, Settings → Import Object Types shows an error and doesn't let types be set as Instrument or Component:
  - **Another data type** (e.g. free text, a number or a vocabulary): text properties would get permIds instead of readable text, and other data types make saving fail.
  - **Object, limited to one object type** (e.g. only `ROOM`): openBIS would refuse the instrument's permId when a component is attached, and only objects of that type could be locations.

  This has to be resolved in openBIS, with the lab, before iLog is set up for it. **The Types page doesn't check this:** creating an Instrument or Component type there still assigns the existing `LOCATION`, whatever its kind, so check for the error in Settings first. With a text `LOCATION`, existing values that aren't permIds (e.g. "Room 1.23") aren't shown on instruments. On a component, the field then shows as attached to an instrument without a name, and its location can't be set in iLog until the value is cleared in openBIS.
- **AFS uploads** need the instance's AFS server (`/afs-server`).
- **An openBIS instance admin** must do the setup in iLog's Settings.
- **The instance must be listed in iLog's login dropdown.** The list is [`src/config/instances.ts`](../src/config/instances.ts), so adding an instance means changing the code and redeploying iLog.
- **Users log in with a Personal Access Token** from openBIS.

---

## 3. Migrating Lab 205

Lab 205's data stays where it is: nothing is moved or deleted. The existing Instrument, Component and Logbook entry types are recognised automatically through their old `collectionType` key, as long as they have it (see the checks below). The migration is mainly about telling iLog where things are.

### Before the switch

1. **Note the current numbers** in the old iLog version (or in openBIS):
   - logbook entries in `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`;
   - instruments and components in their collections.
2. **Check the logbook entry types** (openBIS admin UI → Types → Object Types). The old version recognised logbook entry types by the `ILOG_LOGBOOK` property; the new version only by the type metadata. Every type with the `ILOG_LOGBOOK` property must have the metadata `collectionType = LOGBOOK_COLLECTION` (or `category = LOGBOOK_ENTRY`). A type without it is not a logbook entry type for the new version, and its entries disappear from the logbook. Add the metadata in the openBIS admin UI if it is missing. Also check that `LOGBOOK_COLLECTION` only holds objects of such types.
3. **Check the `LOCATION` values of components.** Older versions wrote the instrument's code instead of its permId into the `LOCATION` of components attached to an instrument. The new version still shows the instrument on the component's page, but the instrument's page may not list these components (only the first one is added back), and the Location column of the object list shows the code. It also doesn't recognise them as attached when detaching them from the instrument, when blocking them from being attached to a second instrument, or when blocking their deletion. Saving the instrument again does not fix them (only newly added components are changed). Look for components whose `LOCATION` is a code (e.g. `INSTRUMENT12`) instead of a permId (e.g. `20251028024642022-252`), and fix them: in the new version, remove the component from the instrument, save, add it again and save; or set the permId in openBIS. Also check that the `LOCATION` property type has the data type Object.
4. **Check that the `ELN_PREVIEW` dataset type exists** (openBIS admin UI → Types → Dataset Types). Otherwise image uploads fail.
5. **Rehearse on Dev 205.** In the merge request pipeline, the manual **deploy_dev** button deploys this branch to ilog-dev. Run the steps below against the Dev 205 instance first.
6. **Agree on a switch date.** All users switch at once: once the new version is deployed, the old one is gone.
7. **Rollback limitation:** as soon as an admin saves a type in the Types page or sets a type as Instrument or Component in Settings, the type's old `collectionType` key is replaced by `category`, and the old iLog version no longer recognises that type as an instrument or component. If a rollback might be needed, do the read-only checks below first and only then edit types.

### The switch

- **Deploy:** merge `refactor/instance-agnostic` into `master`. The `master` pipeline runs the tests, builds the image and pins it in `deploy/overlays/prod/kustomization.yaml`; ArgoCD then deploys it to ilog.empa.ch.
- **Rollback:** pin the previous image digest again in `deploy/overlays/prod/kustomization.yaml` (note it before merging), or revert the merge on `master`. See the rollback limitation above.

### Right after deployment (an admin, in iLog)

1. **Read-only checks first:**
   - **Compare the numbers** of logbook entries, instruments and components with the ones you noted.
   - **Settings → Import Object Types:** check that the instrument and component types show the right category in "Imported as", and that no warning about a missing `LOCATION` is shown.
2. **Settings** (Import Object Types, then Default Ancestors):
   - Mark `ROOM` (and any other place types) as **Location**. Before, `ROOM` was hardcoded. Without this step, the location picker is empty. This writes the list of Location types into the metadata of Lab 205's existing `LOCATION` property type; the property and its values on existing components are not changed.
   - Instrument types now also have `LOCATION`. Instrument types created by the old version don't have it, unless someone added it. To add it, remove each instrument type in Settings → Import Object Types and set it as Instrument again (this only changes the type's metadata, not its objects), or add the `LOCATION` property to the type in the Types page. Check first that the lab doesn't already record instrument locations in another property, to avoid a duplicate.
   - **Settings → Default Ancestors:** if Lab 205 has `INSTRUMENT` and `COMPONENT` base types, choose them as the default ancestors of Instrument and Component. Before, the type creator picked a type whose code equals the category automatically; without this step, new types start without an ancestor.
3. **Types:** for each type, set the **default collection**:
   - instrument types: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`;
   - component types: `/LAB205_EQUIPMENT/ILOG/COMPONENT_COLLECTION`;
   - logbook entry types: `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`.

   Otherwise users have to pick the collection each time they create an object or entry. Saving a type here also switches it to the new `category` key (see the rollback limitation above), registers it in the ELN menus, fixes its property order (so Name is shown first), and makes its properties visible in openBIS edit views. For logbook entry types with an icon at the start of their description, it also moves the icon to the `icon` metadata. The legacy `ILOG` / `ILOG_LOGBOOK` properties are shown in the type editor; leave them assigned.

   Types created by the old version may have the metadata `baseType = ILOG`, a parent type that doesn't exist. They work normally, but the type editor doesn't lock their base properties (Name, Description, Location), so take care not to remove them. Such a type can be given a real ancestor (e.g. `INSTRUMENT`) in its edit page; this locks the ancestor's properties from then on. Choose carefully: the ancestor can't be changed afterwards.

The existing entries in `LOGBOOK_COLLECTION` show up in the logbook without any setting, because they are of logbook entry types. Access stays as it is: users keep their openBIS roles on `/LAB205_EQUIPMENT`.

### Check

1. **As an admin:** create a test instrument with an image, a component, and a logbook entry; attach the component to the instrument and detach it again; then delete them.
2. **As a normal user:**
   - Types, Settings and Trashcan are not in the menu;
   - the logbook list shows the entries;
   - creating an entry works.

### Afterwards

The legacy `ILOG` / `ILOG_LOGBOOK` properties, the `collectionType` fallback and the other Lab 205 leftovers stay for now. They can be removed once Lab 205 runs stably on the new version (see [what is left](#5-what-is-left-to-do)).

---

## 4. Setting up iLog for a new lab

### Prerequisites

- **openBIS:** an instance that meets the [requirements](#2-what-an-openbis-instance-needs), in particular the ELN with the `ELN_PREVIEW` dataset type, and either no `LOCATION` property type or one of data type Object that accepts any object type.
- **iLog deployment:** the iLog maintainers add the instance to [`src/config/instances.ts`](../src/config/instances.ts) (label and hostname) and redeploy iLog.
- **An admin:** someone with the openBIS instance admin role.
- **Collections:** the lab decides where instruments, components and logbook entries should live. Create these collections in openBIS (ELN or admin UI) first.

### Setup by the admin

1. **Log in** to iLog with a Personal Access Token and choose the lab's instance.
2. **Types:** define what the lab wants to track, in one of two ways:
   - **Create types in iLog's Types page:** Instrument and Component types (which automatically get `LOCATION`) and Logbook entry types (with a color and optional icon). Give each type a **default collection**.
   - **Use existing openBIS types:** mark them in **Settings → Import Object Types** as Instrument or Component. iLog adds the `LOCATION` property to them if they don't have it. If the lab already records locations with another property, the type then has both (see [Admin features](#admin-features-settings-page)). Logbook entry types can only be created in iLog's Types page.
3. **Locations:** in Settings → Import Object Types, mark the types whose objects are places (e.g. rooms) as **Location**.
4. **Default ancestors (optional):** if the lab has base types that new types should build on, choose them in **Settings → Default Ancestors**. Creating a type of that category in the Types page then starts from the base type's properties.
5. **Access:** iLog doesn't manage access. In the openBIS admin UI, give the lab's users (preferably a user group) a role on the spaces or projects holding the collections: **User** to create and edit, **Observer** for read-only.

### For users

- **Log in:** create a Personal Access Token in openBIS, then log in to iLog with it and the lab's instance.
- **No access:** if entries or objects are missing or can't be created, an admin has to give access in openBIS (step 4 above).

---

## 5. What is left to do

### Next steps

1. **Lab 205 migration:** follow [section 3](#3-migrating-lab-205).
2. **Remove the Lab 205 leftovers**, only after the migration:
   - hiding the `ILOG` / `ILOG_LOGBOOK` properties;
   - the `collectionType` fallback (first save each Lab 205 type once in the new version, so they all have `category`);
   - reading the logbook type icon from the start of the description (once every logbook entry type has been saved, so the icon is only in the metadata);
   - the `IMAGES` dataset type handling in image display;
   - looking up a component's instrument by code when its `LOCATION` holds a code instead of a permId (once these values are fixed, see [Before the switch](#before-the-switch)).
3. **Dependencies and vulnerabilities**, in their own branch:
   - `npm audit` reports 35 vulnerabilities (6 critical), including `dompurify`, which is shipped in the app.
   - `npm audit fix` is currently blocked: `@tanstack/router-plugin` needs Vite 6+, and the project uses Vite 5. Upgrading means updating Vite together with `@vitejs/plugin-react-swc`, the router plugin and vitest.
   - npm also warns that the install scripts of `@swc/core` and `esbuild` are not covered by `allowScripts`. This should be handled so that a future npm version doesn't break `npm ci`.
4. **iLog as an openBIS plugin:** when served by openBIS (e.g. under `/openbis/webapp/ilog/`), use the shared `openbis` session cookie and skip the login page and instance dropdown.

### Possible improvements

- **The openBIS proxy accepts any hostname.** Caddy (and the Vite dev server) forward `/openbis`, `/datastore_server` and `/afs-server` requests to whatever hostname is in the `openbis-instance` cookie, without checking it against `instances.ts`. Restricting this to the known instances would be safer. Caddy verifies the instance's TLS certificate; only the Vite dev server skips the check (for local openBIS instances with self-signed certificates).
