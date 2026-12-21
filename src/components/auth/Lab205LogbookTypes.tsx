import React from "react";
import { Button } from "@heroui/react";
import {
  useApplyLab205LogbookTypes,
  useCheckLab205LogbookTypes,
} from "../../apis/maintenance/useLab205LogbookTypes";

// Lab 205 migration only: delete with lab205LogbookTypes.ts, and remove it from Maintenance.tsx

const errorText = (error: Error | null) => error?.message ?? String(error);

/**
 * Settings → Maintenance section that gives the logbook entry category to the types the old iLog
 * version recognised as logbook entry types (see lab205LogbookTypes.ts).
 */
export const Lab205LogbookTypes: React.FC = () => {
  const check = useCheckLab205LogbookTypes();
  const apply = useApplyLab205LogbookTypes();
  const plan = check.data;

  return (
    <div className="text-left">
      <h4 className="font-semibold mb-1">Logbook entry types (Lab 205)</h4>
      <p className="text-sm text-gray-600 mb-2">
        Older iLog versions recognised logbook entry types by the ILOG_LOGBOOK property. iLog now only
        goes by the type's category, so the entries of a type without it don't show up in the
        logbook. This gives the logbook entry category to the types with ILOG_LOGBOOK that have no
        category. Types with another category are only listed. It also lists the objects in the old
        logbook collection that the logbook won't show.
      </p>
      <Button
        size="sm"
        isLoading={check.isPending}
        isDisabled={apply.isPending}
        onPress={() => {
          apply.reset();
          check.mutate();
        }}
      >
        Check logbook entry types
      </Button>
      {check.isError && <p className="text-sm text-red-500 mt-2">The check failed: {errorText(check.error)}</p>}
      {plan && (
        <div className="mt-3 text-sm">
          <p className="mb-1">
            {plan.alreadyLogbook.length + plan.missing.length + plan.conflicting.length} type(s) have the
            ILOG_LOGBOOK property; {plan.alreadyLogbook.length} of them already as logbook entry type(s).
          </p>
          {plan.missing.length === 0 && plan.conflicting.length === 0 && (
            <p>No type needs to be changed.</p>
          )}
          {plan.missing.length > 0 && !apply.isSuccess && (
            <>
              <p className="mb-1">{plan.missing.length} type(s) have no category:</p>
              <ul className="list-disc pl-6 mb-2">
                {plan.missing.map((code) => <li key={code}>{code}</li>)}
              </ul>
              <Button
                size="sm"
                color="primary"
                isLoading={apply.isPending}
                onPress={() => apply.mutate(plan.missing)}
              >
                Set {plan.missing.length} type(s) as logbook entry types
              </Button>
            </>
          )}
          {apply.isSuccess && (
            <p className="text-green-600">Set {plan.missing.length} type(s) as logbook entry types.</p>
          )}
          {apply.isError && <p className="text-red-500 mt-2">The fix failed: {errorText(apply.error)}</p>}
          {plan.conflicting.length > 0 && (
            <>
              <p className="mt-3 mb-1">{plan.conflicting.length} type(s) have another category and are not changed:</p>
              <ul className="list-disc pl-6">
                {plan.conflicting.map((item) => (
                  <li key={item.code}>{item.code}: {item.category}</li>
                ))}
              </ul>
            </>
          )}
          {plan.collection === null && <p className="mt-3">The old logbook collection doesn't exist on this instance.</p>}
          {plan.collection && (
            <>
              <p className="mt-3 mb-1">
                {plan.collection.identifier} holds {plan.collection.total} object(s).{" "}
                {plan.collection.notListed.length === 0
                  ? "The logbook shows all of them (after the fix above, if any)."
                  : "The logbook won't show these, even after the fix above:"}
              </p>
              {plan.collection.notListed.length > 0 && (
                <ul className="list-disc pl-6">
                  {plan.collection.notListed.map((item) => (
                    <li key={item.typeCode}>{item.typeCode}: {item.count} object(s)</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
