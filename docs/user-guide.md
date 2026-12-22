# iLog user guide

iLog is a web app for keeping track of a lab's instruments, their components and a logbook of what happens to them. It stores everything in the lab's openBIS instance.

Sections 1, 6, 7 and 8 are for openBIS admins; the others are for everyone.

## 1. Setting up iLog for a new lab

### What an openBIS instance needs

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

### Prerequisites

- **openBIS:** a version 7 instance that meets the [requirements](#what-an-openbis-instance-needs) above.
- **iLog deployment:** the iLog maintainers add the instance to [`src/config/instances.ts`](../src/config/instances.ts) (label and hostname) and redeploy iLog.
- **An admin:** someone with the openBIS instance admin role.
- **Collections:** the lab decides where instruments, components and logbook entries should live. Create these collections in openBIS (ELN or admin UI) first.

### Setup by the admin

1. **Log in** to iLog with a Personal Access Token and choose the lab's instance.
2. **Types:** define what the lab wants to track, in one of two ways:
   - **Create types in iLog's Types page:** Instrument and Component types (which automatically get `LOCATION`) and Logbook entry types (with a color and optional icon). Give each type a **default collection**.
   - **Use existing openBIS types:** mark them in **Settings → Import Object Types** as Instrument or Component. iLog adds the `LOCATION` property to them if they don't have it. If the lab already records locations with another property, the type then has both (see [Settings](#7-settings-admins)). iLog doesn't add such types to the ELN menus: do that in the ELN settings, or save the type once in iLog's Types page, which registers it. Logbook entry types can only be created in iLog's Types page.
3. **Locations:** in Settings → Import Object Types, mark the types whose objects are places (e.g. rooms) as **Location**.
4. **Default ancestors (optional):** if the lab has base types that new types should build on, choose them in **Settings → Default Ancestors**. Creating a type of that category in the Types page then starts from the base type's properties.
5. **Access:** iLog doesn't manage access. In the openBIS admin UI, give the lab's users (preferably a user group) a role on the spaces or projects holding the collections: **User** to create and edit, **Observer** for read-only.

### For users

- **Log in:** create a Personal Access Token in openBIS, then log in to iLog with it and the lab's instance.
- **No access:** if entries or objects are missing or can't be created, an admin has to give access in openBIS (step 5 above).

---

## 2. Getting started

### iLog and openBIS

iLog has no database of its own: everything you see and enter in iLog is stored in the lab's openBIS instance, as openBIS objects. An instrument, a component or a logbook entry created in iLog is an object in openBIS, and also appears in the openBIS ELN. Who may see or change what is decided by your roles in openBIS.

### Logging in

1. In openBIS, create a **Personal Access Token**.
2. In iLog, choose your lab's openBIS instance in the dropdown, paste the token into **Personal Access Token**, and log in.

iLog remembers the login for up to 7 days, as long as the token is valid, so reloading the page or coming back later doesn't ask again. If you open a link to an iLog page while logged out, iLog takes you there after you log in.

To log out, press **Logout** at the top right, next to your name, and confirm.

### The main menu

| Page | What it is for | Who sees it |
|---|---|---|
| **Objects** | The lab's instruments and components | Everyone |
| **Types** | The kinds of instruments, components and logbook entries, and their properties | openBIS admins |
| **Logbook** | The logbook entries | Everyone |
| **Trashcan** | Deleted objects and entries, to restore or delete for good | openBIS admins |
| **Settings** | Which openBIS types iLog uses, and default ancestors | openBIS admins |

Types, Trashcan and Settings are only shown to openBIS instance admins (directly or through a user group). Other users couldn't use them anyway.

### Lists

The object, type and logbook lists work the same way:
- **Search** by name in the search field.
- **Filters** opens a filter for each column: type a value or pick one from the list. **Clear Filters** removes all filters and the search.
- The count below the list shows how many items match, e.g. "3 of 42 items", or "Total 42 items" without a search or filter.
- Choose how many **rows per page** to show, and page through the list at the bottom.
- The buttons at the end of a row open, edit or delete the item; the object list also has buttons for the object's logbook and history.
- **Add New** creates a new item.

While a list is loading, a spinner is shown; if it can't be loaded, an error says so.

## 3. Key concepts

### Categories

Every type iLog uses has one of three **categories**:
- **Instrument:** a device in the lab, such as a laser or a microscope.
- **Component:** a part that can be attached to an instrument, such as a lens or a pump.
- **Logbook entry:** something that happened, such as a bakeout, a repair or a calibration.

A fourth role, **Location**, marks the types whose objects are places, such as rooms. iLog doesn't create or edit locations: they are the lab's own objects in openBIS, and iLog only offers them as the location of instruments and components.

openBIS types without a category are not used by iLog: their objects don't appear in iLog.

### Types, properties and property groups

A **type** describes one kind of instrument, component or logbook entry, e.g. `LASER` or `BAKEOUT`. It says which **properties** its objects have: Name, Description, Location, a serial number, a temperature, and so on. Each property has a data type (text, number, date, a choice from a vocabulary, a link to other objects, …). Properties are arranged in **property groups**, which are shown as sections of the form.

Every instrument and component type has Name, Description and Location; every logbook entry type has Name, Description and Valid From.

### Ancestors

A type can be built on another type, its **ancestor**. It then has all the ancestor's properties, plus its own. For example, `LASER.FIBER` can be built on `LASER`. When a property is added to a type, all types built on it get it too. An admin can choose a **default ancestor** for each category, which is preselected when a new type of that category is created.

### Collections

Every object and logbook entry is stored in an openBIS **collection**, which also decides who has access to it. When you create an object or entry, you choose its collection. Each type can have a **default collection**, which is filled in for you; you can still choose another one.

### Locations and attached components

The **Location** property records where an instrument or component is:
- an **instrument's** location is a place, e.g. a room;
- a **component** is either **attached to an instrument**, and then its location is that instrument, or not attached, and then its location is a place where it is kept.

Components are attached on the instrument's page (see [Attaching components](#attaching-components-to-an-instrument)), not on the component's.

## 4. Instruments and components

### The object list

**Objects** lists all instruments and components, with their preview image, name, type, category (Instrument or Component) and location. A component attached to an instrument shows the instrument as its location.

The buttons at the end of each row:
- **Logbook:** opens the logbook filtered to this object's entries;
- **History:** the object's history;
- **Edit:** opens the object in edit mode;
- **Delete:** see [Deleting an object](#deleting-an-object).

### Creating an object

1. In **Objects**, press **Add New**.
2. Choose the category: **Instrument** or **Component**.
3. Choose the **Type** (type to search; the list is sorted alphabetically).
4. Check the **Collection**. The type's default collection is filled in; collections are shown as "Name (identifier)".
5. Fill in the properties.
6. Optionally add a **preview image** and **AFS files** (see [Images and files](#images-and-files)).
7. Press **Create**. iLog goes back to the list.

**Clear** empties the form.

Switching type or category while creating:
- switching to another type keeps the values entered for properties the new type also has, and drops the others;
- switching between Instrument and Component clears the type and the collection, so a type of the new category has to be picked;
- switching type fills in the new type's default collection. If it has none, a collection filled in from the previous type is cleared, and a collection you chose yourself is kept.

### Viewing and editing an object

Open an object from the list to see it. Press **Edit** to change it, then:
- **Update** saves the changes and goes back to the view page;
- **Cancel** (or **Reset**, if you opened it with the Edit button in the list) puts the form back to its saved state, including files queued for upload or deletion;
- **Back** returns to the list.

The category and type of an existing object can't be changed.

Properties that link to other objects show them as links to their pages. While creating or editing, these links open in a new tab, so your unsaved input is kept.

### Images and files

- **Preview image:** click the image area or drop an image on it. The preview is shown on the object's page and in the object list.
- **AFS files:** press **Add files** or **Add folder**, or drop files or folders on them. Folders are uploaded with their subfolders. To choose where new files go, enter a target folder path (e.g. `reports/2024`; empty for the top folder) or press **Add here** on a folder. Files are uploaded when the object is saved; until then they are listed under "Queued for upload".

### Attaching components to an instrument

An instrument type can have properties that list components. To attach components:
1. Open the instrument and press **Edit** (or create a new instrument).
2. In the component list, select the components to attach. The list shows first the selected components (when editing, those already attached), then the components available to attach, then the components attached to another instrument. Each part is sorted by the column you choose. A component you select moves to the top.
3. Press **Update** (or **Create**).

Saving sets the location of the selected components to the instrument. A component attached to another instrument can't be selected: it is shown with that instrument's name and a link to it. Detach it there first.

To **detach** a component, unselect it on the instrument and save. Its location is cleared, so it can be given a place again on its own page.

In view mode, the list shows only the attached components.

### Setting a location

- **Instrument:** choose the place in its **Location** field. The field offers the objects of the Location types.
- **Component not attached to an instrument:** choose the place where it is kept in its **Location** field.
- **Component attached to an instrument:** its Location field shows the instrument, read-only, with a link to it. To change it, detach the component on the instrument.

If the location picker is empty, no type has been marked as Location yet (see [Settings](#7-settings-admins)).

### The history of an object

The **History** button in the object list shows every saved version of the object: for each change, the values before and after it. A property that was cleared shows as empty.

### Deleting an object

Press **Delete** in the object list and enter a reason. The object goes to the trashcan, from where an admin can restore it (see [Trashcan](#8-trashcan-admins)).

A component attached to an instrument can't be deleted: detach it first.

## 5. Logbook

### The logbook list

**Logbook** lists all logbook entries, with their name, type, parent object, parent entry, Valid From date and the person responsible (who created the entry). Logbook entry types are shown with their icon and color, e.g. `🔥 Bakeout`.

To see the entries of one instrument or component, use the **Logbook** button of its row in the object list, or filter by **Parent Object**.

### Creating a logbook entry

1. In **Logbook**, press **Add New**.
2. Choose the **Type**.
3. Check the **Collection**. The type's default collection is filled in.
4. **Valid From:** when what you're recording happened. Without the box ticked, it is the time the entry is created. To enter another time, tick the box, then pick the date and time (**Now** sets the current time). Valid From can't be changed after the entry is created.
5. **Parent Object:** the instrument or component the entry is about.
6. **Parent Logbook Entry** (optional): an earlier entry of the same parent object that this one follows up on, e.g. the repair after a failure. Only entries of the chosen parent object are offered.
7. Fill in the properties, and press **Create**. iLog goes back to the list.

As for objects, switching type keeps the values of properties the new type also has, and fills in the new type's default collection.

### Viewing and editing an entry

Open an entry from the list to see it, and press **Edit** to change it. As for objects, **Update** saves and goes back to the view page, and **Cancel** or **Reset** puts the form back to its saved state. The parent object and the parent entry link to their pages; while creating or editing, the links open in a new tab.

### Deleting an entry

Press **Delete** in the logbook list. The entry goes to the trashcan. An entry that other entries have as their parent entry can't be deleted.

## 6. Types (admins)

### The type list

**Types** lists the instrument, component and logbook entry types, with their name, prefix and category.

### Creating a type

1. In **Types**, press **Add New**.
2. Choose the category: **Instrument**, **Component** or **Logbook entry**.
3. **Does it have an ancestor?** Choose a type to build on, or leave it empty. The category's default ancestor, if any, is preselected. Choosing an ancestor:
   - adds its properties to the new type;
   - prefills the **Code** with the ancestor's code and a dot (e.g. `LASER.`), to be completed;
   - fills in its default collection, unless you chose one.

   Without an ancestor, the type starts with the base properties of its category.
4. **Code:** the type's unique code, e.g. `LASER.FIBER`. It can't be changed later. If you enter the code of an existing type, iLog offers to open that type instead.
5. **Prefix** (optional): the start of the codes openBIS generates for the type's objects. If left empty, the first 4 characters of the code after its last dot are used (`LASER.FIBER` gets `FIBE`).
6. **Description** and **Default collection**.
7. For logbook entry types: an **Icon** (e.g. 🔥) and a **Color**, which the logbook shows.
8. Add properties and property groups (see below), and press **Create**.

### Properties

Each property group has a **+** button to add a property. In **Add Property to …**, either:
- **pick an existing property type** and press **Add Existing**. Property types not used by any type are listed first, then those used by other types, with how many types use them; or
- **type a new code** and press **Create New**, then set the new property's details:
  - **Code**, **Label** (shown in the form) and **Description**;
  - **data type**, and **Multivalued** for a property that can hold several values;
  - for a controlled vocabulary: the **Vocabulary ID**;
  - for an object property: which objects it accepts: one object type, **All** types, or **Multiple** selected types ("Restrict to these object types");
  - for a text property: the **Widget**.

Properties are shown in the order of the type editor, also in openBIS.

### Property groups

- **+ Add Group** adds a group; click a group's name to rename it, and press Enter to finish.
- A group can be renamed to the name of another group; the two are merged when the type is saved. Names that differ only in case or spacing count as the same.
- **Delete Group** removes an empty group. A group that still has properties, or comes from the ancestor, shows **Locked Group** instead and can't be deleted. Properties that come from the ancestor are edited in the ancestor.

### Editing a type

Open a type from the list and press **Edit**. Saving a type:
- adds its properties to all types built on it that lack them. Properties removed from a type are not removed from the types built on it, since their objects may hold values;
- registers it in the openBIS ELN menus, if it isn't already;
- shows its properties in openBIS edit views, and in the order of the type editor.

A type without an ancestor can be given one in its edit page. It keeps its own properties, gets the ancestor's properties it lacks, and takes over the ancestor's default collection if it has none. Its code is not changed. Choose carefully: once saved, the ancestor can't be changed or removed. Types built on the type itself are not offered.

### Deleting a type

Press **Delete** in the type list. A type that other types are built on can't be deleted. Deleting a type also removes it from the ELN menus.

### Types in the openBIS ELN

Types created or saved in iLog's Types page are added to the ELN menus, so their objects can also be created in the ELN. An existing ELN configuration of a type is never changed. Types set as Instrument or Component in Settings are not added: add them in the ELN settings, or save them once in the Types page.

## 7. Settings (admins)

### Import Object Types

Lists the lab's openBIS object types, with what iLog uses them as in **Imported as**: Instrument, Component, Location, or nothing. Select types and:
- **set them as Instrument or Component**, to use existing openBIS types in iLog. iLog adds the Location property to them if they don't have it. If the lab already records where things are with another property (e.g. `ROOM` or `STORAGE`), the type then has both, and iLog only uses Location;
- **set them as Location**, for types whose objects are places;
- **remove them from iLog**. Nothing is deleted: the type and its objects stay in openBIS, but no longer appear in iLog.

Logbook entry types are not listed here: they are created and managed in the Types page.

Warnings and errors on this page:
- **Types without Location:** lists Instrument and Component types that lack the Location property. Their components can't be attached, and their location can't be recorded. To fix a type, remove it from iLog and set it again as Instrument or Component, or add the Location property in the Types page.
- **An error about the `LOCATION` property type:** the instance's `LOCATION` property type can't be used by iLog (see [What an openBIS instance needs](#what-an-openbis-instance-needs)). Types can't be set as Instrument or Component until this is resolved in openBIS.
- Errors from setting a type are shown on the page. When several types are selected, the others are still set.

After a change, the object list, the logbook and the type lists update without reloading the page.

### Default Ancestors

For each category (Instrument, Component, Logbook entry), choose a type of that category as **default ancestor**. When a new type of that category is created in the Types page, it is preselected as ancestor, so the new type starts with its properties; it can still be changed or removed. Removing the type from iLog, or giving it another category, clears the choice.

## 8. Trashcan (admins)

Deleted objects and logbook entries go to the openBIS trashcan, which this page shows, with each item's name, kind, type and the reason given when it was deleted. Items deleted elsewhere in openBIS, e.g. in the ELN, are listed too.

- **Restore** puts an item back where it was.
- **Permanently delete** deletes it for good. This can't be undone.

Both work on one item, with the buttons in its row, or on all selected items, with the buttons above the list.

## 9. Troubleshooting and FAQ

**I can't log in.**
Check that you chose the right instance, and that the Personal Access Token is valid and not expired: create a new one in openBIS if needed. If your instance isn't in the dropdown, ask the iLog maintainers to add it.

**Objects or entries are missing, or I can't create or change them.**
Access is managed in openBIS. Ask an admin to give you a role on the space or project of the collection: User to create and change, Observer to read. Also check the filters and search of the list.

**A whole type, or all objects of a type, is missing.**
iLog only shows types that have a category. An admin can set the type as Instrument or Component in Settings → Import Object Types; logbook entry types are managed in the Types page.

**A type is missing from the ELN menus.**
Save it once in iLog's Types page, or add it in the ELN settings.

**The location picker is empty.**
No type is marked as Location yet. An admin marks the place types (e.g. `ROOM`) as Location in Settings → Import Object Types.

**I can't attach a component.**
It may be attached to another instrument: detach it there first. A component whose type lacks the Location property can't be attached either: Settings → Import Object Types lists such types, and an admin can fix them.

**I can't delete a component.**
It is attached to an instrument: detach it first.

**I can't delete a logbook entry.**
Other entries have it as their parent entry. Change or delete those first.

**An old bookmark doesn't open the object.**
Object pages used to be addressed by the object's code (`objectcode=` in the address); they now use its permId (`permid=`). Open the object from the list and bookmark it again.

**Where do I report problems?**
To the iLog maintainers.
