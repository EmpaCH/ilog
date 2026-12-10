# iLog on any openBIS instance

Until now iLog only worked with the Lab 205 setup in openBIS: fixed space, project and collection codes, and a one-time "Initialize Workspace" step. With the changes in the `refactor/instance-agnostic` branch (together with the login and build fixes already merged to `master`), iLog works on any openBIS instance with the ELN installed. Everything instance-specific is now configured by an openBIS admin inside iLog.

## 1. What changed

### Where things are stored

| | Before | Now |
|---|---|---|
| Logbook entries | Fixed collection `LOGBOOK_COLLECTION` (in `/LAB205_EQUIPMENT/ILOG`); entries recognised by the `ILOG_LOGBOOK` property | Any collection, like instruments and components (see the next row). Entries are recognised by their type: every object of a logbook entry type is listed in the logbook, whatever collection it is in. |
| Instruments, components and logbook entries | Fixed `INSTRUMENT_COLLECTION` / `COMPONENT_COLLECTION` / `LOGBOOK_COLLECTION` | Any collection. When creating an object or a logbook entry, the user picks the collection. Each type can have a **default collection** (type metadata `defaultCollection`), which is filled in automatically. |
| Type category (Instrument / Component / Logbook entry) | Type metadata `collectionType = INSTRUMENT_COLLECTION` etc. | Type metadata `category = INSTRUMENT \| COMPONENT \| LOGBOOK_ENTRY`. The old `collectionType` key is still read, and it is replaced by `category` when the type is saved in iLog. |
| Locations | Only objects of the hardcoded type `ROOM` | Any type marked as **Location** in Settings. The list of Location types is stored on the `LOCATION` property type itself, in its `object_subtypes` metadata (the same list as a property set to "Multiple" object types), not as a category on each type. The location picker lists objects of those types; a component's location can also be the instrument it is attached to. |
| The `LOCATION` property | Only on component types | On instrument and component types. The `LOCATION` property type is created the first time it is needed: when the first instrument or component type is created, or when a type is first set as Location. Setting an existing type as Instrument or Component in Settings adds `LOCATION` to it if it doesn't have it. |
| Logbook entry type look | Shown by their description, in their color (metadata `color`) | Logbook entry types have a color (metadata `color`) and an optional icon (metadata `icon`). They are shown as icon + code (e.g. `🔥 BAKEOUT`) in the type list, the log type dropdown and the log entry list. Other types are shown by their code. An icon at the start of the description (saved by earlier versions of this branch) is still read, and it moves to the metadata when the type is saved in iLog. |
| Property order of types | Every property in a section was saved with the same ordinal, so openBIS showed them in an arbitrary order (e.g. Name not first) | Each property gets its own ordinal in the order of the type creator, and iLog sorts by it when loading a type. Existing types keep the old ordinals until they are saved in iLog. |

### Admin features (Settings page)

The **Settings** page (previously "Import") is only visible to openBIS instance admins, directly or through a user group.


- **Import Object Types**
  - Marks existing openBIS types as Instrument, Component or Location, or removes them from iLog. The "Imported as" column shows Location for the types in the `LOCATION` property's list.
  - Setting a type as Instrument or Component adds the `LOCATION` property to it if missing. **This can create a duplicate:** if the lab already records where things are with another property (e.g. `ROOM`, `STORAGE` or the ELN storage properties), the type then has both, and iLog only uses `LOCATION`.
  - A warning lists Component types that lack the `LOCATION` property. Without it, components can't be added to an instrument.

### Other changes

