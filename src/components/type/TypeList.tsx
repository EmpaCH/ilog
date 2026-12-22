import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import openbis from "@openbis/openbis.esm";
import { List } from "../shared/list";
import { ListLoadingState } from "../shared/ListLoadingState";
import { MessageModal } from "../shared/messageModal";
import { Column, TypeRow } from "../shared/list.types";
import { useGetIlogObjectTypes } from "../../apis/type/useGetIlogObjectTypes";
import { useDeleteObjectType } from "../../apis/type/useDeleteObjectType";
import { categoryLabels, getTypeCategory } from "../../apis/shared/category";

export const TypeList = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const res = useGetIlogObjectTypes();
  const deletion = useDeleteObjectType();
  const types = res.data ? [...res.data] : [];

  const onDelete = async (
    permId: openbis.EntityTypePermId | openbis.SamplePermId,
  ) => {
    const code = permId.getPermId();
    // Prevent deletion if any other type uses this as its baseType
    const dependents = types.filter((t) => {
      if (t.getCode() === code) return false;
      const meta = t.getMetaData() || {};
      return meta.baseType === code || meta["baseType"] === code;
    });

    if (dependents.length > 0) {
      setMessage(`Cannot delete '${code}': used as base type by ${dependents.map(d => d.getCode()).join(", ")}`);
      setIsSuccess(false);
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 3000);
      return;
    }

    try {
      await deletion.mutateAsync(permId.getPermId());
      setMessage(`Type '${code}' deleted successfully.`);
      setIsSuccess(true);
    } catch (err: any) {
      const msg = err?.message || (typeof err === "string" ? err : "Unknown error");
      setMessage(msg.replace(/\s*\([^)]*\)/g, ""));
      setIsSuccess(false);
    } finally {
      setShowMessage(true);
      setTimeout(() => {
        setShowMessage(false);
      }, 3000);
    }
  };

  const onEdit = async (
    code: string,
  ) => {
    const type = types.find((t) => t.getCode() === code);
    if (type) {
      navigate({
        to: `/types/creator?mode=edit&objecttypecode=${type.getCode()}`,
      });
    } else {
      setMessage(`Type with code '${code}' not found.`);
      setIsSuccess(false);
      setShowMessage(true);
      setTimeout(() => {
        setShowMessage(false);
      }, 3000);
    }
  };

  const onView = async (
    code: string,
  ) => {
    const type = types.find((t) => t.getCode() === code);
    if (type) {
      navigate({
        to: `/types/creator?mode=view&objecttypecode=${type.getCode()}`,
      });
    } else {
      setMessage(`Type with code '${code}' not found.`);
      setIsSuccess(false);
      setShowMessage(true);
      setTimeout(() => {
        setShowMessage(false);
      }, 3000);
    }
  };

  const columns: Column[] = [
    {
      key: "name",
      name: "Name",
      sorting: true,
      align: "start",
      filterable: true,
    },
    {
      key: "prefix",
      name: "Prefix",
      sorting: true,
      align: "start",
      filterable: true,
    },
    {
      key: "baseType",
      name: "Category",
      sorting: true,
      align: "start",
      filterable: true,
    },
    {
      key: "btns",
      name: "",
      sorting: false,
      align: "end",
      filterable: false,
    },
  ];

  const rows: TypeRow[] = types.map((type: openbis.SampleType) => {
    return {
      permId: type.getPermId(),
      // Hidden: used to open and delete the type
      code: type.getCode(),
      name: type.getCode(),
      prefix: type.getGeneratedCodePrefix(),
      baseType: categoryLabels[getTypeCategory(type)] ?? "Unknown",
    };
  });

  // Wait for the types instead of showing an empty table meanwhile
  if (res.isLoading || res.isError) {
    return <ListLoadingState title="Type List" itemsName="types" query={res} />;
  }

  return (
    <>
      <h2>Type List</h2>
      <List
        columns={columns}
        rows={rows}
        idColumn="name"
        hiddenCode
        navigatePath="/types/creator"
        onDelete={onDelete}
        onEdit={onEdit}
        onView={onView}
      />
      <MessageModal
        message={message}
        isOpen={showMessage}
        isSuccess={isSuccess}
      />
    </>
  );
};
