import React, { useReducer, useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Autocomplete,
  AutocompleteItem,
  Button,
  Input,
  Textarea,
  Divider,
  RadioGroup,
  Radio,
} from "@heroui/react";
import {
  EMPTY_TYPE_DEFINITION,
  getCategorySchema,
  iLogGeneralInfoGroup,
} from "../../apis/shared/common";
import {
  componentCategory,
  getDefaultAncestor,
  instrumentCategory,
  logbookEntryCategory,
} from "../../apis/shared/category";
import {
  PropertyTypesSchema,
  ObjectTypeDefinition,
  convertOpenBISSampleTypeToObjectTypeDefinition,
  findAncestors,
  checkValidSubType,
  findDescendants,
  hasExistingAncestor,
  mergeGroupsByName,
  switchAncestorProperties,
  prefillCodeForAncestor,
  inheritDefaultCollection,
} from "../../apis/type/commonType";
import { LocalPrimitivePropertyType, OBJECT_SUBTYPES_KEY } from "../../apis/propertyType/commonPropertyType";
import { useGetPropertyTypes } from "../../apis/propertyType/useGetPropertyTypes";
import { typeCreatorReducer } from "./TypeActions";
import { GroupedPropertyEditors } from "./GroupedPropertyEditors";
import { GroupedPropertyEditorsEvents } from "./GroupedPropertyEditors";
import { useCreateObjectType } from "../../apis/type/useCreateObjectType";
import { useUpdateObjectType } from "../../apis/type/useUpdateObjectType";
import { useGetIlogObjectTypes } from "../../apis/type/useGetIlogObjectTypes";
import openbis from "@openbis/openbis.esm";
import "../../index.css";
import { TypeInheritanceChain } from "./TypeInheritanceChain";
import { MessageModal } from "../shared/messageModal";
import { CollectionSelect } from "../shared/CollectionSelect";
import {
  typeCreatorLocalReducer,
  EMPTY_TYPE_CREATOR_LOCAL_DEFINITION,
} from "./TypeLocalActions";

// define whether this will be a Type Creator or Editor component
const creatorModes = ["create", "edit", "view"] as const;
type CreatorMode = (typeof creatorModes)[number];
interface TypeCreatorProps {
  mode: CreatorMode;
  objectTypeCode: string;
}

