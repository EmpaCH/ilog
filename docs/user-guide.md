# iLog user guide

> Work in progress: only "Setting up iLog for a new lab" is written. The other sections are an outline to be filled in.

iLog is a web app for keeping track of a lab's instruments, their components and a logbook of what happens to them. It stores everything in the lab's openBIS instance.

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
   - **Use existing openBIS types:** mark them in **Settings → Import Object Types** as Instrument or Component. iLog adds the `LOCATION` property to them if they don't have it. If the lab already records locations with another property, the type then has both (see [Admin features](instance-agnostic.md#admin-features-settings-page)). iLog doesn't add such types to the ELN menus: do that in the ELN settings, or save the type once in iLog's Types page, which registers it. Logbook entry types can only be created in iLog's Types page.
3. **Locations:** in Settings → Import Object Types, mark the types whose objects are places (e.g. rooms) as **Location**.
4. **Default ancestors (optional):** if the lab has base types that new types should build on, choose them in **Settings → Default Ancestors**. Creating a type of that category in the Types page then starts from the base type's properties.
5. **Access:** iLog doesn't manage access. In the openBIS admin UI, give the lab's users (preferably a user group) a role on the spaces or projects holding the collections: **User** to create and edit, **Observer** for read-only.

### For users

- **Log in:** create a Personal Access Token in openBIS, then log in to iLog with it and the lab's instance.
- **No access:** if entries or objects are missing or can't be created, an admin has to give access in openBIS (step 5 above).

---

## 2. Getting started

<!-- TODO -->
- What iLog is for, and how it relates to openBIS and the ELN
- Logging in: Personal Access Token, choosing the instance, staying logged in, logging out
- The main menu and what each page is for
- Who sees what: normal users and openBIS admins

## 3. Key concepts

<!-- TODO -->
- Categories: Instrument, Component, Logbook entry, Location
- Types, properties and property groups
- Ancestors: building types on other types
- Collections and default collections
- Components attached to instruments, and the `LOCATION` property

## 4. Instruments and components

<!-- TODO -->
- The object list: searching, filtering, columns
- Creating an object: category, type, collection, properties
- Viewing and editing an object; Reset
- Preview images and AFS file uploads (drag and drop, subfolders)
- Attaching components to an instrument and detaching them
- Setting a location
- Object properties that link to other objects
- The history of an object
- Deleting an object

## 5. Logbook

<!-- TODO -->
- The logbook list: types, colors and icons, filters
- Creating a logbook entry: type, collection, Valid From, linked object, parent entry
- Viewing and editing an entry
- Deleting an entry

## 6. Types (admins)

<!-- TODO -->
- The type list
- Creating a type: category, ancestor, code and prefix, default collection
- Properties: adding existing or new property types, data types, object properties (one, multiple or all types), vocabularies
- Property groups: adding, renaming, merging
- Logbook entry types: color and icon
- Editing a type, and how derived types follow it
- Giving an existing type an ancestor
- Deleting a type
- How types appear in the openBIS ELN

## 7. Settings (admins)

<!-- TODO -->
- Import Object Types: setting types as Instrument, Component or Location, removing them from iLog, warnings and errors
- Default Ancestors

## 8. Trashcan (admins)

<!-- TODO -->
- What ends up in the trashcan
- Restoring and permanently deleting

## 9. Troubleshooting and FAQ

<!-- TODO -->
- I can't log in
- Entries or objects are missing, or can't be created (access in openBIS)
- A type is missing from the ELN menus
- The location picker is empty
- Where to report problems
