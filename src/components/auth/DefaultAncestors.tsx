import React, { useMemo, useState } from "react";
import { Select, SelectItem } from "@heroui/react";
import openbis from "@openbis/openbis.esm";
import { useGetIlogObjectTypes } from "../../apis/type/useGetIlogObjectTypes";
import { useSetDefaultAncestor } from "../../apis/type/useSetDefaultAncestor";
import {
  categoryLabels,
  componentCategory,
  getDefaultAncestor,
  getTypeCategory,
  instrumentCategory,
  logbookEntryCategory,
} from "../../apis/shared/category";

const categories = [instrumentCategory, componentCategory, logbookEntryCategory];
// Key of the "None" option, a code no type is expected to have
const noneKey = "__none__";

/**
 * Settings section to choose, per category, the type preselected as ancestor when a new type of
 * that category is created in the Types page. Its properties are then prefilled in the new type.
 */
export const DefaultAncestors: React.FC = () => {
  const ilogTypes = useGetIlogObjectTypes();
  const setDefaultAncestor = useSetDefaultAncestor();

  return (
    <div className="pb-8">
      <h3 className="text-left mb-2">Default Ancestors</h3>
      <p className="text-sm text-gray-600 text-left mb-4">
        When a new type is created in the Types page, choosing its category preselects this type as
        its ancestor, so the new type starts with the ancestor's properties. The ancestor can still be
        changed or removed for each new type.
      </p>
      {ilogTypes.isError && <p className="text-sm text-left text-red-500">Failed to load the types.</p>}
      {setDefaultAncestor.isError && (
        <p className="text-sm text-left mb-2 text-red-500">
          Failed to set the default ancestor: {setDefaultAncestor.error.message}
        </p>
      )}
      <div className="flex flex-col gap-4 max-w-md">
        {categories.map((category) => (
          <DefaultAncestorSelect
            key={category}
            category={category}
            types={ilogTypes.data}
            isDisabled={ilogTypes.isLoading || setDefaultAncestor.isPending}
            onChange={(code, onError) =>
              setDefaultAncestor.mutate({ category, code: code === noneKey ? "" : code }, { onError })
            }
          />
        ))}
      </div>
    </div>
  );
};

const DefaultAncestorSelect: React.FC<{
  category: string;
  types: openbis.SampleType[] | undefined;
  isDisabled: boolean;
  onChange: (code: string, onError: () => void) => void;
}> = ({ category, types, isDisabled, onChange }) => {
  const saved = getDefaultAncestor(types ?? [], category)?.getCode() ?? noneKey;
  // The choice just made, shown until the reloaded types confirm it
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = chosen ?? saved;
  const selectedKeys = useMemo(() => [selected], [selected]);
  if (chosen !== null && chosen === saved) {
    setChosen(null);
  }

  // Built once per load of the types, so the dropdown gets the same items on every render
  const items = useMemo(
    () => [
      { key: noneKey, label: "None" },
      ...(types ?? [])
        .filter((type) => getTypeCategory(type) === category)
        .map((type) => type.getCode())
        .sort((a, b) => a.localeCompare(b))
        .map((code) => ({ key: code, label: code })),
    ],
    [types, category],
  );

  return (
    <Select
      label={categoryLabels[category]}
      items={items}
      selectedKeys={selectedKeys}
      disallowEmptySelection
      isDisabled={isDisabled}
      onSelectionChange={(keys) => {
        const code = keys === "all" ? noneKey : String(Array.from(keys)[0] ?? noneKey);
        if (code !== selected) {
          setChosen(code);
          // A failed save shows the saved default again
          onChange(code, () => setChosen(null));
        }
      }}
    >
      {(item) => <SelectItem key={item.key}>{item.label}</SelectItem>}
    </Select>
  );
};
