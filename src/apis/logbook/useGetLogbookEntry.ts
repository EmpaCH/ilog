import { useQuery } from '@tanstack/react-query';
import { getLogbookEntry } from './LogbookEntryAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';

export const GET_LOGBOOK_ENTRY_QUERY_PREFIX = "GET_LOGBOOK_ENTRY";

export const useGetLogbookEntry = (code: string) => {
  const { apiFacade } = useContext(AuthContext);

  return useQuery({
    queryKey: [GET_LOGBOOK_ENTRY_QUERY_PREFIX, code],
    queryFn: () => {
      return getLogbookEntry(apiFacade, code);
    },
  });
};
