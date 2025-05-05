// app/college/[collegeId]/course/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import axios from "axios";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import SearchableSelect from "@/app/components/searchableSelect";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";

const CollegeAddPageContent: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId } = params as { collegeId: string };
  const courseId = searchParams.get("courseId");

  const [initialData, setInitialData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [courseOptions, setCourseOptions] = useState<{ label: string; value: string }[]>([]);
  const [newCourseName, setNewCourseName] = useState("");
  const [allCourses, setAllCourses] = useState<any>(null);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    register,
  } = useForm({
    defaultValues: {
      name: "",
      eligibility: "",
      applicationDate: "",
      criteria: "",
      duration: "",
      applicationFee: "",
      admissionCharges: "",
      erpFeePerYear: "",
      libraryMedicalFee: "",
      internalExamFee: "",
      tuitionFeePerYear: "",
      totalFeePerYear: "",
      registrationFee: "",
      academicFee: "",
      softSkills: "",
      unitFee: "",
      totalFeeFullCourse: "",
      degree: "",
      language: "",
      stream: "",
      semester: [],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    //@ts-ignore
    name: "semester",
  });

  // Fetch course‐name options & (if editing) course data
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await apiClient.get<string[]>("/api/college/courses");
        setAllCourses(res?.data)
        setCourseOptions(res.data.map(n => ({ label: n, value: n })));
      } catch (err) {
        console.error(err);
      }
    };

    const fetchCourseData = async () => {
      if (!courseId) return;
      setLoading(true);
      try {
        const res = await apiClient.get(`/api/college/${collegeId}/course?courseId=${courseId}`);
        const course = res.data.course;
        setInitialData(course);

        // Pull out all semesterN keys into an array
        const semesterKeys = Object.keys(course).filter(k => /^semester\d+$/.test(k));
        const semesterArray = semesterKeys
          .sort((a, b) => +a.replace("semester", "") - +b.replace("semester", ""))
          .map(key => ({ amount: course[key] }));

        // Remove those keys from main data
        const filtered = { ...course };
        semesterKeys.forEach(k => delete filtered[k]);

        reset({ ...filtered, semester: semesterArray });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
    fetchCourseData();
  }, [collegeId, courseId, reset]);

  const handleAddNewCourse = async () => {
    if (!newCourseName.trim()) return;
    try {
      await apiClient.post("/api/college/courses", { name: newCourseName });
      const entry = { label: newCourseName, value: newCourseName };
      setCourseOptions(prev => [...prev, entry]);
      // immediately select it
      setValue("name", newCourseName);
      setNewCourseName("");
    } catch (err) {
      console.error(err);
    }
  };

  const onSubmit = async (data: any) => {
    // flatten semester array back into semester0, semester1, ...
    const semesterPayload: Record<string, number> = {};
    data.semester.forEach((s: any, i: number) => {
      semesterPayload[`semester${i}`] = Number(s.amount || 0);
    });
    delete data.semester;

    try {
      const url = `/api/college/${collegeId}/course`;
      const method = courseId ? "PUT" : "POST";
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, ...semesterPayload }),
      });
      router.push(`/college/${collegeId}`);
    } catch (err) {
      console.error(err);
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
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline mb-4"
        onClick={() => router.back()}
      >
        Back
      </button>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white p-6 rounded"
      >
        {/* -------- Searchable Course Name -------- */}
        <div className="col-span-full lg:col-span-1">
          <label className="block mb-1 font-medium">Course Name</label>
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
              placeholder="Add new course"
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

        {/* -------- Other Inputs -------- */}
        {[
          { name: "eligibility",      label: "Eligibility",                     type: "text" },
          { name: "applicationDate",  label: "Application Date",                type: "date" },
          { name: "duration",         label: "Course Duration",                 type: "number" },
          { name: "applicationFee",   label: "Application Fee",                 type: "number" },
          { name: "admissionCharges", label: "Admission Charges",              type: "number" },
          { name: "erpFeePerYear",    label: "ERP (Per Year)",                 type: "number" },
          { name: "libraryMedicalFee",label: "Library / Medical Fee",           type: "number" },
          { name: "internalExamFee",  label: "Internal Exam Fee",               type: "number" },
          { name: "tuitionFeePerYear",label: "Tuition Fee (Per Year)",          type: "number" },
          { name: "totalFeePerYear",  label: "Total Fee (Per Year)",            type: "number" },
          { name: "registrationFee",  label: "Registration Fee",                type: "number" },
          { name: "academicFee",      label: "Academic Fee",                    type: "number" },
          { name: "unitFee",          label: "Unit Fee",                        type: "number" },
          { name: "totalFeeFullCourse", label: "Total Course Fee",             type: "number" },
          { name: "language",         label: "Language",                        type: "text" },
          { name: "softSkills",       label: "Soft Skills",                     type: "textarea" },
        ].map(f => (
          <div key={f.name}>
            <label className="block mb-1 font-medium">{f.label}</label>
            {f.type === "textarea" ? (
              <textarea
                //@ts-ignore
                {...register(f.name)}
                className="w-full border p-2 rounded"
              />
            ) : (
              <input
                type={f.type}
                //@ts-ignore
                {...register(f.name)}
                className="w-full border p-2 rounded"
              />
            )}
          </div>
        ))}

        {/* -------- Selects -------- */}
        <div>
          <label className="block mb-1 font-medium">Criteria</label>
          <select
            {...register("criteria")}
            className="w-full border p-2 rounded"
          >
            <option value="">Select</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
            <option value="MBA">MBA</option>
            <option value="MEDICINE">Medicine</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-medium">Degree</label>
          <select
            {...register("degree")}
            className="w-full border p-2 rounded"
          >
            <option value="">Select</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
            <option value="PHD">PHD</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-medium">Stream</label>
          <select
            {...register("stream")}
            className="w-full border p-2 rounded"
          >
            <option value="">Select</option>
            <option value="REQUIRED">Required</option>
            <option value="NOT REQUIRED">Not Required</option>
          </select>
        </div>

        {/* -------- Semester Fees Array -------- */}
        <div className="col-span-full md:col-span-2">
          <label className="block mb-2 font-medium">Semester Fees</label>
          {fields.map((field, idx) => (
            <div key={field.id} className="flex items-center gap-2 mb-2">
              <label className="w-1/6">Sem {idx+1}:</label>
              <input
                type="number"
                //@ts-ignore
                {...register(`semester.${idx}.amount`)}
                className="border p-2 rounded flex-1"
                placeholder="Amount"
              />
              <button
                type="button"
                onClick={() => remove(idx)}
                className="text-red-500"
              >✕</button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => append({ amount: "" })}
            className="bg-deepblue text-white px-4 py-2 rounded"
          >
            Add Semester
          </button>
        </div>

        {/* -------- Submit -------- */}
        <div className="col-span-full md:col-span-2">
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-900 to-deepblue text-white py-3 rounded-lg"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

const CollegeAddPage: React.FC = () => (
  <Suspense fallback={<Loader />}>
    <CollegeAddPageContent />
  </Suspense>
);

export default CollegeAddPage;
