"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Table from "@/app/components/table"; // your generic table
import apiClient from "@/app/utils/apiClient";
import { faEye, faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import DeleteModal from "@/app/components/deletemodel";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";

const columns = [
  { header: "Date", accessor: "date", type: "date"},
];

export default function AttendanceIndex() {
  const router = useRouter();
  const { permissions } = usePermissions();
  
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get("/api/attendance")
      .then((res) => setRecords(res.data))
      .finally(() => setLoading(false));
  }, []);

    const openDeleteModal = (item: any) => {
      setSelectedItem(item);
      setShowModal(true);
    };
    const handleDelete = async () => {
      if (!selectedItem) return;
      try {
        await apiClient.delete(`/api/attendance?id=${selectedItem._id}`);
        setRecords(d => d.filter(s => s._id !== selectedItem._id));
      } catch (e) {
        console.error(e);
      } finally {
        setShowModal(false);
      }
    };

  const renderActions = (row: any) => (
    <>
    <button
        className="h-5 w-5 text-blue-600"
        onClick={() => router.push(`/coachingSystem/attendance/${row._id}`)}
    >
      <FontAwesomeIcon icon={faEye} />
    </button>
    <button
        className="h-5 w-5 text-red-600"
        onClick={() => openDeleteModal(row)}
    >
        <FontAwesomeIcon icon={faTrashCan} />
    </button>
    </>
   );

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Attendance Records</h1>
        <button
          className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-4 py-2 rounded"
          onClick={() => router.push("/coachingSystem/attendance/add")}
        >
          <FontAwesomeIcon icon={faPlus} className="mr-2" />
          New Sheet
        </button>
      </div>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <Table
          data={records}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
        />
      )}
       <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
       />
    </div>
  );
}
