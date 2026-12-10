import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import { removeObjectTypeFromIlog } from "./typeAPI";
import { ALL_OBJECT_TYPES_QUERY_PREFIX } from "./useGetAllObjectTypes";
import { ILOG_OBJECT_TYPES_QUERY_PREFIX } from "./useGetIlogObjectTypes";
import { LOGBOOK_ENTRY_TYPES_QUERY_PREFIX } from "../logbook/useGetLogbookEntryTypes";
import { LOCATION_TYPES_QUERY_PREFIX } from "./useGetLocationTypeCodes";
import { updateLocationTypeCodes } from "./locationTypes";

export const useRemoveObjectTypeFromIlog = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (codes: string[]) => {
      for (const code of codes) {
        await removeObjectTypeFromIlog(apiFacade, code);
      }
      await updateLocationTypeCodes(apiFacade, { remove: codes });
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
