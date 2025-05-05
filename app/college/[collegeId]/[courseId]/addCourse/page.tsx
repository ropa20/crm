// app/college/[collegeId]/course/[courseId]/courses/add/page.tsx
"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import axios from "axios";
import Loader from "@/app/components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import apiClient from "@/app/utils/apiClient";

interface FormValues {
  name: string;
  eligibility: string;
  applicationDate: string;
  duration: string;
  applicationFee: number;
  admissionCharges: number;
  erpFee: number;
  libraryMedicalFee: number;
  internalExamFee: number;
  tuitionFeePerYear: number;
  totalFeePerYear: number;
  registrationFee: number;
  academicFee: number;
  softSkills: string;
  unitFee: number;
  totalFeeFullCourse: number;
  degree: "UG"|"PG"|"PHD"|"";
  language: string;
  semester: { amount: number }[];
}

const contactFields = [
  { label: "Eligibility", name: "eligibility", type: "text", placeholder: "Eligibility", required: true },
  { label: "Application Date", name: "applicationDate", type: "date" },
  { label: "Stream Duration", name: "duration", type: "text", placeholder: "Duration" },
  { label: "Application Fee", name: "applicationFee", type: "number" },
  { label: "Admission Charges", name: "admissionCharges", type: "number" },
  { label: "ERP (Per Year)", name: "erpFee", type: "number" },
  { label: "Library/Medical Fee", name: "libraryMedicalFee", type: "number" },
  { label: "Internal Exam Fee", name: "internalExamFee", type: "number" },
  { label: "Tuition Fee (Per Year)", name: "tuitionFeePerYear", type: "number" },
  { label: "Total Fee (Per Year)", name: "totalFeePerYear", type: "number" },
  { label: "Registration Fee", name: "registrationFee", type: "number" },
  { label: "Academic Fee", name: "academicFee", type: "number" },
  { label: "Soft Skills", name: "softSkills", type: "textarea" },
  { label: "Unit Fee", name: "unitFee", type: "number" },
  { label: "Total Fee (Full Course)", name: "totalFeeFullCourse", type: "number" },
  { label: "Degree", name: "degree", type: "select", options: [
    { value: "", label: "Select" },
    { value: "UG", label: "UG" },
    { value: "PG", label: "PG" },
    { value: "PHD", label: "PHD" },
  ]},
  { label: "Language", name: "language", type: "text" },
  // semester handled separately
];

