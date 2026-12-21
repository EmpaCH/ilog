import React, { useState, useReducer } from "react";
import {
  Button,
  Input,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@heroui/react";
import SearchIcon from "@mui/icons-material/Search";
import openbis from "@openbis/openbis.esm";
import { useGetLocationTypeCodes } from "../../apis/type/useGetLocationTypeCodes";
import { useGetLocationPropertyProblem } from "../../apis/type/useGetLocationPropertyProblem";
import { useGetAllObjectTypes } from "../../apis/type/useGetAllObjectTypes";
import { useRemoveObjectTypeFromIlog } from "../../apis/type/useRemoveObjectTypeFromIlog";
import { useSetObjectTypeCategory } from "../../apis/type/useSetObjectTypeCategory";
import {
  categoryLabels,
  componentCategory,
  getMissingRequiredProperties,
  getTypeCategory,
  instrumentCategory,
  locationCategory,
  logbookEntryCategory,
} from "../../apis/shared/category";

const generalListFilter = "general";
const initialFilterState: Record<string, string> = { [generalListFilter]: "" };

// Categories that can be set on this page (logbook entry types are managed in the type creator)
const importableCategories = [instrumentCategory, componentCategory, locationCategory];

export const ImportTypesToIlog: React.FC = () => {
  const allObjectTypes = useGetAllObjectTypes();
  const locationTypeCodes = useGetLocationTypeCodes();
  // Why the existing LOCATION property type can't be used, if it can't: instrument and component
  // types get LOCATION, so they can't be set until this is fixed in openBIS
  const locationProblem = useGetLocationPropertyProblem().data ?? null;
  // Location is not a category on the type but a list on the LOCATION property type
  const categoryOf = (type: openbis.SampleType): string =>
    getTypeCategory(type) || (locationTypeCodes.data?.has(type.getCode()) ? locationCategory : "");
  const isImportedToIlog = (type: openbis.SampleType): boolean =>
    importableCategories.includes(categoryOf(type));
  const getIlogType = (type: openbis.SampleType): string =>
    isImportedToIlog(type) ? categoryLabels[categoryOf(type)] : "-";
  const removeMutation = useRemoveObjectTypeFromIlog();
  const categoryMutation = useSetObjectTypeCategory();
  const [selectedKeys, setSelectedKeys] = useState<Set<string> | "all">(new Set());
  const [_page, setPage] = useState(1);
  const [filter, setFilterValue] = useReducer(
    (state: Record<string, string>, action: { key: string; value: string }) => {
      return { ...state, [action.key]: action.value };
    },
    initialFilterState
  );

  const filteredTypes = (allObjectTypes.data ?? [])
    // Logbook entry types are managed in the type creator, not imported here
    .filter((t) => getTypeCategory(t) !== logbookEntryCategory)
    .filter((t) =>
      t.getCode().toLowerCase().includes((filter[generalListFilter] ?? "").toLowerCase())
    )
    .sort((a, b) => a.getCode().localeCompare(b.getCode()));

  // iLog types that lack a property iLog needs
  const typesMissingProperties = (allObjectTypes.data ?? [])
    .map((t) => ({ type: t, missing: getMissingRequiredProperties(t) }))
    .filter(({ missing }) => missing.length > 0)
    .sort((a, b) => a.type.getCode().localeCompare(b.type.getCode()));

  const selectedCodes =
    selectedKeys === "all"
      ? filteredTypes.map((t) => t.getCode())
      : Array.from(selectedKeys as Set<string>);

  const selectedTypes = filteredTypes.filter((t) =>
    selectedCodes.includes(t.getCode())
  );

  const canRemove = selectedTypes.length > 0 && selectedTypes.every((t) => isImportedToIlog(t));
  // Setting a category is only useful for types that don't have it yet
  const canSetInstrument = !locationProblem && selectedTypes.some((t) => categoryOf(t) !== instrumentCategory);
  const canSetComponent = !locationProblem && selectedTypes.some((t) => categoryOf(t) !== componentCategory);
  const canSetLocation = selectedTypes.some((t) => categoryOf(t) !== locationCategory);

  const onClear = React.useCallback(() => {
    Object.keys(filter).forEach(key => {
      setFilterValue({ key, value: "" });
    });
    setPage(1);
  }, [filter]);

  const onSearchChange = React.useCallback((value?: string) => {
    if (value) {
      setFilterValue({ key: generalListFilter, value: value });
      setPage(1);
    } else {
      setFilterValue({ key: generalListFilter, value: "" });
      setPage(1);
    }
  }, []);

  return (
    <div className="pb-8">
      <h3 className="text-left mb-2">Import Object Types</h3>
      <p className="text-sm text-gray-600 text-left mb-4">
        Set which openBIS object types iLog uses as Instruments, Components or Locations.
      </p>
      {locationProblem && (
        <div className="text-sm text-left mb-4 p-3 rounded-md bg-danger-50 text-danger-800 border border-danger-200">
          <p className="font-semibold">iLog can't use the LOCATION property type of this openBIS instance.</p>
          <p className="my-1">{locationProblem}</p>
          <p>
            iLog stores where instruments and components are, and which instrument a component is attached to,
            as object links in LOCATION. It needs LOCATION to be a property of data type Object that accepts
            objects of any type. Until this is changed in openBIS, types can't be set as Instrument or Component.
          </p>
        </div>
      )}
      {categoryMutation.isError && (
        <p className="text-sm text-left mb-4 text-red-500">
          Setting the category ran into a problem: {categoryMutation.error.message}
        </p>
      )}
      {typesMissingProperties.length > 0 && (
        <div className="text-sm text-left mb-4 p-3 rounded-md bg-warning-50 text-warning-800 border border-warning-200">
          <p className="font-semibold">Some imported types are missing properties that iLog needs.</p>
          <ul className="list-disc pl-5 my-1">
            {typesMissingProperties.map(({ type, missing }) => (
              <li key={type.getCode()}>
                {type.getCode()} ({categoryLabels[getTypeCategory(type)]}): {missing.join(", ")}
              </li>
            ))}
          </ul>
          {typesMissingProperties.some(({ type }) => getTypeCategory(type) === componentCategory) && (
            <p>Without LOCATION, components can't be attached to an instrument and have no location.</p>
          )}
          {typesMissingProperties.some(({ type }) => getTypeCategory(type) === instrumentCategory) && (
            <p>Without LOCATION, the location of instruments can't be recorded.</p>
          )}
          <br/>
          <p>
            To add the LOCATION property, remove the type from iLog here and set it again as Instrument or Component,
            or add the property to the type on the Types page or in the openBIS admin UI.
            (Then, if it was a default ancestor, choose it again in Default Ancestors)
            
          </p>
        </div>
      )}
      {allObjectTypes.isError && <p className="text-center text-red-500">Failed to load object types.</p>}
      {allObjectTypes.data && (
        <Table
          isHeaderSticky
          isStriped
          selectionMode="multiple"
          aria-label="Object Types"
          selectedKeys={selectedKeys}
          classNames={{ wrapper: "max-h-[557px]" }}
          onSelectionChange={(keys) => {
            if (keys === "all") {
              setSelectedKeys(keys);
            } else {
              setSelectedKeys(new Set(Array.from(keys as Set<React.Key>).map(String)));
            }
          }}
          topContentPlacement="outside"
          topContent={
            <div className="flex flex-col gap-4">
              {allObjectTypes.data && (
                <span className="text-default-400 text-small flex justify-start">Total {filteredTypes.length} items</span>
              )}
              <div className="flex justify-between items-center">
                <Input
                  isClearable
                  className="w-full sm:max-w-[44%]"
                  placeholder={`Search by code...`}
                  startContent={<SearchIcon />}
                  value={filter[generalListFilter]}
                  onClear={() => onClear()}
                  onValueChange={onSearchChange}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    color="secondary"
                    isDisabled={!canSetInstrument}
                    isLoading={categoryMutation.isPending}
                    onPress={() => categoryMutation.mutate({ codes: selectedCodes, category: instrumentCategory })}
                  >
                    Set as Instrument
                  </Button>
                  <Button
                    color="warning"
                    isDisabled={!canSetComponent}
                    isLoading={categoryMutation.isPending}
                    onPress={() => categoryMutation.mutate({ codes: selectedCodes, category: componentCategory })}
                  >
                    Set as Component
                  </Button>
                  <Button
                    color="success"
                    isDisabled={!canSetLocation}
                    isLoading={categoryMutation.isPending}
                    onPress={() => categoryMutation.mutate({ codes: selectedCodes, category: locationCategory })}
                  >
                    Set as Location
                  </Button>
                  <Button
                    color="danger"
                    isDisabled={!canRemove}
                    isLoading={removeMutation.isPending}
                    onPress={() => removeMutation.mutate(selectedCodes)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          }
        >
          <TableHeader>
            <TableColumn>Code</TableColumn>
            <TableColumn>Imported as</TableColumn>
            <TableColumn align="end"> </TableColumn>
          </TableHeader>
          <TableBody emptyContent="No object types found">
            {filteredTypes.map((type) => (
              <TableRow key={type.getCode()}>
                <TableCell>{type.getCode()}</TableCell>
                <TableCell>{getIlogType(type)}</TableCell>
                <TableCell>
                  <div className="flex gap-1 min-h-[32px] items-center justify-end">
                    <Button
                      size="sm"
                      color="secondary"
                      variant="light"
                      isDisabled={!!locationProblem || categoryOf(type) === instrumentCategory}
                      onPress={() => categoryMutation.mutate({ codes: [type.getCode()], category: instrumentCategory })}
                    >
                      Set as Instrument
                    </Button>
                    <Button
                      size="sm"
                      color="warning"
                      variant="light"
                      isDisabled={!!locationProblem || categoryOf(type) === componentCategory}
                      onPress={() => categoryMutation.mutate({ codes: [type.getCode()], category: componentCategory })}
                    >
                      Set as Component
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      variant="light"
                      isDisabled={categoryOf(type) === locationCategory}
                      onPress={() => categoryMutation.mutate({ codes: [type.getCode()], category: locationCategory })}
                    >
                      Set as Location
                    </Button>
                    <Button
                      size="sm"
                      color="danger"
                      variant="light"
                      className={isImportedToIlog(type) ? "" : "invisible"}
                      isDisabled={!isImportedToIlog(type)}
                      aria-hidden={!isImportedToIlog(type)}
                      onPress={() => removeMutation.mutate([type.getCode()])}
                    >
                      Remove
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};
