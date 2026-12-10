import { createFileRoute } from "@tanstack/react-router";
import { ImportTypesToIlog } from "../../components/auth/ImportTypesToIlog";
import { AdminOnly } from "../../components/shared/AdminOnly";

export const Route = createFileRoute("/_auth/settings")({
  component: () => (
    <AdminOnly>
      <div className="md-size-div">
        <h2>Settings</h2>
        <ImportTypesToIlog />
      </div>
    </AdminOnly>
  ),
});
