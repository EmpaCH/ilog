import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import {
  ComponentLocationFix,
  applyComponentLocationFixes,
  applyElnRegistrations,
  checkComponentLocations,
  checkElnRegistrations,
} from "./maintenanceAPI";

// The checks only read, but run on demand (when the admin presses the button), so they are mutations

// ---- Lab 205 migration only: component locations. Delete from here to the matching end marker,
// with ComponentLocationFix, applyComponentLocationFixes, checkComponentLocations and
// useQueryClient in the imports above (see docs/lab205-migration.md).

/** Check which components have an instrument's code instead of its permId in their LOCATION. */
export const useCheckComponentLocations = () => {
  const { apiFacade } = useContext(AuthContext);
  return useMutation({ mutationFn: () => checkComponentLocations(apiFacade) });
};

/** Write the instruments' permIds into the LOCATION of the components the check listed. */
export const useApplyComponentLocationFixes = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fixes: ComponentLocationFix[]) => applyComponentLocationFixes(apiFacade, fixes),
    // Objects are cached under many keys (lists, object pages, components of an instrument)
    onSettled: () => queryClient.invalidateQueries(),
  });
};

// ---- End of Lab 205 migration only: component locations

/** Check which iLog types are not registered in the ELN settings. */
export const useCheckElnRegistrations = () => {
  const { apiFacade } = useContext(AuthContext);
  return useMutation({ mutationFn: () => checkElnRegistrations(apiFacade) });
};

/** Register the types the check listed in the ELN settings. */
export const useApplyElnRegistrations = () => {
  const { apiFacade } = useContext(AuthContext);
  return useMutation({
    mutationFn: (typeCodes: string[]) => applyElnRegistrations(apiFacade, typeCodes),
  });
};
