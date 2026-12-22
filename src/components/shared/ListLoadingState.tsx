import { Spinner } from "@heroui/react";

/**
 * What a list page shows instead of its table while its items are loading or when they couldn't be
 * loaded, so an empty table doesn't say "No items found" meanwhile. Returns null once they are loaded.
 * @param title - The page title, shown above the spinner or error.
 * @param itemsName - What the list shows, e.g. "objects", used in the messages.
 * @param query - The query that loads the items.
 */
export const ListLoadingState = ({
  title,
  itemsName,
  query,
}: {
  title: string;
  itemsName: string;
  query: { isLoading: boolean; isError: boolean; error: Error | null };
}) => {
  if (query.isError) {
    return (
      <>
        <h2>{title}</h2>
        <p className="text-center mt-12 text-danger">
          The {itemsName} could not be loaded: {(query.error?.message ?? "").split(" (Context:")[0]}
        </p>
      </>
    );
  }
  if (query.isLoading) {
    return (
      <>
        <h2>{title}</h2>
        <div className="flex justify-center py-10">
          <Spinner label={`Loading ${itemsName}...`} />
        </div>
      </>
    );
  }
  return null;
};
