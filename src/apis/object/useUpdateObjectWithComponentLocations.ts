import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateComponentLocations, updateObject } from './objectAPI';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/authContext';
import { GET_ALL_ILOG_OBJECTS_QUERY_PREFIX } from './useGetIlogObjects';
import { GET_ALL_OBJECTS_QUERY_PREFIX } from './useGetAllObjects';
import { GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX } from './useGetObjectsOfType';
import { GET_OBJECT_QUERY_PREFIX } from './useGetObject';
import { GET_OBJECT_BY_PERMID_QUERY_PREFIX } from './useGetObjectByPermId';
import openbis from "@openbis/openbis.esm";

const UPDATE_OBJECT_WITH_COMPONENTS_MUTATION_KEY = "UPDATE_OBJECT_WITH_COMPONENTS_MUTATION_KEY";

interface UpdateObjectWithComponentLocationsParams {
  sampleId: openbis.ISampleId;
  properties: { [key: string]: any };
  // The instrument's permId: written into the LOCATION of the components added to it
  objectPermId: string;
  previousProperties?: { [key: string]: any };
}

export const useUpdateObjectWithComponentLocations = () => {
  const { apiFacade } = useContext(AuthContext);
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [UPDATE_OBJECT_WITH_COMPONENTS_MUTATION_KEY],
    mutationFn: async ({
      sampleId,
      properties,
      objectPermId,
      previousProperties = {},
    }: UpdateObjectWithComponentLocationsParams) => {
      // First, update the main object
      const mainObjectResult = await updateObject(apiFacade, sampleId, properties);
      // Objects added to and removed from the instrument's object properties. The instrument's own
      // LOCATION (e.g. a room) is not a component list; updateComponentLocations only changes
      // objects that are components.
      const attach: string[] = [];
      const detach: string[] = [];
      for (const [propertyKey, newValue] of Object.entries(properties)) {
        if (propertyKey === "LOCATION") {
          continue;
        }
        const oldValue = previousProperties[propertyKey];
        if (isComponentListProperty(newValue) || isComponentListProperty(oldValue)) {
          const oldComponents = normalizeToArray(oldValue);
          const newComponents = normalizeToArray(newValue);
          attach.push(...newComponents.filter(comp => !oldComponents.includes(comp)));
          detach.push(...oldComponents.filter(comp => !newComponents.includes(comp)));
        }
      }

      // Don't let component update failures affect the main object update
      try {
        await updateComponentLocations(apiFacade, objectPermId, { attach, detach });
      } catch (error) {
        console.warn('Error during component updates:', error);
      }
      return mainObjectResult;
    },
    onSuccess: async (_data, variables) => {
      // Force refetch the specific object query
      await queryClient.refetchQueries({ queryKey: [GET_OBJECT_QUERY_PREFIX, variables.objectPermId] });
      // The LOCATION of attached or detached components changed too: reload their pages and lookups
      queryClient.invalidateQueries({ queryKey: [GET_OBJECT_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [GET_OBJECT_BY_PERMID_QUERY_PREFIX] });
      // Invalidate all object queries to refresh data
      queryClient.invalidateQueries({ queryKey: [GET_ALL_ILOG_OBJECTS_QUERY_PREFIX] });
      await queryClient.refetchQueries({ queryKey: [GET_ALL_ILOG_OBJECTS_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [GET_ALL_OBJECTS_QUERY_PREFIX] });
      queryClient.invalidateQueries({ queryKey: [GET_ALL_OBJECTS_OF_TYPE_QUERY_PREFIX] });
    }
  });
};

// Helper functions
function isComponentListProperty(value: any): boolean {
  if (!value) return false;
  
  // Single permId - should be a string with a specific format (timestamp-number)
  if (typeof value === 'string') {
    // Check if it looks like a permId (has timestamp format followed by dash and number)
    // PermIds typically look like: 20251028024642022-252
    const permIdPattern = /^\d{17}-\d+$/;
    return permIdPattern.test(value);
  }
  
  // Array of permIds
  if (Array.isArray(value) && value.length > 0) {
    return value.every(item => {
      if (typeof item !== 'string') return false;
      const permIdPattern = /^\d{17}-\d+$/;
      return permIdPattern.test(item);
    });
  }
  
  return false;
}

function normalizeToArray(value: any): string[] {
  if (!value) return [];
  if (typeof value === 'string') {
    // Only include if it looks like a permId
    const permIdPattern = /^\d{17}-\d+$/;
    return permIdPattern.test(value) ? [value] : [];
  }
  if (Array.isArray(value)) {
    return value.filter(item => {
      if (typeof item !== 'string') return false;
      const permIdPattern = /^\d{17}-\d+$/;
      return permIdPattern.test(item);
    });
  }
  return [];
}