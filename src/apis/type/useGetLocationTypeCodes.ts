import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "../../context/auth/authContext";
import { getLocationTypeCodes } from "./locationTypes";

export const LOCATION_TYPES_QUERY_PREFIX = "GET_LOCATION_TYPE_CODES";

/**
 * The codes of the object types marked as Location, as a set.
 */
export const useGetLocationTypeCodes = () => {
  const { apiFacade } = useContext(AuthContext);

  return useQuery({
    queryKey: [LOCATION_TYPES_QUERY_PREFIX],
    queryFn: async () => new Set(await getLocationTypeCodes(apiFacade)),
  });
};
