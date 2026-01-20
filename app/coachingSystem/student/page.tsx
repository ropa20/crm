"use client";
import React, { Suspense, useEffect, useState, useCallback } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faCalendarCheck } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import Loader from "../../components/loader";
import apiClient from "../../utils/apiClient";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";

interface Schedule { 
  day: string; 
  time: string; 
}

interface Batch { 
  _id: string; 
  name: string; 
  schedule?: Schedule[]; // can be empty or undefined for slot-only batches
}

interface StudentBatch { 
  id: string; 
  name: string; 
  schedules: Schedule[]; 
}

interface Assignment { 
  batchId: string; 
  schedule?: Schedule;           // recurring weekly (if exists)
  slotId?: string;               // one-time slot
  slotInfo?: { date: string; timeSlot: string };
}

interface Booking { 
  _id: string; 
  course: string; 
  slotInfo: { date: string; timeSlot: string }; 
  status: string;
  paymentDetails?: any;
}

interface EnhancedStudent { 
  email: string; 
  _id: string; 
  name: string; 
  phoneNumber: string; 
  regDate: string; 
  batches?: StudentBatch[]; 
  source?: string;
  paymentStatus?: string;
  bookingCount: number;
  bookings: Booking[];
  sourceDisplay: string;
}

interface AvailableSlot {
  _id: string;
  batchId: string;
  date: string;           // e.g. "2026-01-21"
  startTime: string;      // e.g. "20:30"
  endTime: string;        // e.g. "22:00"
  display: string;        // e.g. "2026-01-21 08:30 pm to 10:00 pm"
  isBooked: boolean;
  currentBookings: number;
  maxCapacity: number;
}

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Reg Date", accessor: "regDate" },
  { header: "Bookings", accessor: "bookingCount" },
  { header: "Source", accessor: "sourceDisplay" },
];

