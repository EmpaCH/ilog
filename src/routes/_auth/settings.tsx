import { createFileRoute } from "@tanstack/react-router";
import { ImportTypesToIlog } from "../../components/auth/ImportTypesToIlog";
import { DefaultAncestors } from "../../components/auth/DefaultAncestors";
// import { Maintenance } from "../../components/auth/Maintenance";
import { AdminOnly } from "../../components/shared/AdminOnly";

export const Route = createFileRoute("/_auth/settings")({
  component: () => (
    <AdminOnly>
      <div className="md-size-div">
        <h2>Settings</h2>
        <ImportTypesToIlog />
        <DefaultAncestors />
        {/* <Maintenance /> */}
      </div>
    </AdminOnly>
  ),
});