- **Admin-only areas:** the Types, Settings and Trashcan pages are hidden from users who are not openBIS admins (they couldn't use them anyway).
- **ELN integration:** types created or updated in iLog are registered in the ELN settings (`sampleTypeDefinitionsExtension`), so they appear in the ELN menus. Existing ELN configuration of a type is never overwritten. Deleting a type removes its entry.
- **Object pages are opened by permId:** object and history page addresses use `permid=…` instead of `objectcode=…`, because codes are only unique within a space or collection. Old bookmarks with `objectcode=` no longer open the object.
- **Logbook list:** a spinner is shown while loading, and an error is shown when the entries can't be loaded, instead of an empty table.
- **Type lists:** all type lists refresh after creating, changing or deleting a type.
- **Derived types follow their parent:** saving a type in the Types page adds the properties it has to all types derived from it (children, grandchildren, …) that lack them. Before, derived types only got a copy of the parent's properties when they were created. Properties removed from a parent are not removed from derived types, since their objects may hold values. Existing derived types that already lack some of their parent's properties are fixed the next time the parent is saved.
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
- **Unit tests:** the old tests needed a local openBIS and no longer loaded. They were replaced by 52 unit tests with a fake openBIS. The tests cover type categories, the Location types list, the object history, derived types, attaching components to instruments, the login session handling, file uploads and type ancestors, and run with `npx vitest run`.
- **CI:** a `test` stage runs the tests before the image is built. A failing test stops the build.

---

## 2. What an openBIS instance needs

- **The openBIS ELN** must be installed. iLog stores its settings in `/ELN_SETTINGS/GENERAL_ELN_SETTINGS`, and uses the ELN's `COLLECTION` collection type and `ELN_PREVIEW` dataset type (for object images).
- **An openBIS instance admin** must do the setup in iLog's Settings.
- **The instance must be listed in iLog's login dropdown.** The list is [`src/config/instances.ts`](../src/config/instances.ts), so adding an instance means changing the code and redeploying iLog.
- **Users log in with a Personal Access Token** from openBIS.

---

## 3. Migrating Lab 205

Lab 205's data stays where it is: nothing is moved or deleted. The existing Instrument, Component and Logbook entry types are recognised automatically through their old `collectionType` key. The migration is mainly about telling iLog where things are.

### Before the switch

1. **Note the current numbers** in the old iLog version (or in openBIS):
   - logbook entries in `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`;
   - instruments and components in their collections.
2. **Check that the `ELN_PREVIEW` dataset type exists** (openBIS admin UI → Types → Dataset Types). Otherwise image uploads fail.
3. **Agree on a switch date.** All users switch at once: once the new version is deployed, the old one is gone.
4. **Rollback limitation:** as soon as an admin saves a type in the new version (in the Types page), the type's old `collectionType` key is replaced by `category`, and the old iLog version no longer recognises that type. If a rollback might be needed, avoid editing types until the new version has been confirmed to work.

### Right after deployment (an admin, in iLog)

1. **Settings → Import Object Types:**
   - Check that the instrument and component types show the right iLog type.
   - Mark `ROOM` (and any other place types) as **Location**. Before, `ROOM` was hardcoded. Without this step, the location picker is empty. This writes the list of Location types into the metadata of Lab 205's existing `LOCATION` property type; the property and its values on existing components are not changed.
   - Check that no warning about a missing `LOCATION` is shown.
   - Instrument types now also have `LOCATION`. Lab 205's instrument types don't have it yet. To add it, remove each instrument type in Settings → Import Object Types and set it as Instrument again (this only changes the type's metadata, not its objects), or add the `LOCATION` property to the type in the Types page. Check first that the lab doesn't already record instrument locations in another property, to avoid a duplicate.
2. **Types:** for each type, set the **default collection**:
   - instrument types: `/LAB205_EQUIPMENT/ILOG/INSTRUMENT_COLLECTION`;
   - component types: `/LAB205_EQUIPMENT/ILOG/COMPONENT_COLLECTION`;
   - logbook entry types: `/LAB205_EQUIPMENT/ILOG/LOGBOOK_COLLECTION`.

   Otherwise users have to pick the collection each time they create an object or entry. Saving a type here also switches it to the new `category` key (see the rollback limitation above), registers it in the ELN menus, and fixes its property order (so Name is shown first). For logbook entry types with an icon at the start of their description, it also moves the icon to the `icon` metadata.

The existing entries in `LOGBOOK_COLLECTION` show up in the logbook without any setting, because they are of logbook entry types. Access stays as it is: users keep their openBIS roles on `/LAB205_EQUIPMENT`.

### Check

1. **Compare the numbers** of logbook entries, instruments and components with the ones you noted.
2. **As an admin:** create a test instrument with an image, a component, and a logbook entry; then delete them again.
3. **As a normal user:**
   - Types, Settings and Trashcan are not in the menu;
   - the logbook list shows the entries;
   - creating an entry works.

### Afterwards

The legacy `ILOG` / `ILOG_LOGBOOK` properties and the `collectionType` fallback stay for now. They can be removed once Lab 205 runs stably on the new version (see [what is left](#5-what-is-left-to-do)).

---

## 4. Setting up iLog for a new lab

### Prerequisites

- **openBIS:** an instance with the ELN installed, and the `ELN_PREVIEW` dataset type present.
- **iLog deployment:** the iLog maintainers add the instance to [`src/config/instances.ts`](../src/config/instances.ts) (label and hostname) and redeploy iLog.
- **An admin:** someone with the openBIS instance admin role.
- **Collections:** the lab decides where instruments, components and logbook entries should live. Create these collections in openBIS (ELN or admin UI) first.

### Setup by the admin

1. **Log in** to iLog with a Personal Access Token and choose the lab's instance.
2. **Types:** define what the lab wants to track, in one of two ways:
   - **Create types in iLog's Types page:** Instrument and Component types (which automatically get `LOCATION`) and Logbook entry types (with a color and optional icon). Give each type a **default collection**.
   - **Use existing openBIS types:** mark them in **Settings → Import Object Types** as Instrument or Component. iLog adds the `LOCATION` property to them if they don't have it. If the lab already records locations with another property, the type then has both (see [Admin features](#admin-features-settings-page)). Logbook entry types can only be created in iLog's Types page.
3. **Locations:** in Settings → Import Object Types, mark the types whose objects are places (e.g. rooms) as **Location**.
4. **Access:** iLog doesn't manage access. In the openBIS admin UI, give the lab's users (preferably a user group) a role on the spaces or projects holding the collections: **User** to create and edit, **Observer** for read-only.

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
   - the `IMAGES` dataset type handling in image display.
3. **Dependencies and vulnerabilities**, in their own branch:
   - `npm audit` reports 35 vulnerabilities (6 critical), including `dompurify`, which is shipped in the app.
   - `npm audit fix` is currently blocked: `@tanstack/router-plugin` needs Vite 6+, and the project uses Vite 5. Upgrading means updating Vite together with `@vitejs/plugin-react-swc`, the router plugin and vitest.
   - npm also warns that the install scripts of `@swc/core` and `esbuild` are not covered by `allowScripts`. This should be handled so that a future npm version doesn't break `npm ci`.
4. **iLog as an openBIS plugin:** when served by openBIS (e.g. under `/openbis/webapp/ilog/`), use the shared `openbis` session cookie and skip the login page and instance dropdown.

### Possible improvements

- **The openBIS proxy accepts any hostname.** Caddy (and the Vite dev server) forward `/openbis`, `/datastore_server` and `/afs-server` requests to whatever hostname is in the `openbis-instance` cookie, without checking it against `instances.ts`, and with TLS verification turned off. Restricting this to the known instances would be safer.
