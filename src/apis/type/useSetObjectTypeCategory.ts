import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../context/auth/authContext";
import { removeObjectTypeFromIlog, setObjectTypeCategory } from "./typeAPI";
import { invalidateTypeCategoryQueries } from "./invalidateTypeCategoryQueries";
import { locationCategory } from "../shared/category";
import { checkLocationPropertyType, updateLocationTypeCodes } from "./locationTypes";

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
        // Instruments and components get LOCATION: refuse before changing any type if it is unusable
        const locationProblem = await checkLocationPropertyType(apiFacade);
        if (locationProblem) {
          throw new Error(locationProblem);
        }
        // Go on with the other types when one fails (e.g. LOCATION couldn't be added to it), and
        // report all failures at the end
        const errors: string[] = [];
        for (const code of codes) {
          try {
            await setObjectTypeCategory(apiFacade, code, category);
          } catch (error) {
            errors.push(error instanceof Error ? error.message : String(error));
          }
        }
        await updateLocationTypeCodes(apiFacade, { remove: codes });
        if (errors.length > 0) {
          throw new Error(errors.join(" "));
        }
      }
    },
    onSettled: () => {
      // Also after an error: some of the types may have been changed before it happened
      invalidateTypeCategoryQueries(queryClient);
    },
  });
};
