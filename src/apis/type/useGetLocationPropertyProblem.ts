import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "../../context/auth/authContext";
import { checkLocationPropertyType } from "./locationTypes";
import { LOCATION_TYPES_QUERY_PREFIX } from "./useGetLocationTypeCodes";

/**
 * Why the LOCATION property type of this openBIS instance can't be used by iLog, or null if it
 * can (see getLocationPropertyProblem). Reloaded together with the Location types.
 */
export const useGetLocationPropertyProblem = () => {
  const { apiFacade } = useContext(AuthContext);

  return useQuery({
    queryKey: [LOCATION_TYPES_QUERY_PREFIX, "problem"],
    queryFn: () => checkLocationPropertyType(apiFacade),
  });
};
