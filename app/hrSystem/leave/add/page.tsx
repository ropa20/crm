"use client";

import React, { Suspense, useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import apiClient from "@/app/utils/apiClient";
import Loader from "@/app/components/loader";
import RouteGuard from "@/app/components/routegaurd";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faPlus,
  faTrash,
  faLeaf,
  faCalendarAlt,
  faUser,
  faSave,
  faExclamationTriangle,
  faCheckCircle,
  faClock,
  faInfoCircle,
} from "@fortawesome/free-solid-svg-icons";

type Employee = {
  _id: string;
  basicField: { name: string; empId: string };
};

interface LeaveRecord {
  id?: string;
  employee: { id: string; name: string };
  month: { year: string; month: string };
  leaves: { date: string; type: string; leave_days?: number }[];
  remark?: string;
  status?: string;
}

interface FormValues {
  employeeId: string;
  month: string;
  leaves: { 
    date: string; 
    type: string; 
    category?: string;   // add this
    leave_days?: number 
  }[];
  remark?: string;
}

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

const LEAVE_TYPE_CONFIG = {
  "Full Day": { label: "Full Day", days: 1, color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  "Half Day": { label: "Half Day", days: 0.5, color: "bg-amber-100 text-amber-700 border-amber-200" },
  "Absent":   { label: "Absent",   days: 1,   color: "bg-red-100 text-red-700 border-red-200"       },
};


const LEAVE_CATEGORY_CONFIG = {
  CL: {
    label: "Casual Leave",
    color: "bg-blue-100 text-blue-700 border-blue-200",
  },
  SL: {
    label: "Sick Leave",
    color: "bg-purple-100 text-purple-700 border-purple-200",
  },
  UNPAID: {
    label: "Unpaid",
    color: "bg-red-100 text-red-700 border-red-200",
  },
};

const YEARLY_LEAVE_BALANCE = {
  CL: 12,
  SL: 12,
};

const MONTHLY_ALLOWANCE = 1;

const LeaveAddPage = () => {
  const router = useRouter();
  const params = useSearchParams();
  const recordId = params.get("id");
  const { employeeId: contextEmployeeId } = useEmployeeContext();

  const isAdmin = useMemo(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("role") === "ADMIN";
  }, []);

  const {
    register, handleSubmit, control, reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      employeeId: "",
      month: "",
     leaves: [{ date: "", type: "Full Day", category: "CL", leave_days: 1 }],
      remark: "",
    },
  });

  const employeeId = useWatch({ control, name: "employeeId" });
  const month = useWatch({ control, name: "month" });
  const leavesWatch = useWatch({ control, name: "leaves" });
  const { fields, append, remove } = useFieldArray({ control, name: "leaves" });

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeName, setEmployeeName] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [existingStatus, setExistingStatus] = useState<string | null>(null);

  // redirect admin away from add page
  useEffect(() => {
    if (isAdmin && !recordId) {
      router.replace("/hrSystem/leave");
    }
  }, [isAdmin, recordId, router]);

  // load employees (admin only, or pre-fill employee for non-admin)
 useEffect(() => {
  const role = localStorage.getItem("role");

  // ADMIN
  if (role === "ADMIN") {
    apiClient
      .get<Employee[]>("/api/employees")
      .then((r) => setEmployees(r.data || []))
      .catch(console.error);
  }

  // EMPLOYEE
  else if (role === "EMPLOYEE" && contextEmployeeId) {
    apiClient
      .get(`/api/employees?id=${contextEmployeeId}`)
      .then((res) => {
        if (res.data) {
          setEmployeeName(res.data.basicField?.name);
        }
      })
      .catch(console.error);
  }

  // HR
  else if (role === "HR") {
    const email = localStorage.getItem("email");

    apiClient
      .get(`/api/hr?email=${email}`)
      .then((res) => {
        if (res.data) {
          setEmployeeName(res.data.basicField?.name);
        }
      })
      .catch(console.error);
  }
}, [contextEmployeeId]);

