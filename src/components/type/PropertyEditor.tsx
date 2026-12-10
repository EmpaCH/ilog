import React, { useEffect, useReducer, useState } from "react";
import { DataType, ALL_DATA_TYPES } from "../../apis/type/commonType";
import {
  CUSTOM_WIDGETS,
  CUSTOM_WIDGET_KEY,
  OBJECT_SUBTYPES_KEY,
  LocalPropertyTypeVariants,
  PropertyType,
} from "../../apis/propertyType/commonPropertyType";
import {
  Card,
  CardBody,
  Input,
  Select,
  SelectItem,
  Checkbox,
  Autocomplete,
  AutocompleteItem,
  Selection,
} from "@heroui/react";
import CancelIcon from "@mui/icons-material/Cancel";
import { propertyTypeEditorReducer } from "./PropertyTypeActions";
import { useGetVocabularies } from "../../apis/vocabulary/useGetVocabularies";
import { useGetIlogObjectTypes } from "../../apis/type/useGetIlogObjectTypes";
import { getTypeCategory, logbookEntryCategory } from "../../apis/shared/category";

type PropertyEditorProps = {
  propertyTypeDefinitions: LocalPropertyTypeVariants;
  locked: boolean;
  onEdit: (definition: PropertyType) => void;
};

type DataTypeSelectProps = {
  disabled?: boolean;
  defaultValue: DataType;
  onSelectionChange: (val: DataType) => void;
};

const DataTypeSelect = ({
  disabled = false,
  defaultValue,
  onSelectionChange,
}: DataTypeSelectProps) => {
  return (
    <Select
      disabled={disabled}
      label="Select a data type"
      defaultSelectedKeys={[defaultValue]}
      selectionMode="single"
      onSelectionChange={(selection) => {
        if (!disabled) {
          onSelectionChange(selection.currentKey as DataType);
        }
      }}
    >
      {ALL_DATA_TYPES.map((type) => {
        return <SelectItem key={type}>{type}</SelectItem>;
      })}
    </Select>
  );
};

// Special options of the object type dropdown, besides the object type codes
const ALL_OBJECT_TYPES = "__ALL__";
const MULTIPLE_OBJECT_TYPES = "__MULTIPLE__";

type ObjectTypeAutoCompleteProps = {
  objectTypes: string[];
  // An object type code, ALL_OBJECT_TYPES or MULTIPLE_OBJECT_TYPES
  selectedKey: string;
  onSelectionChange: (val: string) => void;
};

const ObjectTypeAutoComplete: React.FC<ObjectTypeAutoCompleteProps> = ({
  objectTypes,
  selectedKey,
  onSelectionChange,
}) => {
  const items = [
    { key: ALL_OBJECT_TYPES, label: "All" },
    { key: MULTIPLE_OBJECT_TYPES, label: "Multiple" },
    ...objectTypes.map((code) => ({ key: code, label: code })),
  ];
  return (
    <Autocomplete
      label="Select object type"
      placeholder="Choose an object type..."
      defaultItems={items}
      selectedKey={selectedKey}
      // Clearing the field means no restriction, i.e. all object types
      onSelectionChange={(val) => onSelectionChange(val ? String(val) : ALL_OBJECT_TYPES)}
    >
      {(item) => (
        <AutocompleteItem key={item.key} textValue={item.label}>
          {item.key === ALL_OBJECT_TYPES || item.key === MULTIPLE_OBJECT_TYPES
            ? <span className="font-semibold">{item.label}</span>
            : item.label}
        </AutocompleteItem>
      )}
    </Autocomplete>
  );
};

type ObjectSubtypesSelectProps = {
  objectTypes: string[];
  selectedCodes: string[];
  onSelectionChange: (codes: string[]) => void;
};

