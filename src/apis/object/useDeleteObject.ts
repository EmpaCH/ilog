import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteObject } from './objectAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';
import openbis from "@openbis/openbis.esm";
import { invalidateAfterTrashChange } from '../trashcan/invalidateAfterTrashChange';

const DELETE_OBJECT_MUTATION_KEY = "DELETE_OBJECT_MUTATION_KEY";

export const useDeleteObject = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [DELETE_OBJECT_MUTATION_KEY],
    mutationFn: async ({
      sampleId,
      reason,
    }: {
      sampleId: openbis.SamplePermId;
      reason: string;
    }) => {
      return deleteObject(
        apiFacade,
        sampleId,
        reason,
      );
    },
    onSuccess: () => {
      invalidateAfterTrashChange(queryClient);
    }
  });
};
