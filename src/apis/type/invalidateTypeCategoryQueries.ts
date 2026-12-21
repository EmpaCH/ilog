import { QueryClient } from "@tanstack/react-query";
import { ALL_OBJECT_TYPES_QUERY_PREFIX } from "./useGetAllObjectTypes";
import { ILOG_OBJECT_TYPES_QUERY_PREFIX } from "./useGetIlogObjectTypes";
import { LOCATION_TYPES_QUERY_PREFIX } from "./useGetLocationTypeCodes";
import { LOGBOOK_ENTRY_TYPES_QUERY_PREFIX } from "../logbook/useGetLogbookEntryTypes";
import { GET_ALL_QUERY_PREFIX as GET_ALL_LOGBOOK_ENTRIES_QUERY_PREFIX } from "../logbook/useGetAllLogbookEntries";
import { GET_ALL_ILOG_OBJECTS_QUERY_PREFIX } from "../object/useGetIlogObjects";
import { GET_ALL_OBJECTS_QUERY_PREFIX } from "../object/useGetAllObjects";
import { GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX } from "../object/useGetObjectsOfType";

/**
 * Reload everything that depends on which types are iLog types or Location types, after a type was
 * set as Instrument, Component or Location, or removed from iLog: the type lists, and the lists of
 * objects and logbook entries, which only show objects of iLog types.
 */
export function invalidateTypeCategoryQueries(queryClient: QueryClient): void {
  for (const prefix of [
    ALL_OBJECT_TYPES_QUERY_PREFIX,
    ILOG_OBJECT_TYPES_QUERY_PREFIX,
    LOGBOOK_ENTRY_TYPES_QUERY_PREFIX,
    LOCATION_TYPES_QUERY_PREFIX,
    GET_ALL_ILOG_OBJECTS_QUERY_PREFIX,
    GET_ALL_LOGBOOK_ENTRIES_QUERY_PREFIX,
    GET_ALL_OBJECTS_QUERY_PREFIX,
    GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX,
  ]) {
    queryClient.invalidateQueries({ queryKey: [prefix] });
  }
}
