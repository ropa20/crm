// pages/coachingSystem/student/index.tsx
"use client";

import React, { useEffect, useState } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faUserPlus } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import apiClient from "../../utils/apiClient";

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Reg Date", accessor: "regDate" },
];

const StudentPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);

  const [batchOptions, setBatchOptions] = useState<{ label: string; value: string }[]>([]);

  // fetch students
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const resp = await apiClient.get("/api/students");
      setData(resp.data);
    } catch (e) {
      console.error(e);
      setError("Failed to load students.");
    } finally {
      setLoading(false);
    }
  };

  // fetch batches
  const fetchBatches = async () => {
    try {
      const resp = await apiClient.get<{ _id: string; name: string }[]>("/api/batch");
      setBatchOptions(resp.data.map(b => ({ label: b.name, value: b._id })));
    } catch (e) {
      console.error("Failed to load batches", e);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchBatches();
  }, []);

  const handleView = (item: any) => router.push(`/coachingSystem/student/${item._id}`);

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const handleDelete = async () => {
    if (!selectedItem) return;
    try {
      await apiClient.delete(`/api/students?id=${selectedItem._id}`);
      setData(d => d.filter(s => s._id !== selectedItem._id));
    } catch (e) {
      console.error(e);
    } finally {
      setShowModal(false);
    }
  };

  // assign to batch
  const handleAssign = async (studentId: string, batchName: string, batchId: string) => {
    try {
      await apiClient.put(`/api/students?id=${studentId}`, {
        batch: { id: batchId, name: batchName },
      });
      fetchStudents();
    } catch (e) {
      console.error("Assign failed", e);
      alert("Failed to assign batch");
    }
  };

  const renderActions = (item: any) => (
    <div className="flex items-center gap-2">
      {checkButtonVisibility(permissions, "student", "edit") && (
          <select
            // if they already had one, defaultValue picks it up; otherwise blank
            defaultValue={item.batch?.id || ""}
            onChange={(e) => {
              const batchId = e.target.value;
              if (!batchId) return;
              const batchName = e.target.options[e.target.selectedIndex].text;
              handleAssign(item._id, batchName, batchId);
            }}
            className="border rounded p-1 text-sm"
          >
            <option value="">{item.batch?.id ? `${item?.batch?.name}` : "Assign…"}</option>
            {batchOptions.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
      )}

      {checkButtonVisibility(permissions, "student", "delete") && (
        <button
          className="h-5 w-5 text-red-600"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </div>
  );

  if (loading) return <Loader />;

  return (
    <RouteGuard requiredPermission="student">
      <div className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-deepblue">Students</h1>
          {checkButtonVisibility(permissions, "student", "add") && (
            <Link
              href="/coachingSystem/student/add"
              className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen text-white px-4 py-2 rounded-lg"
            >
              + Add Student
            </Link>
          )}
        </div>

        {error && <p className="text-red-600 mb-4">{error}</p>}

        <Table
          data={data}
          columns={columns}
          actions={renderActions}
          handleView={handleView}
        />

        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default StudentPage;
