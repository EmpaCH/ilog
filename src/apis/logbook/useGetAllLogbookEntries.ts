import { useQuery } from '@tanstack/react-query';
import { getAllLogbookEntries } from './LogbookEntryAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';

export const GET_ALL_QUERY_PREFIX = "GET_ALL_LOGBOOK_ENTRIES";

export const useGetAllLogbookEntries = () => {
  const { apiFacade } = useContext(AuthContext);

  return useQuery({
    queryKey: [GET_ALL_QUERY_PREFIX],
    queryFn: () => getAllLogbookEntries(apiFacade),
  });
};
