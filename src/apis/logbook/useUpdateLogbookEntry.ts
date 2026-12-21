import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateLogbookEntry } from './LogbookEntryAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';
import openbis from "@openbis/openbis.esm";
import { GET_ALL_QUERY_PREFIX } from './useGetAllLogbookEntries';
import { GET_LOGBOOK_ENTRY_QUERY_PREFIX } from './useGetLogbookEntry';

export const useUpdateLogbookEntry = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sampleId,
      properties,
      parentPermIds,
    }: {
      sampleId: openbis.ISampleId;
      properties: object;
      parentPermIds?: string[];
    }) => {
      return updateLogbookEntry(
        apiFacade,
        sampleId,
        properties,
        parentPermIds,
      );
    },
    onSuccess: () => {
      // Return the refetch, so the entry's view shows the saved values once the mutation settles
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: [GET_ALL_QUERY_PREFIX] }),
        queryClient.invalidateQueries({ queryKey: [GET_LOGBOOK_ENTRY_QUERY_PREFIX] }),
      ]);
    },
  });
};