export const ObjectTypeCreator: React.FC<TypeCreatorProps> = ({
  mode,
  objectTypeCode,
}) => {
  const typeCreation = useCreateObjectType();
  const typeUpdate = useUpdateObjectType();
  const allPropertyTypesResult = useGetPropertyTypes();
  const allObjectTypesResult = useGetIlogObjectTypes();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(typeCreatorReducer, {
    schema: EMPTY_TYPE_DEFINITION,
  });
  const [localState, localDispatch] = useReducer(typeCreatorLocalReducer,
    EMPTY_TYPE_CREATOR_LOCAL_DEFINITION,
  );

  const [initial, setInitial] = useState(true);
  const [objectBaseType, setObjectBaseType] = useState(EMPTY_TYPE_DEFINITION);
  const [isEditMode, setIsEditMode] = useState(mode === "edit" || mode === "create");
  const [savedSchema, setSavedSchema] = useState<any>(null);

  const getLockedPropertiesSource = () => {
    if ((mode === "edit" || (mode === "view" && isEditMode)) && (!state.schema.baseType || state.schema.baseType === "")) {
      // In edit mode (or view mode with edit enabled) with no parent - lock the base properties of the category
      return { propertyTypes: getCategorySchema(state.schema.category) };
    }
    
    if (mode === "create" && (!objectBaseType.code || objectBaseType === EMPTY_TYPE_DEFINITION)) {
      // In create mode with no parent selected - lock the base properties of the category.
      // If no category is selected yet, nothing is locked.
      return { propertyTypes: getCategorySchema(state.schema.category) };
    }
    
    return objectBaseType;
  };

  const lockedPropertiesSource = getLockedPropertiesSource();
  const lockedPropertyCodes = useMemo(() => {
    return Object.entries(lockedPropertiesSource.propertyTypes)
      .flatMap(([_, assignment]) => assignment.map((el: any) => el.code));
  }, [lockedPropertiesSource, state.schema.category, objectBaseType]);

  const lockedGroups = [...new Set([
    ...Object.keys(lockedPropertiesSource.propertyTypes), 
    "Components", 
    iLogGeneralInfoGroup
  ])];

  const objectTypes = allObjectTypesResult.isSuccess
    ? allObjectTypesResult.data.map((type) =>
        convertOpenBISSampleTypeToObjectTypeDefinition(type)
      )
    : [];

  const filterObjectTypesByCollection = (collection: string) => {
    // This function is kept for the radio button onChange handler
    // The actual filtering is now done by getCurrentFilteredTypes()
  };

  // The type as saved, when editing or viewing one
  const savedType = mode === "create"
    ? undefined
    : objectTypes.find((type) => type.code.toUpperCase() === objectTypeCode.toUpperCase());
  // An existing type can get an ancestor once; after that it can't be changed or removed
  const isAncestorLocked = savedType !== undefined && hasExistingAncestor(
    savedType.baseType,
    objectTypes.map((type) => type.code)
  );
  // Types derived from the edited type can't become its ancestor: that would make a cycle
  const descendantCodes = useMemo(
    () => (savedType ? findDescendants(savedType.code, objectTypes) : new Set<string>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [savedType?.code, allObjectTypesResult.data]
  );

  // Get the current filtered types based on the selected collection type
  const getCurrentFilteredTypes = () => {
    if (!state.schema.category) return [];
    return objectTypes.filter((oj) => {
      const matchesCollection = oj.category && oj.category === state.schema.category;
      const isNotCurrentType = mode === "create" || oj.code !== state.schema.code;
      return matchesCollection && isNotCurrentType && !descendantCodes.has(oj.code.toUpperCase());
    });
  };

  // When editing a type without an ancestor, after one is chosen: keep the type's own properties
  // and add the ancestor's, instead of replacing them as for a new type
  const selectAncestorOfExistingType = (newAncestor: ObjectTypeDefinition | undefined) => {
    const previousAncestor = objectTypes.find((type) => type.code === state.schema.baseType);
    const savedCodes = new Set(
      Object.values(savedType?.propertyTypes ?? {}).flat().map((property) => property.code)
    );
    const propertyTypes = switchAncestorProperties(
      state.schema.propertyTypes as PropertyTypesSchema,
      savedCodes,
      previousAncestor?.propertyTypes as PropertyTypesSchema | undefined,
      newAncestor?.propertyTypes as PropertyTypesSchema | undefined,
    );
    setObjectBaseType(newAncestor ?? EMPTY_TYPE_DEFINITION);
    dispatch({
      type: "SET_ANCESTOR",
      // Clearing the choice goes back to the saved value (a missing ancestor is kept as it is)
      payload: { baseType: newAncestor?.code ?? savedType?.baseType ?? "", propertyTypes },
    });
  };

  // Initialize component from query data
  if (
    allPropertyTypesResult.status == "success" &&
    allObjectTypesResult.status == "success" &&
    initial
  ) {
    // Set the object type template
    const openbisSampleType = allObjectTypesResult.data?.find((it) => {
      return it.getCode().toUpperCase() === objectTypeCode.toUpperCase();
    }) as openbis.SampleType;
    const objectTypeTemplate: ObjectTypeDefinition = openbisSampleType
      ? convertOpenBISSampleTypeToObjectTypeDefinition(openbisSampleType)
      : EMPTY_TYPE_DEFINITION;

    dispatch({
      type: "SET_OBJECT_TYPE_TEMPLATE",
      payload: { objecttypetemplate: objectTypeTemplate },
    });

    // Set the property types
    const resolvedTypes = Object.keys(objectTypeTemplate.propertyTypes).map(
      (group) => {
        const propertyTypesGroup = objectTypeTemplate.propertyTypes[group];
        return [
          group,
          propertyTypesGroup.map((propertyType: any) => {
            const apiPropertyType = allPropertyTypesResult.data.find(
              (it) => it.code === propertyType.code
            );

            if (!apiPropertyType) {
              return propertyType;
            }

            const mergedPropertyType: any = {
              ...apiPropertyType,
              multivalued: propertyType.multivalued !== undefined ? Boolean(propertyType.multivalued) : Boolean(apiPropertyType.multivalued),
              description: propertyType.description || apiPropertyType.description,
              label: propertyType.label || apiPropertyType.label,
              // Only include typeId if it's a number
              ...(typeof (apiPropertyType as any).typeId === "number"
                ? { typeId: (apiPropertyType as any).typeId }
                : {}),
            };

            if ((propertyType as any).vocabulary || (apiPropertyType as any).vocabulary) {
              mergedPropertyType.vocabulary = (propertyType as any).vocabulary || (apiPropertyType as any).vocabulary;
            }

            if ((propertyType as any).sampleType || (apiPropertyType as any).sampleType) {
              mergedPropertyType.sampleType = (propertyType as any).sampleType || (apiPropertyType as any).sampleType;
            }

            return mergedPropertyType;
          }),
        ];
      }
    );

    dispatch({
      type: "SET_ALL_PROPERTYTYPES",
      payload: {
        schema: Object.fromEntries(resolvedTypes) as PropertyTypesSchema,
      },
    });

    // In edit or view mode, if the type has a parent, set objectBaseType to the parent
    if ((mode === "edit" || mode === "view") && objectTypeTemplate.baseType) {
      const parentType = objectTypes.find(type => type.code === objectTypeTemplate.baseType);
      if (parentType) {
        setObjectBaseType(parentType);
      }
    }

    if (objectTypeTemplate.category) {
      filterObjectTypesByCollection(objectTypeTemplate.category);
    }
    setInitial(false);
  }

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Prevent form submission in view mode
    if (mode === "view" && !isEditMode) {
      return;
    }
    // Validate group names before proceeding
    if (hasNumericOnlyGroup) {
      handleMessage(
        `Group name must contain at least one letter. Invalid groups: ${numericOnlyGroups.join(", ")}`,
        false,
        true
      );
      return;
    }
    // Object properties set to "Multiple" object types need at least one type selected
    const missingObjectTypes = Object.values(state.schema.propertyTypes)
      .flat()
      .filter((property) =>
        property.type === "local" &&
        property.dataType === "OBJECT" &&
        property.metadata?.[OBJECT_SUBTYPES_KEY] === ""
      )
      .map((property) => property.code || "(new property)");
    if (missingObjectTypes.length > 0) {
      handleMessage(
        `Select at least one object type for: ${missingObjectTypes.join(", ")}`,
        false,
        true
      );
      return;
    }
    localDispatch({ type: "SET_LOADING", payload: true });

    const ancestors = findAncestors(state.schema, objectTypes);
    const ancestorType = objectTypes.find((type) => type.code === ancestors[0]);
    if (ancestorType) {
      const isValidSubtype = checkValidSubType(ancestorType, state.schema);
      if (!isValidSubtype) {
        handleMessage(`The base type is not a valid subtype of ${ancestorType?.code}.`, false, true);
        localDispatch({ type: "SET_LOADING", payload: false });
        return;
      }
    }

    // Clean schema: merge the groups of the same name and remove typeId if not a number from all properties
    const cleanSchema = {
      ...state.schema,
      propertyTypes: Object.fromEntries(
        Object.entries(mergeGroupsByName(state.schema.propertyTypes as PropertyTypesSchema)).map(([group, props]) => [
          group,
          props.map((prop: any) => {
            // Create a clean copy without typeId if it's not a number
            const cleanProp = { ...prop };
            if (typeof (cleanProp as any).typeId !== "number") {
              delete (cleanProp as any).typeId;
            }
            return cleanProp;
          }),
        ])
      ),
    };

    if (mode === "edit" || (mode === "view" && isEditMode)) {
      typeUpdate.mutate(
        {
          definition: cleanSchema,
        },
        {
          onError: (err) => {
            handleMessage(err.message.split(" (Context:")[0], false, true);
            localDispatch({ type: "SET_LOADING", payload: false });
          },
          onSuccess: async () => {
            handleMessage("Type updated successfully!", true, true);
            // Reload the types and rebuild the page from them, so it shows the saved type
            await Promise.all([allObjectTypesResult.refetch(), allPropertyTypesResult.refetch()]);
            setInitial(true);
            localDispatch({ type: "SET_LOADING", payload: false });
            setIsEditMode(false);
            if (mode === "edit") {
              // Opened with "Edit" from the type list: show the normal view page
              navigate({ to: "/types/creator", search: { mode: "view", objecttypecode: objectTypeCode }, replace: true });
            }
          },
        }
      );
    } else {
      typeCreation.mutate(
        {
          definition: cleanSchema,
        },
        {
          onError: (err) => {
            handleMessage(err.message.split(" (Context:")[0], false, true);
            localDispatch({ type: "SET_LOADING", payload: false });
          },
          onSuccess: () => {
            handleMessage("Type created successfully!", true, true);
            handleClear(2000);
            // Show the message briefly, then go back to the type list
            setTimeout(onBack, 2000);
          },
        }
      );
    }
  };

  const handleAddProperty = (propertyGroup: string, propertyCode: string) => {
    // Check if this is an existing property
    const existingProperty = allPropertyTypesResult.data?.find(
      (prop) => prop.code === propertyCode
    );
    let newProp: LocalPrimitivePropertyType;
    if (existingProperty) {
      // Use existing property data
      newProp = {
        code: propertyCode,
        label: existingProperty.label || propertyCode,
        description: existingProperty.description || "",
        dataType: existingProperty.dataType as any,
        type: "local",
        multivalued: existingProperty.multivalued || false,
        metadata: (existingProperty as any).metadata ?? null,
      };
      // Add vocabulary/sampleType if they exist
      if ((existingProperty as any).vocabulary) {
        (newProp as any).vocabulary = (existingProperty as any).vocabulary;
      }
      if ((existingProperty as any).sampleType) {
        (newProp as any).sampleType = (existingProperty as any).sampleType;
      }
      // Do NOT set typeId: "PREVIEW" or any string!
    } else {
      // Create new property with defaults
      newProp = {
        code: propertyCode,
        label: "New Property",
        description: "New description",
        dataType: "VARCHAR",
        type: "local",
        multivalued: false,
        metadata: null,
        // Do NOT set typeId: "PREVIEW" or any string!
      } as LocalPrimitivePropertyType;
    }
    // Add the property to the schema
    dispatch({ type: "SET_NEW_PROPERTY", payload: { group: propertyGroup, property: newProp } });
  };

  // After the ancestor changes: take over the ancestor's default collection, unless the user chose
  // their own, and when creating a type, prefill its code with "ANCESTOR." unless the user wrote their own
  const applyAncestorDefaults = (newAncestor: ObjectTypeDefinition | undefined) => {
    const previousAncestor = objectTypes.find((type) => type.code === state.schema.baseType);
    if (mode === "create") {
      const code = prefillCodeForAncestor(state.schema.code ?? "", state.schema.baseType ?? "", newAncestor?.code ?? "");
      if (code !== state.schema.code) {
        dispatch({ type: "SET_CODE", payload: code });
      }
    }
    const collection = inheritDefaultCollection(
      state.schema.defaultCollection ?? "",
      previousAncestor?.defaultCollection ?? "",
      newAncestor?.defaultCollection ?? "",
    );
    if (collection !== (state.schema.defaultCollection ?? "")) {
      dispatch({ type: "SET_DEFAULT_COLLECTION", payload: collection });
    }
  };

  const handleSelectBaseType = (value: PropertyTypesSchema) => {
    dispatch({ 
      type: "SET_ALL_PROPERTYTYPES", 
      payload: { schema: value } 
    });
  };

  const handlePropertyEditorEvents = (event: GroupedPropertyEditorsEvents) => {
    switch (event.type) {
      case "ADD_PROPERTY":
        handleAddProperty(event.payload.group, event.payload.code);
        break;
      case "EDIT_PROPERTY":
        dispatch({
          type: "CHANGE_PROPERTY",
          payload: {
            group: event.payload.group,
            property: event.payload.property,
          },
        });
        break;
      case "CHANGE_PROPERTY_CODE":
        dispatch({
          type: "CHANGE_PROPERTY_CODE",
          payload: {
            oldCode: event.payload.oldCode,
            newCode: event.payload.newCode,
            group: event.payload.group,
          },
        });
        break;
      case "REMOVE_PROPERTY":
        dispatch({
          type: "REMOVE_PROPERTY_ASSIGNMENT",
          payload: {
            property: event.payload.property,
            group: event.payload.group,
          },
        });
        break;
      case "RENAME_GROUP":
        dispatch({
          type: "RENAME_GROUP",
          payload: {
            oldGroup: event.payload.oldGroup,
            newGroup: event.payload.newGroup,
          },
        });
        break;
      case "ADD_GROUP":
        dispatch({ type: "ADD_GROUP", payload: "newgroup" });
        break;
      case "REMOVE_GROUP":
        dispatch({
          type: "REMOVE_GROUP",
          payload: { group: event.payload.group },
        });
        break;
    }
  };

  const handleClear = (ms: number) => {
    dispatch({ type: "CLEAR", payload: {} });
    setObjectBaseType(EMPTY_TYPE_DEFINITION);
    setTimeout(() => {
      localDispatch({ type: "CLEAR" });
    }, ms);
  };

  const handleMessage = (
    msg: string,
    isSuccess: boolean,
    showMsg: boolean,
  ) => {
    localDispatch({ type: "SET_MESSAGE", payload: msg});
    localDispatch({ type: "SET_IS_SUCCESS", payload: isSuccess });
    localDispatch({ type: "SET_SHOW_MESSAGE", payload: showMsg });

    setTimeout(() => {
      localDispatch({ type: "CLEAR" });
    }, 3000);
  };

  const onBack = () => {
    navigate({ to: "/types" });
  };

  // Validate group names: they must contain at least one letter
  const numericOnlyGroups = Object.keys(state.schema.propertyTypes).filter(
    (g) => /^[0-9]+$/.test(g)
  );
  const hasNumericOnlyGroup = numericOnlyGroups.length > 0;

  return (
    <>
      <div className="md-size-div">
        <h2>{mode === "create" ? "Create Type" : (mode === "edit" || (mode === "view" && isEditMode)) ? "Edit Type" : "View Type"}</h2>
        <form onSubmit={handleSubmit}>
          <RadioGroup
            isRequired
            isReadOnly={mode === "edit" || (mode === "view" && !isEditMode)}
            label="What is this type's category?"
            orientation="horizontal"
            style={{ textAlign: "left", justifyContent: "flex-start", marginBottom: "15px" }}
            value={state.schema.category || ""}
            onValueChange={(value) => {
              dispatch({ type: "SET_CATEGORY", payload: value });
              handleSelectBaseType(getCategorySchema(value));
              if (value === logbookEntryCategory && !state.schema.color) {
                dispatch({ type: "SET_COLOR", payload: "#788c96" });
              }
              filterObjectTypesByCollection(value);
              // A new type starts from the category's default ancestor, set in the Settings, if any.
              // An ancestor chosen for another category no longer fits and is dropped.
              if (mode === "create") {
                const defaultAncestorCode = getDefaultAncestor(allObjectTypesResult.data ?? [], value)?.getCode();
                const newTemplate = objectTypes.find((el) => el.code === defaultAncestorCode);
                applyAncestorDefaults(newTemplate);
                if (newTemplate !== undefined) {
                  setObjectBaseType(newTemplate);
                  dispatch({ type: "SET_BASE_TYPE", payload: { newBaseType: newTemplate } });
                } else {
                  setObjectBaseType(EMPTY_TYPE_DEFINITION);
                  dispatch({
                    type: "SET_BASE_TYPE",
                    payload: { newBaseType: { ...EMPTY_TYPE_DEFINITION, propertyTypes: getCategorySchema(value) } },
                  });
                }
              }
            }}
          >
            <Radio value={instrumentCategory}>Instrument</Radio>
            <Radio value={componentCategory}>Component</Radio>
            <Radio value={logbookEntryCategory}>Logbook entry</Radio>
          </RadioGroup>

          <Autocomplete
            isReadOnly={(mode === "view" && !isEditMode) || isAncestorLocked}
            label="Does it have an ancestor?"
            placeholder="Type to search..."
            description={mode !== "create" && isEditMode && !isAncestorLocked
              ? "Can be set once: after saving, the ancestor can't be changed or removed."
              : undefined}
            className="form-field"
            selectedKey={state.schema.baseType || null}
            defaultItems={getCurrentFilteredTypes()}
            onSelectionChange={(selection) => {
              const newTemplate = objectTypes.find((el) => el.code === selection);
              applyAncestorDefaults(newTemplate);
              if (mode !== "create") {
                selectAncestorOfExistingType(newTemplate);
                return;
              }
              if (newTemplate !== undefined) {
                setObjectBaseType(newTemplate);
                dispatch({ type: "SET_BASE_TYPE", payload: { newBaseType: newTemplate } });
              } else {
                setObjectBaseType(EMPTY_TYPE_DEFINITION);
                // Without an ancestor, a new type starts from the base properties of its category
                dispatch({
                  type: "SET_BASE_TYPE",
                  payload: { newBaseType: { ...EMPTY_TYPE_DEFINITION, propertyTypes: getCategorySchema(state.schema.category) } },
                });
              }
            }}
          >
            {getCurrentFilteredTypes().map((type) => (
              <AutocompleteItem key={type.code} value={type.code}>
                {type.code}
              </AutocompleteItem>
            ))}
          </Autocomplete>

          <TypeInheritanceChain type={state.schema} allTypes={objectTypes} />
          <Divider className="my-4" />

          <Input
            isRequired
            isReadOnly={mode === "edit" || (mode === "view" && !isEditMode)}
            id="code"
            label="Code"
            description={mode === "create" && state.schema.baseType
              ? "Prefilled with the ancestor's code as a prefix. Editable."
              : undefined}
            type="text"
            className="form-field"
            value={state.schema.code ?? ""}
            onValueChange={(value) => {
              dispatch({ type: "SET_CODE", payload: value });
            }}
            onBlur={(event) => {
              if (objectTypeCode !== (event.target as HTMLInputElement).value) {
                const existingType = allObjectTypesResult.data?.find(
                  (type) =>
                    type.getCode() === (event.target as HTMLInputElement).value
                );
                if (existingType) {
                  const confirmSwitch = window.confirm(
                    "This type already exists. Do you want to switch to edit mode? Note: changes will remain, to get original use 'Reset'."
                  );
                  if (confirmSwitch) {
                    navigate({
                      to: `/types/creator?mode=edit&objecttypecode=${(event.target as HTMLInputElement).value}`,
                    });
                  }
                } else if (mode === "edit") {
                  const confirmSwitch = window.confirm(
                    "You cannot change the code of an Objecttype. Do you want to switch to create mode?"
                  );
                  if (confirmSwitch) {
                    navigate({
                      to: `/types/creator?mode=create&objecttypecode=${(event.target as HTMLInputElement).value}`,
                    });
                  } else {
                    dispatch({ type: "SET_CODE", payload: objectTypeCode });
                  }
                }
              }
            }}
          />
          <Input
            id="prefix"
            isReadOnly={mode === "edit" || (mode === "view" && !isEditMode)}
            label="Prefix"
            placeholder="If left empty, the first 4 characters of the new type's code (after its last dot) are used as a prefix."
            type="text"
            className="form-field"
            value={state.schema.generatedCodePrefix ?? ""}
            onValueChange={(value) =>
              dispatch({ type: "SET_PREFIX", payload: value })
            }
          />
          <Textarea
            id="description"
            isReadOnly={mode === "view" && !isEditMode}
            label="Description"
            className="form-field"
            value={state.schema.description ?? ""}
            onValueChange={(value) =>
              dispatch({ type: "SET_DESCRIPTION", payload: value })
            }
          />
          <CollectionSelect
            isReadOnly={mode === "view" && !isEditMode}
            label="Default collection"
            description="Optional. Preselected when creating objects of this type. Can be changed per object."
            value={state.schema.defaultCollection ?? ""}
            onChange={(value) =>
              dispatch({ type: "SET_DEFAULT_COLLECTION", payload: value })
            }
          />
          {state.schema.category === logbookEntryCategory && (
            <div className="flex gap-4">
              <Input
                id="icon"
                isReadOnly={mode === "view" && !isEditMode}
                label="Icon"
                placeholder="e.g. 🔥"
                description='Optional. Shown in front of the type code in the UI.'
                maxLength={8}
                className="form-field"
                value={state.schema.icon ?? ""}
                onValueChange={(value) =>
                  dispatch({ type: "SET_ICON", payload: value.trim() })
                }
              />
              <Input
                id="color"
                isReadOnly={mode === "view" && !isEditMode}
                label="Color"
                description="Highlights entries of this type in the logbook."
                type="color"
                className="form-field"
                value={state.schema.color ?? ""}
                onValueChange={(value) =>
                  dispatch({ type: "SET_COLOR", payload: value })
                }
              />
            </div>
          )}
          <Divider className="my-4" />

          <GroupedPropertyEditors
            schema={state.schema.propertyTypes}
            lockedPropertyCodes={lockedPropertyCodes}
            onEvent={handlePropertyEditorEvents}
            lockedGroups={lockedGroups}
            isViewOnly={!isEditMode}
            isEditMode={mode === "create" || mode === "edit" || (mode === "view" && isEditMode)}
          />

          <Divider className="my-4" />
          <div className="flex items-center justify-center" style={{ minHeight: "4rem" }}>
            <Button
              type="button"
              color="default"
              className="mx-2"
              onPress={onBack}
            >
              Back
            </Button>
            {mode === "view" && !isEditMode && (
              <Button
                type="button"
                color="primary"
                className="mx-2"
                onPress={() => {
                  setSavedSchema(state.schema);
                  setIsEditMode(true);
                }}
              >
                Edit
              </Button>
            )}
            {isEditMode && (
              <>
                <Button
                  type="button"
                  color="danger"
                  className="mx-2"
                  isDisabled={localState.loading || (mode === "edit" || (mode === "view" && isEditMode) ? typeUpdate.isPending : typeCreation.isPending)}
                  onPress={() => {
                    if (mode === "view") {
                      // revert to saved schema when cancelling edits
                      if (savedSchema) {
                        dispatch({ type: "SET_OBJECT_TYPE_TEMPLATE", payload: { objecttypetemplate: savedSchema } });
                        // An ancestor chosen while editing no longer locks properties
                        setObjectBaseType(
                          objectTypes.find((type) => type.code === savedSchema.baseType) ?? EMPTY_TYPE_DEFINITION
                        );
                      }
                      setIsEditMode(false);
                    } else if (mode === "edit") {
                      // Load the saved type again from the cached query data, without reloading the page
                      setObjectBaseType(EMPTY_TYPE_DEFINITION);
                      setInitial(true);
                    } else {
                      handleClear(0);
                    }
                  }}
                >
                  {mode === "view" ? "Cancel" : mode === "edit" ? "Reset" : "Clear"}
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  className="mx-2"
                  isLoading={localState.loading || typeUpdate.isPending || typeCreation.isPending}
                >
                  {mode === "edit" || (mode === "view" && isEditMode) ? "Update" : "Create"}
                </Button>
              </>
            )}
          </div>
        </form>
      </div>
      <MessageModal
        message={localState.message}
        isOpen={localState.showMessage}
        isSuccess={localState.isSuccess}
      />
    </>
  );
};
