"use client";

import { useEffect, useState } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faClock } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc"; // assuming you have this util
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import apiClient from "../../utils/apiClient";
import router from "next/router";

// Updated columns for Slots
const columns = [
  { header: "Course", accessor: "course", render: (item: any) => (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold
      ${item.course === "IELTS" ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"}
    `}>
      {item.course}
    </span>
  )},
  { header: "Date", accessor: "date", type: "date" },
  
  { header: "Time Slot", accessor: "timeSlot" },
  { header: "Status", accessor: "isActive", render: (item: any) => (
    <span className={`px-3 py-1 rounded-full text-xs font-medium
      ${item.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}
    `}>
      {item.isActive ? "Active" : "Inactive"}
    </span>
  )},
];

const SlotPage = () => {
  const { permissions } = usePermissions();
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Fetch all slots
  const fetchSlots = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/api/slot"); // Adjust endpoint as per your backend
      setSlots(response.data.slots || response.data);
    } catch (err) {
      console.error("Error fetching slots:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  // Delete slot
  const handleDelete = async () => {
    if (!selectedSlot) return;

    try {
      await apiClient.delete(`/api/slot?id=${selectedSlot._id}`);
      setSlots(slots.filter((slot) => slot._id !== selectedSlot._id));
      setShowDeleteModal(false);
      setSelectedSlot(null);
    } catch (err) {
      console.error("Error deleting slot:", err);
      alert("Failed to delete slot");
    }
  };

  const openDeleteModal = (slot: any) => {
    setSelectedSlot(slot);
    setShowDeleteModal(true);
  };

  const renderActions = (slot: any) => (
    <>
      {checkButtonVisibility(permissions, "slots", "delete") && (
        <button
          onClick={() => openDeleteModal(slot)}
          className="text-red-600 hover:text-red-800 transition"
          title="Delete Slot"
        >
          <FontAwesomeIcon icon={faTrashCan} className="w-5 h-5" />
        </button>
      )}
    </>
  );

  if (loading) return <Loader />;

  const canAdd = checkButtonVisibility(permissions, "slots", "add");
  const canDelete = checkButtonVisibility(permissions, "slots", "delete");

  return (
    <RouteGuard requiredPermission="slots">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            <FontAwesomeIcon icon={faClock} className="text-3xl text-deepblue" />
            <h1 className="text-3xl font-bold text-deepblue">Manage Slots</h1>
          </div>

          {canAdd && (
            <Link
              href="/leadSystem/slots/add"
              className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-800 hover:to-parrotgreen 
                       text-white font-medium px-8 py-4 rounded-xl shadow-lg transition transform hover:scale-105"
            >
              + Add New Slot
            </Link>
          )}
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white p-6 rounded-xl shadow">
            <h3 className="text-lg font-semibold">IELTS Slots</h3>
            <p className="text-3xl font-bold mt-2">
              {slots.filter(s => s.course === "IELTS").length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 rounded-xl shadow">
            <h3 className="text-lg font-semibold">German Slots</h3>
            <p className="text-3xl font-bold mt-2">
              {slots.filter(s => s.course === "GERMAN").length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white p-6 rounded-xl shadow">
            <h3 className="text-lg font-semibold">Total Active</h3>
            <p className="text-3xl font-bold mt-2">
              {slots.filter(s => s.isActive).length}
            </p>
          </div>
        </div>

        {/* Slots Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-800">All Time Slots</h2>
          </div>
          <div className="overflow-x-auto">
            <Table
              data={slots}
              //@ts-ignore
              columns={columns}
              actions={canDelete ? renderActions : undefined}
              //@ts-ignore
              onRowClick={(item) => router.push(`/leadSystem/slots/${item._id}`)} // optional edit view
            />
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <DeleteModal
          show={showDeleteModal}
          //@ts-ignore
          title="Delete Slot"
          message={`Are you sure you want to delete the slot for <strong>${selectedSlot?.course}</strong> on <strong>${selectedSlot?.date} at ${selectedSlot?.timeSlot}</strong>?`}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default SlotPage;