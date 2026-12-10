import { useContext } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createLogbookEntry } from './LogbookEntryAPI';
import { AuthContext } from '../../context/auth/authContext';
import { GET_ALL_QUERY_PREFIX } from "./useGetAllLogbookEntries";

export const useCreateLogbookEntry = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      properties,
      collectionIdentifier,
      parentPermIds,
    }: {
      type: string;
      properties: object;
      // The collection to store the entry in, e.g. "/SPACE/PROJECT/COLLECTION"
      collectionIdentifier: string;
      parentPermIds?: string[];
    }) => createLogbookEntry(apiFacade, type, properties, collectionIdentifier, parentPermIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_ALL_QUERY_PREFIX] });
    },
  });
};
