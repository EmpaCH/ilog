import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import { removeObjectTypeFromIlog, setObjectTypeCategory } from "./typeAPI";
import { ALL_OBJECT_TYPES_QUERY_PREFIX } from "./useGetAllObjectTypes";
import { ILOG_OBJECT_TYPES_QUERY_PREFIX } from "./useGetIlogObjectTypes";
import { LOGBOOK_ENTRY_TYPES_QUERY_PREFIX } from "../logbook/useGetLogbookEntryTypes";
import { LOCATION_TYPES_QUERY_PREFIX } from "./useGetLocationTypeCodes";
import { locationCategory } from "../shared/category";
import { updateLocationTypeCodes } from "./locationTypes";

/**
 * Set the iLog category of object types. Location is not a category on the type itself: the type
 * loses its category and is added to the Location types (see locationTypes.ts). Instrument and
 * component types are removed from the Location types and get the LOCATION property if they lack it.
 */
export const useSetObjectTypeCategory = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ codes, category }: { codes: string[]; category: string }) => {
      if (category === locationCategory) {
        for (const code of codes) {
          await removeObjectTypeFromIlog(apiFacade, code);
        }
        await updateLocationTypeCodes(apiFacade, { add: codes });
      } else {
        for (const code of codes) {
          await setObjectTypeCategory(apiFacade, code, category);
        }
        await updateLocationTypeCodes(apiFacade, { remove: codes });
      }
    },
    onSettled: () => {
      // Also after an error: some of the types may have been changed before it happened
      queryClient.invalidateQueries({ queryKey: [ALL_OBJECT_TYPES_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [ILOG_OBJECT_TYPES_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [LOGBOOK_ENTRY_TYPES_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [LOCATION_TYPES_QUERY_PREFIX] });
    },
  });
};
