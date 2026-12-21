import { QueryClient } from "@tanstack/react-query";
import { GET_ALL_TRASHED_OBJECTS_QUERY_PREFIX } from "./useGetTrashedObjects";
import { GET_ALL_QUERY_PREFIX as GET_ALL_LOGBOOK_ENTRIES_QUERY_PREFIX } from "../logbook/useGetAllLogbookEntries";
import { GET_LOGBOOK_ENTRY_QUERY_PREFIX } from "../logbook/useGetLogbookEntry";
import { GET_ALL_ILOG_OBJECTS_QUERY_PREFIX } from "../object/useGetIlogObjects";
import { GET_ALL_OBJECTS_QUERY_PREFIX } from "../object/useGetAllObjects";
import { GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX } from "../object/useGetObjectsOfType";
import { GET_OBJECT_QUERY_PREFIX } from "../object/useGetObject";
import { GET_OBJECT_BY_PERMID_QUERY_PREFIX } from "../object/useGetObjectByPermId";

/**
 * Mark every cached list that depends on which objects are in the trashcan as stale, after objects or
 * logbook entries were moved to the trashcan or restored from it. Lists on screen are refetched now,
 * the others when they are next shown.
 * @param queryClient - The React Query client.
 */
export function invalidateAfterTrashChange(queryClient: QueryClient): Promise<void[]> {
  return Promise.all(
    [
      GET_ALL_TRASHED_OBJECTS_QUERY_PREFIX,
      GET_ALL_LOGBOOK_ENTRIES_QUERY_PREFIX,
      GET_LOGBOOK_ENTRY_QUERY_PREFIX,
      GET_ALL_ILOG_OBJECTS_QUERY_PREFIX,
      GET_ALL_OBJECTS_QUERY_PREFIX,
      GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX,
      GET_OBJECT_QUERY_PREFIX,
      GET_OBJECT_BY_PERMID_QUERY_PREFIX,
    ].map((prefix) => queryClient.invalidateQueries({ queryKey: [prefix] })),
  );
}