const SubCourseAddPageContent: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId, courseId } = params as { collegeId: string; courseId: string };
  const subCourseId = searchParams.get("subCourseId");

  const [loading, setLoading] = useState(false);
  const [initialData, setInitialData] = useState<any>(null);
  const [courseOptions, setCourseOptions] = useState<{ label: string; value: string }[]>([]);
  const [newCourseName, setNewCourseName] = useState("");
  const { register, control, handleSubmit, reset, setValue} = useForm<FormValues>({
    defaultValues: {
      name: "",
      eligibility: "",
      applicationDate: "",
      duration: "",
      applicationFee: 0,
      admissionCharges: 0,
      erpFee: 0,
      libraryMedicalFee: 0,
      internalExamFee: 0,
      tuitionFeePerYear: 0,
      totalFeePerYear: 0,
      registrationFee: 0,
      academicFee: 0,
      softSkills: "",
      unitFee: 0,
      totalFeeFullCourse: 0,
      degree: "",
      language: "",
      semester: [],
    }
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "semester",
  });

  // Fetch existing sub-course if editing
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await apiClient.get("/api/college/courses");
        const options = response.data.map((name: string) => ({ label: name, value: name }));
        setCourseOptions(options);
      } catch (error) {
        console.error("Error fetching course names:", error);
      }
    };

    const fetchCourseData = async () => {
      if (subCourseId) {
        setLoading(true);
        try {
          const response = await apiClient.get(`/api/college/${collegeId}/course?courseId=${courseId}`);
          const course = response.data.course;
    
          // Extract semester keys
          const semesterKeys = Object.keys(course).filter((key) => /^semester\d+$/.test(key));
          const semesterArray = semesterKeys
            .sort((a, b) => parseInt(a.replace("semester", "")) - parseInt(b.replace("semester", "")))
            .map((key) => ({ amount: course[key] }));
    
          // Remove semester keys from main data before resetting
          const filteredData = { ...course };
          semesterKeys.forEach((key) => delete filteredData[key]);
    
          // Set main form fields and dynamic semester array
          reset({ ...filteredData, semester: semesterArray });
    
          setInitialData(course);
        } catch (error) {
          console.error("Error fetching course data:", error);
        } finally {
          setLoading(false);
        }
      }
    };    

    fetchCourses();
    fetchCourseData();
  }, [collegeId, subCourseId, reset, replace, setValue]);

  const onSubmit = async (vals: any) => {
    setLoading(true);
    try {
      // flatten semester
      const semPayload: Record<string, number> = {};
      vals.semester.forEach((s:any, i:number) => semPayload[`semester${i}`] = Number(s.amount));
      const payload = { ...vals, ...semPayload };
      delete payload.semester;

      const url = `/api/college/${collegeId}/course/${courseId}/courses`;
      const res = await fetch(url + (subCourseId ? `?subCourseId=${subCourseId}` : ""), {
        method: subCourseId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.push(`/college/${collegeId}/${courseId}`);
      } else {
        console.error(await res.json());
      }
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleAddNewCourse = async () => {
    if (!newCourseName.trim()) return;
    try {
      await apiClient.post("/api/college/courses", { name: newCourseName });
      setCourseOptions((prev) => [...prev, { label: newCourseName, value: newCourseName }]);
      setValue("name", newCourseName);
      setNewCourseName("");
    } catch (error) {
      console.error("Error adding stream name:", error);
    }
  };

  const deleteCourse = async (courseName: string) => {
    const confirmed = confirm(`Delete the course "${courseName}"?`);
    if (!confirmed) return;

    try {
      // pass name rather than id
      await apiClient.delete(`/api/college/courses?name=${encodeURIComponent(courseName)}`);
      //@ts-ignore
      setCourseOptions(prev => prev.filter(opt => opt.value !== courseName));
       // also update any other state (allCourses, selectedCourse, etc.)
    } catch (err) {
      console.error("Failed to delete course:", err);
      alert("Failed to delete course. Please try again.");
    }
  };
  if (loading) return <Loader />;

  return (
    <div className="container mx-auto p-6">
      <button
        className="text-blue-600 underline mb-4"
        onClick={() => router.back()}
      >
        Back
      </button>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-white p-6 rounded-lg shadow"
      >
        {/* -------- Searchable Course Name -------- */}
        <div className="col-span-full lg:col-span-1">
          <label className="block mb-1 font-medium">Stream Name</label>
          <Controller
            name="name"
            control={control}
            render={({ field: { value, onChange } }) => (
              <SearchableSelect
                options={courseOptions}
                value={value}
                onChange={onChange}
                placeholder="Select or search..."
                className="w-full"
                onDelete={deleteCourse}
              />
            )}
          />

          {/* Add new-course field */}
          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={newCourseName}
              onChange={e => setNewCourseName(e.target.value)}
              placeholder="Add new stream"
              className="border p-2 rounded flex-1"
            />
            <button
              type="button"
              onClick={handleAddNewCourse}
              className="bg-deepblue text-white px-4 rounded"
            >
              Add
            </button>
          </div>
        </div>
        {contactFields.map(f => (
          <div key={f.name}>
            <label className="block mb-1 font-medium text-deepblue">{f.label}</label>
            {f.type === "select" ? (
              <select {...register(f.name as any)} className="w-full border p-2 rounded">
                {f.options!.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea {...register(f.name as any)} className="w-full border p-2 rounded" />
            ) : (
              <input
                type={f.type}
                {...register(f.name as any)}
                className="w-full border p-2 rounded"
                placeholder={f.placeholder}
              />
            )}
          </div>
        ))}

        {/* Dynamic semester fees */}
        <div className="lg:col-span-3">
          <label className="block mb-1 font-medium text-deepblue">Semester Fees</label>
          {fields.map((fld, idx) => (
            <div key={fld.id} className="flex items-center mb-2 gap-2">
              <label className="w-1/4">Semester {idx+1}</label>
              <input
                type="number"
                {...register(`semester.${idx}.amount` as const, { valueAsNumber:true })}
                placeholder="Amount"
                className="flex-1 border p-2 rounded"
              />
              <button
                type="button"
                onClick={() => remove(idx)}
                className="text-red-500 text-xl"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => append({ amount: 0 })}
            className="mt-2 bg-deepblue text-white px-4 py-2 rounded"
          >
            Add Semester
          </button>
        </div>

        <div className="lg:col-span-3 text-right">
          <button
            type="submit"
            disabled={loading}
            className="bg-deepblue text-white px-6 py-2 rounded hover:opacity-90"
          >
            {subCourseId ? "Update Stream" : "Create Stream"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default function SubCourseAddPage() {
  return (
    <Suspense fallback={<Loader />}>
      <SubCourseAddPageContent />
    </Suspense>
  );
}