// Lets the user pick several object types to restrict an OBJECT
// property to, working around openBIS only supporting "All" or a single
// specific sample type for the property type itself.
const ObjectSubtypesSelect: React.FC<ObjectSubtypesSelectProps> = ({
  objectTypes,
  selectedCodes,
  onSelectionChange,
}) => {
  // The installed Select has no clear button, so add one like the Autocomplete's. It sits inside
  // the Select's trigger, so it must not let the press reach the trigger and open the list.
  const stop = (event: React.SyntheticEvent) => event.stopPropagation();
  const clearButton = selectedCodes.length > 0 ? (
    <span
      role="button"
      aria-label="Clear all selected object types"
      title="Clear all"
      className="flex text-default-400 hover:text-default-600 cursor-pointer"
      onPointerDown={stop}
      onMouseDown={stop}
      onKeyDown={stop}
      onClick={(event) => {
        event.stopPropagation();
        onSelectionChange([]);
      }}
    >
      <CancelIcon sx={{ fontSize: 18 }} />
    </span>
  ) : null;

  return (
    <Select
      isRequired
      // Checked when the type is saved: native validation could block saving silently when
      // this property's panel is collapsed
      validationBehavior="aria"
      label="Restrict to these object types"
      placeholder="Select at least one object type"
      selectionMode="multiple"
      selectedKeys={new Set(selectedCodes)}
      isInvalid={selectedCodes.length === 0}
      endContent={clearButton}
      onSelectionChange={(selection: Selection) => {
        if (selection === "all") {
          onSelectionChange(objectTypes);
        } else {
          onSelectionChange(Array.from(selection).map(String));
        }
      }}
    >
      {objectTypes.map((objectType) => (
        <SelectItem key={objectType}>{objectType}</SelectItem>
      ))}
    </Select>
  );
};

