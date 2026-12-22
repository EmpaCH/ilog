import { useQuery } from '@tanstack/react-query';
import { getObject } from './objectAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';

export const GET_OBJECT_QUERY_PREFIX = 'GET_OBJECT';

/** The object with this permId, with its history and type, as a list of zero or one objects */
export const useGetObject = (permId: string) => {
  const { apiFacade } = useContext(AuthContext);

  return useQuery({
    queryKey: [GET_OBJECT_QUERY_PREFIX, permId],
    queryFn: () => {
      return getObject(apiFacade, permId);
    },
    enabled: !!permId && permId !== '',
  });
};
