import { useMemo } from "react";
import { Autocomplete, AutocompleteItem } from "@heroui/react";
import { useGetCollections } from "../../apis/collection/useGetCollections";

interface CollectionSelectProps {
  label: string;
  // Collection identifier, e.g. "/SPACE/PROJECT/COLLECTION"
  value: string;
  onChange: (identifier: string) => void;
  isRequired?: boolean;
  isReadOnly?: boolean;
  description?: string;
}

/**
 * Searchable picker over all openBIS collections (experiments) visible to the user.
 * Values are collection identifiers, so they can be stored and used across instances.
 */
export const CollectionSelect: React.FC<CollectionSelectProps> = ({
  label,
  value,
  onChange,
  isRequired,
  isReadOnly,
  description,
}) => {
  const collections = useGetCollections();

  const items = useMemo(
    () =>
      (collections.data ?? [])
        .map((c) => {
          const id = c.getIdentifier().getIdentifier();
          // ELN collections store their name in $NAME; older ones may use NAME
          const name: string = (c.getProperty("$NAME") || c.getProperty("NAME") || "").trim();
          return { id, name, label: name ? `${name} (${id})` : id };
        })
        // Unnamed collections first (by identifier), then by name ascending
        .sort((a, b) => {
          if (!a.name !== !b.name) return a.name ? 1 : -1;
          return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
        }),
    [collections.data]
  );

  return (
    <Autocomplete
      isRequired={isRequired}
      isReadOnly={isReadOnly}
      isLoading={collections.isLoading}
      label={label}
      description={description}
      placeholder="Type to search..."
      className="form-field"
      defaultItems={items}
      isVirtualized={false}
      selectedKey={value || null}
      onSelectionChange={(key) => onChange(key?.toString() ?? "")}
    >
      {(item) => (
        <AutocompleteItem
          key={item.id}
          textValue={item.label}
          classNames={{ base: "py-2", title: "leading-snug break-words" }}
        >
          {item.name ? (
            <>
              <span className="font-semibold">{item.name}</span> ({item.id})
            </>
          ) : (
            item.id
          )}
        </AutocompleteItem>
      )}
    </Autocomplete>
  );
};
