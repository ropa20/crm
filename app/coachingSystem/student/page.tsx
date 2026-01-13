"use client";
import React, { Suspense, useEffect, useState, useCallback } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faCalendarCheck, faClock } from "@fortawesome/free-solid-svg-icons";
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
interface Booking { 
  _id: string; 
  course: string; 
  slotInfo: { date: string; timeSlot: string }; 
  status: string;
  paymentDetails?: any;
}

// ✅ FIXED: Extended Student interface
interface EnhancedStudent extends Student { 
  bookingCount: number;
  bookings: Booking[];
  sourceDisplay: string;
}

interface BaseStudent { 
  _id: string; 
  name: string; 
  phoneNumber: string; 
  regDate: string; 
  batches?: StudentBatch[]; 
  source?: string;
  paymentStatus?: string;
}

type Student = BaseStudent;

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [toDelete, setToDelete] = useState<Student | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [studentForAssign, setStudentForAssign] = useState<Student | null>(null);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedAssignments, setSelectedAssignments] = useState<Assignment[]>([]);

  // ✅ FIXED: Enhanced fetchStudents with proper typing
 // ✅ FIXED: Correct API response typing
const fetchStudents = useCallback(async () => {
  setLoading(true);
  setError(null);
  try {
    // FIXED: /api/students returns array directly, not { data: [...] }
    const resp = await apiClient.get("/api/students");
    const studentsData: Student[] = resp.data || resp; // Handle both cases

    // Enhance each student with booking info
    const studentsWithBookings: EnhancedStudent[] = await Promise.all(
      studentsData.map(async (student): Promise<EnhancedStudent> => {
        try {
          // FIXED: Correct bookings API response typing
          const bookingsResp = await apiClient.get(`/api/bookings?studentId=${student._id}`);
          const bookingsData = bookingsResp.data?.bookings || bookingsResp.data || [];
          const bookings: Booking[] = Array.isArray(bookingsData) ? bookingsData : [];
          console.log("🔍 API Response:", bookingsResp.data);
console.log("📋 Bookings found:", bookingsResp.data?.bookings?.length || 0);
          
          return {
            ...student,
            bookingCount: bookings.length,
            bookings: bookings.slice(0, 3),
            sourceDisplay: (student as any).source === "phonepe_payment" ? "PhonePe Auto" : 
                          (student as any).source === "application" ? "Application" : "Manual"
          } as EnhancedStudent;
        } catch {
          return {
            ...student,
            bookingCount: 0,
            bookings: [],
            sourceDisplay: "Manual"
          } as EnhancedStudent;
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
    } catch { /* ignore */ }
  };

  // ✅ FIXED: Added missing functions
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

  // Auto-refresh every 30 seconds
  useEffect(() => {
    fetchStudents();
    fetchBatches();
    
    const interval = setInterval(() => {
      fetchStudents();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchStudents]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    fetchStudents();
  };

  const openDelete = (s: Student) => {
    setToDelete(s);
    setShowDeleteModal(true);
  };

  const openAssign = (s: Student) => {
    setStudentForAssign(s);
    const exist: StudentBatch[] = s.batches || [];
    setSelectedBatchIds(exist.map(b => b.id));
    const flat: Assignment[] = exist.flatMap(b =>
      b.schedules.map(sch => ({ batchId: b.id, schedule: sch }))
    );
    setSelectedAssignments(flat);
    setAssignOpen(true);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    await apiClient.delete(`/api/students?id=${toDelete._id}`);
    setStudents(prev => prev.filter(s => s._id !== toDelete._id));
    setShowDeleteModal(false);
  };

  // ✅ FIXED: Enhanced actions with proper typing
  const actions = (item: EnhancedStudent) => {
    const enrolled: StudentBatch[] = item.batches || [];
    const bookings: Booking[] = item.bookings || [];

    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        {/* Booking Status */}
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

        {/* Source badge */}
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          item.source === 'phonepe_payment' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-blue-100 text-blue-800'
        }`}>
          {item.sourceDisplay}
        </span>

        {/* Assign batches */}
        {enrolled.length > 0 ? (
          <button
            onClick={() => openAssign(item)}
            className="text-green-600 underline text-sm hover:no-underline"
            title="Edit batches"
          >
            {enrolled.map(b => b.name).join(", ").slice(0, 20)}...
          </button>
        ) : (
          checkButtonVisibility(permissions, "student", "edit") && (
            <button
              onClick={() => openAssign(item)}
              className="text-blue-600 underline text-sm hover:no-underline"
            >
              Assign batches
            </button>
          )
        )}

        {/* Delete */}
        {checkButtonVisibility(permissions, "student", "delete") && (
          <button
            className="h-5 w-5 text-bloodred hover:text-red-700"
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
              Auto-updating from PhonePe payments{' '}
              <button
                onClick={handleRefresh}
                className="text-blue-600 underline hover:no-underline text-xs"
              >
                Refresh now
              </button>
            </p>
          </div>
          
          {checkButtonVisibility(permissions, "student", "add") && (
            <Link
              href="/coachingSystem/student/add"
              className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-4 py-2 rounded-lg text-sm transition duration-200"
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

        {assignOpen && studentForAssign && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-semibold">
                Assign Batches & Slots - {studentForAssign.name}
              </h2>

              <div className="space-y-2">
                {batches.map(b => (
                  <label key={b._id} className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      className="mr-3 w-4 h-4"
                      checked={selectedBatchIds.includes(b._id)}
                      onChange={() => toggleBatch(b._id)}
                    />
                    <span className="font-medium">{b.name}</span>
                  </label>
                ))}
              </div>

              {selectedBatchIds.length > 0 && (
                <div className="space-y-4">
                  {selectedBatchIds.map(id => {
                    const batch = batches.find(b => b._id === id)!;
                    return (
                      <div key={id} className="border p-4 rounded-lg">
                        <h3 className="font-semibold mb-3">{batch.name} slots</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {batch.schedule.map((s, i) => (
                            <label key={i} className="flex items-center p-2 border rounded hover:bg-gray-100 cursor-pointer">
                              <input
                                type="checkbox"
                                className="mr-2 w-4 h-4"
                                checked={selectedAssignments.some(
                                  a => a.batchId === id &&
                                        a.schedule.day === s.day &&
                                        a.schedule.time === s.time
                                )}
                                onChange={() => toggleSchedule(id, s)}
                              />
                              <span className="text-sm">{s.day} @ {s.time}</span>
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
                  className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssign}
                  disabled={!selectedAssignments.length}
                  className="px-6 py-2 bg-deepblue text-white rounded-lg disabled:opacity-50 hover:bg-blue-900 disabled:cursor-not-allowed"
                >
                  Save Assignments ({selectedAssignments.length})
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
  <Suspense fallback={<div>Loading students...</div>}>
    <StudentPageContent />
  </Suspense>
);

export default StudentPage;
