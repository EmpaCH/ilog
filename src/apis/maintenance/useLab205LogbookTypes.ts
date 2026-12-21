import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import { applyLab205LogbookTypes, checkLab205LogbookTypes } from "./lab205LogbookTypes";

// Lab 205 migration only: delete with lab205LogbookTypes.ts

/** Check the types with the ILOG_LOGBOOK property and the old logbook collection. Only reads. */
export const useCheckLab205LogbookTypes = () => {
  const { apiFacade } = useContext(AuthContext);
  return useMutation({ mutationFn: () => checkLab205LogbookTypes(apiFacade) });
};

/** Give the types the check listed as missing the logbook entry category. */
export const useApplyLab205LogbookTypes = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (typeCodes: string[]) => applyLab205LogbookTypes(apiFacade, typeCodes),
    // Types and logbook entries are cached under many keys
    onSettled: () => queryClient.invalidateQueries(),
  });
};
