import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import { removeObjectTypeFromIlog } from "./typeAPI";
import { invalidateTypeCategoryQueries } from "./invalidateTypeCategoryQueries";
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
      invalidateTypeCategoryQueries(queryClient);
    },
  });
};
