import { produce } from "immer";
import { createEmptyObjectDefinition } from "../../apis/object/helpersObjectAPI";
import { ObjectDefinition } from "../../apis/object/commonObject";
import { PropertyTypesSchema } from "../../apis/type/commonType";
import { keepPropertyValues } from "../../apis/shared/common";

export type ObjectCreatorActions =
  | { type: "CLEAR" }
  | { type: "RESET"; payload: ObjectDefinition }
  | { type: "SET_CATEGORY"; payload: string }
  | { type: "SET_COLLECTION_IDENTIFIER"; payload: string }
  | { type: "SET_TYPE"; payload: string }
  | { type: "SET_PROPERTIES_SCHEMA"; payload: PropertyTypesSchema }
  | { type: "SET_PROPERTY_VALUES"; payload: any }
  // Limit the property values to the properties of a newly selected type (payload: their codes)
  | { type: "KEEP_PROPERTY_VALUES"; payload: string[] };

export type ObjectCreatorState = ObjectDefinition;

export const objectCreatorReducer = produce(
  (state: ObjectCreatorState, action: ObjectCreatorActions) => {
    switch (action.type) {
      case "CLEAR":
        return createEmptyObjectDefinition();
      case "RESET":
        return action.payload;
      case "SET_TYPE":
        return { ...state, type: action.payload };
      case "SET_CATEGORY":
        // A type of the other category no longer fits: the user picks a new one. The values
        // entered so far are kept until then, for the properties the new type also has. The
        // collection is cleared too, whether it came from the type or was chosen: instruments and
        // components are usually kept in different collections.
        if (action.payload === state.category) return state;
        return { ...state, category: action.payload, type: "", propertiesSchema: {}, collectionIdentifier: "" };
      case "SET_COLLECTION_IDENTIFIER":
        return { ...state, collectionIdentifier: action.payload };
      case "SET_PROPERTIES_SCHEMA":
        return { ...state, propertiesSchema: action.payload };
      case "SET_PROPERTY_VALUES":
        return {
          ...state,
          propertyValues: {
            ...state.propertyValues,
            ...action.payload,
          }
        };
      case "KEEP_PROPERTY_VALUES":
        return { ...state, propertyValues: keepPropertyValues(state.propertyValues, action.payload) };
      default:
        return state;
    }
  }
);
