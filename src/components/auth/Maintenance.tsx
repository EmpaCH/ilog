import React from "react";
import { Button } from "@heroui/react";
// Lab 205 migration only: useApplyComponentLocationFixes and useCheckComponentLocations (component
// locations), and the Lab205LogbookTypes import (logbook entry types). See docs/lab205-migration.md.
import {
  useApplyComponentLocationFixes,
  useApplyElnRegistrations,
  useCheckComponentLocations,
  useCheckElnRegistrations,
} from "../../apis/maintenance/useMaintenance";
import { Lab205LogbookTypes } from "./Lab205LogbookTypes";

const errorText = (error: Error | null) => error?.message ?? String(error);

/**
 * Settings section with one-off maintenance actions. Each action is checked first, listing what
 * would change, and only applied when the admin confirms it.
 */
export const Maintenance: React.FC = () => (
  <div className="pb-8">
    <h3 className="text-left mb-2">Maintenance</h3>
    <div className="flex flex-col gap-6">
      {/* Lab 205 migration only */}
      <ComponentLocations />
      <ElnRegistrations />
      {/* Lab 205 migration only */}
      <Lab205LogbookTypes />
    </div>
  </div>
);

// ---- Lab 205 migration only: component locations. Delete from here to the matching end marker
// (see docs/lab205-migration.md).

const ComponentLocations: React.FC = () => {
  const check = useCheckComponentLocations();
  const apply = useApplyComponentLocationFixes();
  const plan = check.data;

  return (
    <div className="text-left">
      <h4 className="font-semibold mb-1">Component locations</h4>
      <p className="text-sm text-gray-600 mb-2">
        Older iLog versions wrote the instrument's code instead of its permId into the LOCATION of
        components. Such components are not listed on the instrument's page and are not recognised as
        attached. This writes the instrument's permId instead. Components whose code matches no
        instrument, or several in different spaces, are only listed: fix them by hand.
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
        Check component locations
      </Button>
      {check.isError && <p className="text-sm text-red-500 mt-2">The check failed: {errorText(check.error)}</p>}
      {plan && (
        <div className="mt-3 text-sm">
          {plan.fixes.length === 0 && plan.unresolved.length === 0 && (
            <p>All component locations hold a permId. Nothing to fix.</p>
          )}
          {plan.fixes.length > 0 && !apply.isSuccess && (
            <>
              <p className="mb-1">{plan.fixes.length} component(s) can be fixed:</p>
              <ul className="list-disc pl-6 mb-2">
                {plan.fixes.map((fix) => (
                  <li key={fix.componentPermId}>
                    {fix.componentCode}: {fix.oldValue} → {fix.instrumentCode} ({fix.instrumentPermId})
                  </li>
                ))}
              </ul>
              <Button
                size="sm"
                color="primary"
                isLoading={apply.isPending}
                onPress={() => apply.mutate(plan.fixes)}
              >
                Fix {plan.fixes.length} component(s)
              </Button>
            </>
          )}
          {apply.isSuccess && <p className="text-green-600">Fixed {plan.fixes.length} component(s).</p>}
          {apply.isError && <p className="text-red-500 mt-2">The fix failed: {errorText(apply.error)}</p>}
          {plan.unresolved.length > 0 && (
            <>
              <p className="mt-3 mb-1">{plan.unresolved.length} component(s) need to be fixed by hand:</p>
              <ul className="list-disc pl-6">
                {plan.unresolved.map((item) => (
                  <li key={item.componentPermId}>
                    {item.componentCode} ({item.componentPermId}): {item.value}: {item.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ---- End of Lab 205 migration only: component locations

const ElnRegistrations: React.FC = () => {
  const check = useCheckElnRegistrations();
  const apply = useApplyElnRegistrations();
  const missing = check.data;

  return (
    <div className="text-left">
      <h4 className="font-semibold mb-1">Types in the ELN</h4>
      <p className="text-sm text-gray-600 mb-2">
        The ELN only shows object types that have an entry in its settings. Types created or saved in
        iLog's Types page get one, but types set as Instrument or Component here, or created by older
        iLog versions, may not. This adds an entry with the default settings to the iLog types that
        lack one. Existing entries are not changed.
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
        Check types in the ELN
      </Button>
      {check.isError && <p className="text-sm text-red-500 mt-2">The check failed: {errorText(check.error)}</p>}
      {missing && (
        <div className="mt-3 text-sm">
          {missing.length === 0 && <p>All iLog types are registered in the ELN. Nothing to do.</p>}
          {missing.length > 0 && !apply.isSuccess && (
            <>
              <p className="mb-1">{missing.length} type(s) are not registered:</p>
              <ul className="list-disc pl-6 mb-2">
                {missing.map((code) => <li key={code}>{code}</li>)}
              </ul>
              <Button
                size="sm"
                color="primary"
                isLoading={apply.isPending}
                onPress={() => apply.mutate(missing)}
              >
                Register {missing.length} type(s)
              </Button>
            </>
          )}
          {apply.isSuccess && <p className="text-green-600">Registered {missing.length} type(s) in the ELN.</p>}
          {apply.isError && <p className="text-red-500 mt-2">Registering failed: {errorText(apply.error)}</p>}
        </div>
      )}
    </div>
  );
};