const StudentPageContent: React.FC = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [students, setStudents] = useState<EnhancedStudent[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [toDelete, setToDelete] = useState<EnhancedStudent | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [studentForAssign, setStudentForAssign] = useState<EnhancedStudent | null>(null);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedAssignments, setSelectedAssignments] = useState<Assignment[]>([]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await apiClient.get("/api/students");
      const studentsData = resp.data || resp;

      const studentsWithBookings = await Promise.all(
        studentsData.map(async (student: any) => {
          try {
            const bookingsResp = await apiClient.get(`/api/bookings?studentId=${student._id}`);
            const bookings = bookingsResp.data?.bookings || bookingsResp.data || [];
            return {
              ...student,
              bookingCount: bookings.length,
              bookings: bookings.slice(0, 3),
              sourceDisplay: student.source === "phonepe_payment" ? "PhonePe Auto" :
                            student.source === "application" ? "Application" : "Manual"
            };
          } catch {
            return {
              ...student,
              bookingCount: 0,
              bookings: [],
              sourceDisplay: "Manual"
            };
          }
        })
      );

      setStudents(studentsWithBookings);
    } catch (err) {
      setError("Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, [refreshKey]);

  const fetchBatches = async () => {
    try {
      const resp = await apiClient.get<Batch[]>("/api/batch");
      setBatches(resp.data);
    } catch { }
  };

  // Fetch available date-specific slots whenever selected batches change
  useEffect(() => {
    if (assignOpen && selectedBatchIds.length > 0) {
      const fetchSlots = async () => {
        try {
          const resp = await apiClient.get("/api/slots/available", {
            params: { batchIds: selectedBatchIds.join(",") }
          });
          setAvailableSlots(resp.data || []);
        } catch (err) {
          console.error("Failed to load slots:", err);
          setAvailableSlots([]);
        }
      };
      fetchSlots();
    } else {
      setAvailableSlots([]);
    }
  }, [assignOpen, selectedBatchIds]);

  const toggleBatch = (id: string) => {
    setSelectedBatchIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    setSelectedAssignments(prev => prev.filter(a => a.batchId !== id));
  };

  const toggleRecurringSchedule = (batchId: string, sched: Schedule) => {
    setSelectedAssignments(prev => {
      const exists = prev.some(
        a => a.batchId === batchId &&
             a.schedule?.day === sched.day &&
             a.schedule?.time === sched.time
      );
      if (exists) {
        return prev.filter(a => !(
          a.batchId === batchId &&
          a.schedule?.day === sched.day &&
          a.schedule?.time === sched.time
        ));
      }
      return [...prev, { batchId, schedule: sched }];
    });
  };

  const toggleSlot = (batchId: string, slot: AvailableSlot) => {
    setSelectedAssignments(prev => {
      const exists = prev.some(a => a.batchId === batchId && a.slotId === slot._id);
      if (exists) {
        return prev.filter(a => !(a.batchId === batchId && a.slotId === slot._id));
      }
      return [
        ...prev,
        {
          batchId,
          slotId: slot._id,
          slotInfo: {
            date: slot.date,
            timeSlot: `${slot.startTime} to ${slot.endTime}`
          }
        }
      ];
    });
  };

  const handleAssign = async () => {
    if (!studentForAssign || selectedAssignments.length === 0) {
      alert("Please select at least one batch/slot");
      return;
    }

    try {
      // 1. Save recurring schedules (if any)
      const groupedRecurring = selectedAssignments.reduce(
        (acc: Record<string, Schedule[]>, cur) => {
          if (cur.schedule) {
            if (!acc[cur.batchId]) acc[cur.batchId] = [];
            acc[cur.batchId].push(cur.schedule);
          }
          return acc;
        },
        {}
      );

      const batchPayload = Object.entries(groupedRecurring).map(([id, schedules]) => {
        const batch = batches.find(b => b._id === id)!;
        return { id, name: batch.name, schedules };
      });

      if (batchPayload.length > 0) {
        await apiClient.put(`/api/students?id=${studentForAssign._id}`, {
          batches: batchPayload,
        });
      }

      // 2. Create bookings for selected date-specific slots
      for (const assignment of selectedAssignments) {
        if (assignment.slotId && assignment.slotInfo) {
          const batch = batches.find(b => b._id === assignment.batchId)!;

          const bookingPayload = {
            studentId: studentForAssign._id,
            batchId: assignment.batchId,
            course: batch.name,
            slotId: assignment.slotId,
            slotInfo: assignment.slotInfo,
            name: studentForAssign.name,
            phoneNumber: studentForAssign.phoneNumber,
            email: studentForAssign.email || "",
            paymentDetails: {
              method: "BATCH_ASSIGNMENT",
              amount: 0,
              status: "confirmed",
              transactionId: `BATCH-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
          };

          await apiClient.post("/api/bookings", bookingPayload);
        }
      }

      await fetchStudents();
      setAssignOpen(false);
      alert("Success! Selected batches & slots assigned.");
      
    } catch (error: any) {
      console.error("Assignment failed:", error);
      alert(`Error: ${error.response?.data?.error || error.message || "Unknown error"}`);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchBatches();
    const interval = setInterval(fetchStudents, 30000);
    return () => clearInterval(interval);
  }, [fetchStudents]);

  const handleRefresh = () => setRefreshKey(prev => prev + 1);

  const openDelete = (s: EnhancedStudent) => {
    setToDelete(s);
    setShowDeleteModal(true);
  };

  const openAssign = (s: EnhancedStudent) => {
    setStudentForAssign(s);
    const exist = s.batches || [];
    setSelectedBatchIds(exist.map(b => b.id));
    
    const flatAssignments: Assignment[] = exist.flatMap(b =>
      b.schedules.map(sch => ({ batchId: b.id, schedule: sch }))
    );
    setSelectedAssignments(flatAssignments);
    setAssignOpen(true);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    await apiClient.delete(`/api/students?id=${toDelete._id}`);
    setStudents(prev => prev.filter(s => s._id !== toDelete._id));
    setShowDeleteModal(false);
  };

  const actions = (item: EnhancedStudent) => {
    const enrolled = item.batches || [];
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex items-center gap-1 text-xs">
          {item.bookingCount > 0 ? (
            <span className="flex items-center gap-1 text-green-600 font-medium">
              <FontAwesomeIcon icon={faCalendarCheck} className="text-xs" />
              {item.bookingCount} slot{item.bookingCount > 1 ? 's' : ''}
            </span>
          ) : (
            <span className="text-gray-500">No bookings</span>
          )}
        </div>

        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          item.source === 'phonepe_payment' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-blue-100 text-blue-800'
        }`}>
          {item.sourceDisplay}
        </span>

        {checkButtonVisibility(permissions, "student", "edit") && (
          <button
            onClick={() => openAssign(item)}
            className={`underline text-sm hover:no-underline ${
              enrolled.length > 0 ? "text-green-600" : "text-blue-600"
            }`}
          >
            {enrolled.length > 0 
              ? enrolled.map(b => b.name).join(", ").slice(0, 20) + (enrolled.length > 1 ? "..." : "")
              : "Assign batches & slots"}
          </button>
        )}

        {checkButtonVisibility(permissions, "student", "delete") && (
          <button
            className="h-5 w-5 text-red-600 hover:text-red-800"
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
          <div>
            <h1 className="text-2xl font-bold">Students ({students.length})</h1>
            <p className="text-sm text-gray-600 mt-1">
              Auto-refresh every 30s • <button onClick={handleRefresh} className="text-blue-600 underline hover:no-underline text-xs">Refresh now</button>
            </p>
          </div>
          
          {checkButtonVisibility(permissions, "student", "add") && (
            <Link
              href="/coachingSystem/student/add"
              className="bg-gradient-to-r from-blue-900 to-blue-700 hover:from-green-900 hover:to-green-700 text-white px-4 py-2 rounded-lg text-sm transition"
            >
              + Add Student
            </Link>
          )}
        </div>
        
        {error && <p className="text-red-600 mb-4 p-3 bg-red-50 rounded">{error}</p>}

        <Table
          data={students}
          columns={columns}
          //@ts-ignore
          actions={actions}
          //@ts-ignore
          handleView={(i: EnhancedStudent) => router.push(`/coachingSystem/student/${i._id}`)}
        />

        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {/* Assign Modal */}
        {assignOpen && studentForAssign && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6">
                  Assign Batches & Slots - {studentForAssign.name}
                </h2>

                {/* Batch Selection */}
                <div className="mb-6">
                  <h3 className="font-semibold mb-3">Select Batches</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {batches.map(b => (
                      <label key={b._id} className="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mr-3 w-5 h-5"
                          checked={selectedBatchIds.includes(b._id)}
                          onChange={() => toggleBatch(b._id)}
                        />
                        <span className="font-medium">{b.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {selectedBatchIds.length > 0 && (
                  <div className="space-y-6">
                    {selectedBatchIds.map(id => {
                      const batch = batches.find(b => b._id === id);
                      if (!batch) return null;

                      const batchSlots = availableSlots.filter(s => s.batchId === id);
                      const hasRecurring = (batch.schedule?.length ?? 0) > 0;

                      return (
                        <div key={id} className="border rounded-lg p-5 bg-gray-50">
                          <h3 className="font-bold text-lg mb-4">{batch.name}</h3>

                          {hasRecurring && (
                            <div className="mb-6">
                              <h4 className="text-sm font-semibold text-gray-700 mb-3">Recurring Weekly Schedules</h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {batch.schedule!.map((s, i) => (
                                  <label key={i} className="flex items-center p-3 border rounded hover:bg-white cursor-pointer">
                                    <input
                                      type="checkbox"
                                      className="mr-3 w-5 h-5"
                                      checked={selectedAssignments.some(
                                        a => a.batchId === id && 
                                             a.schedule?.day === s.day && 
                                             a.schedule?.time === s.time
                                      )}
                                      onChange={() => toggleRecurringSchedule(id, s)}
                                    />
                                    <span>{s.day} @ {s.time}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Date-Specific Slots (always shown for slot-only batches) */}
                          <div>
                            <h4 className="text-sm font-semibold text-gray-700 mb-3">
                              {hasRecurring ? "Available Date-Specific Slots" : "Available Slots"}
                            </h4>
                            {batchSlots.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {batchSlots.map(slot => (
                                  <label
                                    key={slot._id}
                                    className={`flex items-center p-4 border rounded-lg cursor-pointer transition ${
                                      slot.isBooked 
                                        ? 'bg-gray-100 opacity-60 cursor-not-allowed' 
                                        : 'hover:bg-blue-50'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="mr-4 w-5 h-5"
                                      disabled={slot.isBooked}
                                      checked={selectedAssignments.some(
                                        a => a.batchId === id && a.slotId === slot._id
                                      )}
                                      onChange={() => toggleSlot(id, slot)}
                                    />
                                    <div>
                                      <div className="font-medium">{slot.display}</div>
                                      <div className="text-xs text-gray-500 mt-1">
                                        {slot.currentBookings}/{slot.maxCapacity} booked
                                      </div>
                                    </div>
                                  </label>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-500 text-center py-8 italic">
                                No available slots found for this batch
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end gap-4 mt-8 pt-6 border-t">
                  <button
                    onClick={() => setAssignOpen(false)}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAssign}
                    disabled={selectedAssignments.length === 0}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Save Assignments ({selectedAssignments.length})
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
};

const StudentPage = () => (
  <Suspense fallback={<div className="p-8 text-center">Loading students...</div>}>
    <StudentPageContent />
  </Suspense>
);

export default StudentPage;