/*   useEffect(() => {
  if (!isAdmin && contextEmployeeId && employees.length > 0) {
    const me = employees.find((e) => e._id === contextEmployeeId);
    if (me) {
      setEmployeeName(me.basicField.name);
    }
  }
}, [employees, contextEmployeeId, isAdmin]); */

  // on edit, load existing record
  useEffect(() => {
    if (!recordId) return;
    setLoading(true);
    apiClient.get<LeaveRecord[]>(`/api/leaves?id=${recordId}`).then((r) => {
      const rec = Array.isArray(r.data) ? r.data[0] : r.data;
      if (!rec) return;
      setExistingStatus((rec as any).status || "PENDING");

      const monthName = rec.month?.month;
      let monthVal = "";
      if (rec.month?.year && monthName) {
        const idx = MONTH_NAMES.indexOf(monthName);
        if (idx >= 0) monthVal = `${rec.month.year}-${String(idx + 1).padStart(2, "0")}`;
      }

      const normLeaves = (rec.leaves || []).map((l: any) => {
        const type = l.type || "Full Day";
        const leave_days = typeof l.leave_days === "number" ? l.leave_days : type === "Half Day" ? 0.5 : 1;
        return { date: l.date, type, leave_days };
      });

      reset({
        employeeId: rec.employee?.id || contextEmployeeId || "",
        month: monthVal,
        leaves: normLeaves.length ? normLeaves : [{ date: "", type: "Full Day", leave_days: 1 }],
        remark: (rec as any).remark || "",
      });
    }).catch(console.error).finally(() => setLoading(false));
  }, [recordId, reset, contextEmployeeId]);

  // auto-fill employeeId for non-admin
  useEffect(() => {
    if (!isAdmin && contextEmployeeId && !recordId) {
      reset((v) => ({ ...v, employeeId: contextEmployeeId }));
    }
  }, [isAdmin, contextEmployeeId, recordId, reset]);

  // set employee name
  useEffect(() => {
    const emp = employees.find((e) => e._id === employeeId || e.basicField.empId === employeeId);
    setEmployeeName(emp ? emp.basicField.name : "");
  }, [employeeId, employees]);

  const { clUsed, slUsed, clRemaining, slRemaining } = useMemo(() => {
  let cl = 0;
  let sl = 0;

  leavesWatch?.forEach((l: any) => {
    const days = l.leave_days || (l.type === "Half Day" ? 0.5 : 1);

    if (l.category === "CL") cl += days;
    if (l.category === "SL") sl += days;
  });

  return {
    clUsed: cl,
    slUsed: sl,
    clRemaining: Math.max(0, YEARLY_LEAVE_BALANCE.CL - cl),
    slRemaining: Math.max(0, YEARLY_LEAVE_BALANCE.SL - sl),
  };
}, [leavesWatch]);

  // compute stats
  const { takenDays, remainingDays, displayMonth, overLimit } = useMemo(() => {
    let taken = 0;
    if (Array.isArray(leavesWatch)) {
      leavesWatch.forEach((l: any) => {
        if (typeof l.leave_days === "number") taken += l.leave_days;
        else if (l.type === "Half Day") taken += 0.5;
        else if (l.type) taken += 1;
      });
    }
    const remaining = Math.max(0, MONTHLY_ALLOWANCE - taken);
    let display = "";
    if (month) {
      const [y, m] = month.split("-");
      if (m) display = `${MONTH_NAMES[Number(m) - 1]} ${y}`;
    }
    return { takenDays: taken, remainingDays: remaining, displayMonth: display, overLimit: taken > MONTHLY_ALLOWANCE };
  }, [leavesWatch, month]);

  const onSubmit = async (data: FormValues) => {
    const empId = isAdmin ? data.employeeId : contextEmployeeId || data.employeeId;
    if (!empId) { alert("Employee not identified"); return; }
    if (!data.month) { alert("Please pick a month"); return; }

    const [year, monthNum] = data.month.split("-");
    const monthName = MONTH_NAMES[Number(monthNum) - 1];

    const normalizedLeaves = (data.leaves || []).map((l) => ({
  date: l.date,
  type: l.type,
  category: l.category || "CL",   // ← ADD THIS
  leave_days:
    typeof l.leave_days === "number"
      ? l.leave_days
      : l.type === "Half Day"
      ? 0.5
      : 1,
}));

    const payload = {
      employee: { id: empId, name: employeeName },
      month: { year, month: monthName },
      leaves: normalizedLeaves,
      remark: data.remark,
      status: "PENDING",
      appliedAt: new Date().toISOString(),
    };

    try {
      if (recordId) {
        await apiClient.put(`/api/leaves?id=${recordId}`, payload);
      } else {
        await apiClient.post("/api/leaves", payload);
      }
      setSubmitSuccess(true);
      setTimeout(() => router.push("/hrSystem/leave"), 1500);
    } catch (e) {
      console.error(e);
      alert("Failed to save leave record");
    }
  };

  if (loading) return <Loader />;

  // Block edit if already approved/rejected
  const isLocked = existingStatus && existingStatus !== "PENDING";

  return (
   <RouteGuard requiredPermission="leave" allowedRoles={["ADMIN","HR","EMPLOYEE"]}>
      <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-[#f0f4ff] -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">

        {/* ── PAGE HEADER ── */}
        <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm shadow-emerald-50 sticky top-0 z-20">
          <div className="px-6 sm:px-8 lg:px-10 h-16 flex items-center gap-4">
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => router.back()}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="text-sm" />
            </motion.button>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                <FontAwesomeIcon icon={faLeaf} className="text-white text-sm" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-800 leading-none">{recordId ? "Edit Leave" : "Apply Leave"}</h1>
                <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">Leave Request Form</p>
              </div>
            </div>
          </div>
        </div>

        <main className="px-6 sm:px-8 lg:px-10 py-6 pb-16">
          <div className="max-w-7xl mx-auto space-y-5">

            {/* ── SUCCESS ── */}
            <AnimatePresence>
              {submitSuccess && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-sm">
                  <FontAwesomeIcon icon={faCheckCircle} />
                  Leave {recordId ? "updated" : "submitted"} successfully! Redirecting...
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── LOCKED BANNER ── */}
            {isLocked && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className={`flex items-center gap-3 p-4 rounded-2xl border text-sm ${
                  existingStatus === "APPROVED" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-red-700"
                }`}>
                <FontAwesomeIcon icon={existingStatus === "APPROVED" ? faCheckCircle : faExclamationTriangle} />
                This leave has been <strong>{existingStatus?.toLowerCase()}</strong> and cannot be edited.
              </motion.div>
            )}

            {/* ── LEAVE SUMMARY CARD ── */}
            {month && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl border border-white shadow-lg shadow-slate-100 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">Monthly Summary · {displayMonth}</p>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Allowed", value: MONTHLY_ALLOWANCE, color: "text-indigo-600", bg: "bg-indigo-50" },
                    { label: "Applied", value: takenDays, color: overLimit ? "text-red-600" : "text-amber-600", bg: overLimit ? "bg-red-50" : "bg-amber-50" },
                    { label: "Remaining", value: remainingDays, color: "text-emerald-600", bg: "bg-emerald-50" },
                  ].map((s) => (
                    <div key={s.label} className={`${s.bg} rounded-2xl p-3 text-center`}>
                      <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                      <p className={`text-xs font-semibold mt-0.5 ${s.color} opacity-70`}>{s.label}</p>
                    </div>
                  ))}
                </div>
                {overLimit && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
                    <FontAwesomeIcon icon={faExclamationTriangle} />
                    Exceeds monthly allowance of {MONTHLY_ALLOWANCE} days. Admin may reject.
                  </div>
                )}
              </motion.div>
            )}            

            {/* ── FORM CARD ── */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white w-full rounded-3xl border border-white shadow-lg shadow-slate-100 overflow-hidden">

              <div className="px-6  py-5 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCalendarAlt} className="text-emerald-600 text-sm" />
                  </div>
                  <h2 className="font-bold text-slate-800 text-base">Leave Details</h2>
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">

                {/* Employee (admin only) */}
                {isAdmin ? (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      <FontAwesomeIcon icon={faUser} className="mr-1.5 text-slate-400" /> Employee
                    </label>
                    <select
                      {...register("employeeId", { required: "Please select an employee" })}
                      disabled={!!isLocked}
                      className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 transition appearance-none disabled:opacity-60 cursor-pointer"
                    >
                      <option value="">Select Employee</option>
                      {employees.map((e) => (
                        <option key={e._id} value={e._id}>{e.basicField.name} ({e.basicField.empId})</option>
                      ))}
                    </select>
                    {errors.employeeId && <p className="text-xs text-red-500 flex items-center gap-1"><FontAwesomeIcon icon={faExclamationTriangle} />{errors.employeeId.message}</p>}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">{employeeName?.[0]?.toUpperCase() || "?"}</span>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-medium">Applying as</p>
                      <p className="text-sm font-semibold text-slate-800">{employeeName || "Loading..."}</p>
                    </div>
                    <input type="hidden" {...register("employeeId")} value={contextEmployeeId || ""} />
                  </div>
                )}

                {/* Month Picker */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
                    <FontAwesomeIcon icon={faCalendarAlt} className="mr-1.5 text-slate-400" /> Month
                  </label>
                  <input
                    type="month"
                    {...register("month", { required: "Please select a month" })}
                    disabled={!!isLocked}
                    className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 transition disabled:opacity-60"
                  />
                  {errors.month && <p className="text-xs text-red-500 flex items-center gap-1"><FontAwesomeIcon icon={faExclamationTriangle} />{errors.month.message}</p>}
                </div>

                

                {/* Leave Dates */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      <FontAwesomeIcon icon={faCalendarAlt} className="mr-1.5 text-slate-400" /> Leave Dates
                    </label>
                    <span className="text-xs text-slate-400">{fields.length} date{fields.length !== 1 ? "s" : ""}</span>
                  </div>

                  <div className="space-y-2">
                    <AnimatePresence>
                    {fields.map((field, index) => {
  const watchedType = leavesWatch?.[index]?.type || "Full Day";
  const cfg =
    LEAVE_TYPE_CONFIG[watchedType as keyof typeof LEAVE_TYPE_CONFIG] ||
    LEAVE_TYPE_CONFIG["Full Day"];

  return (
    <motion.div
      key={field.id}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="flex items-center gap-2"
    >
      <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2 hover:border-slate-300 transition">

        {/* Date */}
        <input
          type="date"
          {...register(`leaves.${index}.date` as const, { required: true })}
          disabled={!!isLocked}
          className="flex-1 bg-transparent text-sm text-slate-700 focus:outline-none disabled:opacity-60"
        />

        {/* Leave Type */}
        <select
          {...register(`leaves.${index}.type` as const)}
          disabled={!!isLocked}
          className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="Full Day">Full Day</option>
          <option value="Half Day">Half Day</option>
          <option value="Absent">Absent</option>
        </select>

        {/* Leave Category (CL / SL) */}
        <select
          {...register(`leaves.${index}.category` as const)}
          disabled={!!isLocked}
          className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="CL" disabled={clRemaining <= 0}>
            Casual Leave
          </option>

          <option value="SL" disabled={slRemaining <= 0}>
            Sick Leave
          </option>

          {clRemaining <= 0 && slRemaining <= 0 && (
            <option value="UNPAID">
              Unpaid
            </option>
          )}
        </select>

        {/* Day Badge */}
        <span
          className={`text-xs px-2 py-1 rounded-lg border font-bold flex-shrink-0 ${cfg.color}`}
        >
          {cfg.days}d
        </span>
      </div>

      {!isLocked && fields.length > 1 && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => remove(index)}
          className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500"
        >
          <FontAwesomeIcon icon={faTrash} className="text-xs" />
        </motion.button>
      )}
    </motion.div>
  );
})}

                      
                    </AnimatePresence>
                  </div>

                  {!isLocked && (
                    <motion.button type="button" whileTap={{ scale: 0.97 }}
                      onClick={() => append({ date: "", type: "Full Day", category: "CL", leave_days: 1 })}
                      className="w-full h-10 border-2 border-dashed border-emerald-200 rounded-xl text-emerald-600 text-sm font-semibold hover:bg-emerald-50 hover:border-emerald-300 transition flex items-center justify-center gap-2"
                    >
                      <FontAwesomeIcon icon={faPlus} className="text-xs" /> Add Date
                    </motion.button>
                  )}
                </div>

                {/* Remark */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
                    Reason / Remark
                    <span className="ml-2 text-slate-400 font-normal normal-case">(optional)</span>
                  </label>
                  <textarea
                    {...register("remark")}
                    disabled={!!isLocked}
                    placeholder="Briefly describe the reason for leave..."
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-700 placeholder-slate-400 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 transition resize-none disabled:opacity-60"
                  />
                </div>

                {/* Info note */}
                {!isLocked && (
                  <div className="flex items-start gap-2.5 p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-700">
                    <FontAwesomeIcon icon={faInfoCircle} className="mt-0.5 flex-shrink-0" />
                    Your leave request will be reviewed by the admin. You can edit or cancel it while it's pending.
                  </div>
                )}

                {/* Submit */}
                {!isLocked && (
                  <motion.button
                    type="submit"
                    disabled={isSubmitting || submitSuccess}
                    whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                    className="w-full h-12 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-200 hover:shadow-emerald-300 transition disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    ) : (
                      <>
                        <FontAwesomeIcon icon={faSave} /> {recordId ? "Update Leave" : "Submit Leave Request"}
                      </>
                    )}
                  </motion.button>
                )}
              </form>
            </motion.div>

            {/* Pending status info for employee */}
            {!isAdmin && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm text-sm text-slate-600">
                <FontAwesomeIcon icon={faClock} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-slate-700">Leave Request Status</p>
                  <p className="text-xs text-slate-500 mt-0.5">Your leave will be in <span className="font-semibold text-amber-600">Pending</span> status until reviewed by the admin. You'll be able to see the status on the main leave page.</p>
                </div>
              </motion.div>
            )}
          </div>
        </main>
      </div>
    </RouteGuard>
  );
};

const LeavePage = () => (
  <Suspense fallback={<Loader />}>
    <LeaveAddPage />
  </Suspense>
);

export default LeavePage;