"use client";
import React, { Suspense, useEffect, useState } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import Loader from "../../components/loader";
import apiClient from "../../utils/apiClient";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";

interface Schedule { day: string; time: string; }
interface Batch { _id: string; name: string; schedule: Schedule[]; }
interface StudentBatch { id: string; name: string; schedules: Schedule[]; }
interface Assignment { batchId: string; schedule: Schedule; }

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Reg Date", accessor: "regDate" },
];

const StudentPageContent: React.FC = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [toDelete, setToDelete] = useState<any>(null);

  const [assignOpen, setAssignOpen] = useState(false);
  const [studentForAssign, setStudentForAssign] = useState<any>(null);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedAssignments, setSelectedAssignments] = useState<Assignment[]>([]);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await apiClient.get("/api/students");
      setStudents(resp.data);
    } catch {
      setError("Failed to load students.");
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      const resp = await apiClient.get<Batch[]>("/api/batch");
      setBatches(resp.data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchStudents();
    fetchBatches();
  }, []);

  const openDelete = (s: any) => {
    setToDelete(s);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    await apiClient.delete(`/api/students?id=${toDelete._id}`);
    setStudents(prev => prev.filter(s => s._id !== toDelete._id));
    setShowDeleteModal(false);
  };

  const openAssign = (s: any) => {
    setStudentForAssign(s);
    const exist: StudentBatch[] = s.batches || [];
    setSelectedBatchIds(exist.map(b => b.id));
    const flat: Assignment[] = exist.flatMap(b =>
      b.schedules.map(sch => ({ batchId: b.id, schedule: sch }))
    );
    setSelectedAssignments(flat);
    setAssignOpen(true);
  };

  const toggleBatch = (id: string) => {
    setSelectedBatchIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    setSelectedAssignments(prev => prev.filter(a => a.batchId !== id));
  };

  const toggleSchedule = (batchId: string, sched: Schedule) => {
    setSelectedAssignments(prev => {
      const exists = prev.some(
        a =>
          a.batchId === batchId &&
          a.schedule.day === sched.day &&
          a.schedule.time === sched.time
      );
      if (exists) {
        return prev.filter(
          a =>
            !(
              a.batchId === batchId &&
              a.schedule.day === sched.day &&
              a.schedule.time === sched.time
            )
        );
      }
      return [...prev, { batchId, schedule: sched }];
    });
  };

  const handleAssign = async () => {
    if (!studentForAssign) return;
    try {
      const grouped = selectedAssignments.reduce(
        (acc: Record<string, Schedule[]>, cur) => {
          if (!acc[cur.batchId]) acc[cur.batchId] = [];
          acc[cur.batchId].push(cur.schedule);
          return acc;
        },
        {} as Record<string, Schedule[]>
      );

      const payload: StudentBatch[] = Object.entries(grouped).map(
        ([id, schedules]) => {
          const batch = batches.find(b => b._id === id)!;
          return { id, name: batch.name, schedules };
        }
      );

      await apiClient.put(`/api/students?id=${studentForAssign._id}`, {
        batches: payload,
      });
      await fetchStudents();
      setAssignOpen(false);
    } catch (e) {
      console.error("Assign failed", e);
      alert("Failed to assign batches");
    }
  };

  // ✅ updated actions: assign + delete
  const actions = (item: any) => {
    const enrolled: StudentBatch[] = item.batches || [];
    const names = enrolled.map(b => b.name).join(", ");

    return (
      <div className="flex items-center gap-3">
        {/* Assign / enrolled batches */}
        {enrolled.length > 0 ? (
          <button
            onClick={() => openAssign(item)}
            className="text-green-600 underline text-sm"
          >
            {names}
          </button>
        ) : (
          checkButtonVisibility(permissions, "student", "edit") && (
            <button
              onClick={() => openAssign(item)}
              className="text-blue-600 underline text-sm"
            >
              Assign
            </button>
          )
        )}

        {/* Delete icon */}
        {checkButtonVisibility(permissions, "student", "delete") && (
          <button
            className="h-5 w-5 text-bloodred"
            onClick={() => openDelete(item)}
            title="Delete student"
          >
            <FontAwesomeIcon icon={faTrashCan} />
          </button>
        )}
      </div>
    );
  };

  if (loading) return <Loader />;

  return (
    <RouteGuard requiredPermission="student">
      <div className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Students</h1>
          {checkButtonVisibility(permissions, "student", "add") && (
            <Link
              href="/coachingSystem/student/add"
              className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
            >
              + Add Student
            </Link>
          )}
        </div>
        {error && <p className="text-red-600">{error}</p>}

        <Table
          data={students}
          columns={columns}
          actions={actions}
          handleView={i => router.push(`/coachingSystem/student/${i._id}`)}
        />

        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {assignOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-full max-w-lg space-y-4">
              <h2 className="text-xl font-semibold">Assign Batches & Slots</h2>

              <div className="space-y-2">
                {batches.map(b => (
                  <label key={b._id} className="flex items-center">
                    <input
                      type="checkbox"
                      className="mr-2"
                      checked={selectedBatchIds.includes(b._id)}
                      onChange={() => toggleBatch(b._id)}
                    />
                    {b.name}
                  </label>
                ))}
              </div>

              {selectedBatchIds.length > 0 && (
                <div className="space-y-4">
                  {selectedBatchIds.map(id => {
                    const batch = batches.find(b => b._id === id)!;
                    return (
                      <div key={id} className="border p-2 rounded">
                        <h3 className="font-medium">{batch.name} slots</h3>
                        <div className="grid grid-cols-2 gap-2">
                          {batch.schedule.map((s, i) => (
                            <label key={i} className="flex items-center">
                              <input
                                type="checkbox"
                                className="mr-1"
                                checked={selectedAssignments.some(
                                  a =>
                                    a.batchId === id &&
                                    a.schedule.day === s.day &&
                                    a.schedule.time === s.time
                                )}
                                onChange={() => toggleSchedule(id, s)}
                              />
                              {s.day} @ {s.time}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <button
                  onClick={() => setAssignOpen(false)}
                  className="px-4 py-2 border rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssign}
                  disabled={!selectedAssignments.length}
                  className="px-4 py-2 bg-deepblue text-white rounded disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
};

const StudentPage = () => (
  <Suspense fallback={<div>Loading...</div>}>
    <StudentPageContent />
  </Suspense>
);

export default StudentPage;