export const PropertyEditor = ({
  propertyTypeDefinitions,
  locked,
  onEdit,
}: PropertyEditorProps) => {
  const [state, dispatch] = useReducer(
    propertyTypeEditorReducer,
    propertyTypeDefinitions
  );

  const [stateToPass, setStateToPass] = useState<LocalPropertyTypeVariants>(
    state as LocalPropertyTypeVariants
  );
  useEffect(() => {
    setStateToPass(state);
  }, [state]);
  useEffect(() => {
    onEdit(stateToPass as LocalPropertyTypeVariants);
  }, [stateToPass]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      const form = (event.target as HTMLInputElement).form;
      const index = Array.prototype.indexOf.call(form, event.target);
      (form?.elements[index + 1] as HTMLElement)?.focus();
      event.preventDefault();
    }
  };

  const allVocabularies = useGetVocabularies();
  const allObjectTypes = useGetIlogObjectTypes();
  // Object properties point at instruments and components, not at logbook entries
  const targetObjectTypeCodes = allObjectTypes.data
    ?.filter((type) => getTypeCategory(type) !== logbookEntryCategory)
    .map((type) => type.getCode()) ?? [];

  // An OBJECT property points to one object type, or to all of them ("" or "any"). "All" can be
  // restricted to several types (Multiple), stored in the metadata; while that list is still
  // empty the key is kept, so the choice stays Multiple and saving the type is refused.
  const objectType: string = (state as any).objectType || (state as any).sampleType || "";
  const subtypesValue = state.metadata?.[OBJECT_SUBTYPES_KEY];
  const isMultiple = subtypesValue !== undefined;
  const selectedSubtypes = (subtypesValue ?? "")
    .split(",")
    .map((code) => code.trim())
    .filter(Boolean);
  const objectTypeKey = objectType && objectType !== "any"
    ? objectType
    : isMultiple ? MULTIPLE_OBJECT_TYPES : ALL_OBJECT_TYPES;

  return (
    <Card
      isDisabled={locked}
      style={{ pointerEvents: locked ? "none" : "auto" }}
    >
      <CardBody>
        <div>
          <Input
            label="Code"
            defaultValue={state.code}
            onChange={(value) =>
              dispatch({
                type: "SET_CODE",
                payload: value.target.value,
              })
            }
            onKeyDown={handleInputKeyDown}
            className="form-field"
          />
          <Input
            label="Description"
            defaultValue={state.description}
            onChange={(value) =>
              dispatch({
                type: "SET_DESCRIPTION",
                payload: value.target.value,
              })
            }
            onKeyDown={handleInputKeyDown}
            className="form-field"
          />
          <Input
            label="Label"
            defaultValue={state.label}
            onChange={(value) =>
              dispatch({
                type: "SET_LABEL",
                payload: value.target.value,
              })
            }
            onKeyDown={handleInputKeyDown}
            className="form-field"
          />
          <div className="form-field">
            <DataTypeSelect
              defaultValue={propertyTypeDefinitions.dataType}
              onSelectionChange={(value) =>
                dispatch({ type: "SET_DATA_TYPE", payload: value })
              }
            />
          </div>
          {state.dataType === "CONTROLLEDVOCABULARY" ? (
            <Autocomplete
              disabled={locked}
              label="Vocabulary ID"
              selectedKey={(state as any).vocabulary}
              onSelectionChange={(value) =>
                dispatch({
                  type: "SET_VOCABULARY",
                  payload: value as string,
                })
              }
              className="form-field"
            >
              {allVocabularies?.data?.map((vocabulary) => {
                return (
                  <AutocompleteItem
                    key={vocabulary.getCode()}
                    value={vocabulary.getCode()}
                  >
                    {vocabulary.getCode()}
                  </AutocompleteItem>
                );
              }) ?? <></>}
            </Autocomplete>
          ) : null}
          {state.dataType === "OBJECT" ? (
            <div className="form-field">
              <ObjectTypeAutoComplete
                objectTypes={
                  targetObjectTypeCodes
                }
                selectedKey={objectTypeKey}
                onSelectionChange={(value) => {
                  if (value === ALL_OBJECT_TYPES || value === MULTIPLE_OBJECT_TYPES) {
                    dispatch({ type: "SET_OBJECT_TYPE", payload: "" });
                    if (value === ALL_OBJECT_TYPES) {
                      dispatch({ type: "CLEAR_OBJECT_SUBTYPES" });
                    } else if (!isMultiple) {
                      dispatch({ type: "SET_OBJECT_SUBTYPES", payload: [] });
                    }
                  } else {
                    dispatch({ type: "SET_OBJECT_TYPE", payload: value });
                    dispatch({ type: "CLEAR_OBJECT_SUBTYPES" });
                  }
                }}
              />
            </div>
          ) : null}
          {state.dataType === "OBJECT" && objectTypeKey === MULTIPLE_OBJECT_TYPES ? (
            <div className="form-field">
              <ObjectSubtypesSelect
                objectTypes={
                  targetObjectTypeCodes
                }
                selectedCodes={selectedSubtypes}
                onSelectionChange={(codes) =>
                  dispatch({ type: "SET_OBJECT_SUBTYPES", payload: codes })
                }
              />
            </div>
          ) : null}
          <Checkbox
            isSelected={state.multivalued}
            onValueChange={(value) => {
              dispatch({
                type: "SET_MULTIVALUED",
                payload: value,
              })
            }}
            style={{ marginBottom: "5px" }}
          >
            Multivalued
          </Checkbox>
          {/* Only text properties have a widget: IMAGE shows an image upload instead of a text box */}
          {state.dataType === "VARCHAR" && (
            <Select
              label="Widget"
              onChange={(value) =>
                dispatch({
                  type: "SET_WIDGET",
                  payload: { widget: value.target.value },
                })
              }
              selectedKeys={[state.metadata?.[CUSTOM_WIDGET_KEY] || ""]}
            >
              {CUSTOM_WIDGETS.map((widget) => (
                <SelectItem key={widget}>{widget}</SelectItem>
              ))}
            </Select>
          )}
        </div>
      </CardBody>
    </Card>
  );
};
