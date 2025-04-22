"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import axios from "axios";
import { useForm, useFieldArray } from "react-hook-form";

const CollegeAddPageContent = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId } = params;
  const courseId = searchParams.get("courseId");

  const [initialData, setInitialData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [courseOptions, setCourseOptions] = useState<{ label: string; value: string }[]>([]);
  const [newCourseName, setNewCourseName] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    register,
    setValue,
    getValues,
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
      semester: [], // for field array
    },
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    //@ts-ignore
    name: "semester",
  });

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await axios.get("/api/college/courses");
        const options = response.data.map((name: string) => ({ label: name, value: name }));
        setCourseOptions(options);
      } catch (error) {
        console.error("Error fetching course names:", error);
      }
    };

    const fetchCourseData = async () => {
      setLoading(true);
      if (courseId) {
        try {
          const response = await axios.get(`/api/college/${collegeId}/course?courseId=${courseId}`);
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
  }, [collegeId, courseId, reset, replace, setValue]);

  const handleAddNewCourse = async () => {
    if (!newCourseName.trim()) return;
    try {
      await axios.post("/api/college/courses", { name: newCourseName });
      setCourseOptions((prev) => [...prev, { label: newCourseName, value: newCourseName }]);
      setValue("name", newCourseName);
      setNewCourseName("");
    } catch (error) {
      console.error("Error adding course name:", error);
    }
  };

  const handleFormSubmit = async (data: any) => {
    try {
      // Extract semester fields into flat keys
      const semesterPayload: Record<string, number> = {};
      if (data.semester && data.semester.length > 0) {
        data.semester.forEach((item: any, index: number) => {
          semesterPayload[`semester${index}`] = Number(item.amount || 0);
        });
      }

      const payload = {
        ...data,
        ...semesterPayload,
      };
      delete payload.semester;

      const url = `/api/college/${collegeId}/course`;
      const method = courseId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        router.push(`/college/${collegeId}`);
      } else {
        const errorData = await response.json();
        console.error("Error:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  return (
    <div className="container mx-auto">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer mx-5"
        onClick={() => router.back()}
      >
        Back
      </button>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-white p-5 rounded-lg mx-5">
        {/* Course Name Dropdown with Add Option */}
        <div>
          <label className="block mb-1 font-medium">Course Name</label>
          <select {...register("name")} className="w-full border p-2 rounded">
            <option value="">Select Course</option>
            {courseOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div className="flex gap-2 mt-2">
            <input
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
              placeholder="Add new course name"
              className="border p-2 rounded w-full"
            />
            <button
              type="button"
              onClick={handleAddNewCourse}
              className="bg-deepblue text-white px-4 py-2 rounded"
            >
              Add
            </button>
          </div>
        </div>

        {/* Other Fields */}
        {[
          { name: "eligibility", label: "Eligibility", type: "text" },
          { name: "applicationDate", label: "Application Date", type: "date" },
          { name: "duration", label: "Course Duration", type: "number" },
          { name: "applicationFee", label: "Application Fee", type: "number" },
          { name: "admissionCharges", label: "Admission Charges", type: "number" },
          { name: "erpFeePerYear", label: "ERP (Per Year)", type: "number" },
          { name: "libraryMedicalFee", label: "Library / Medical Consultation Fee", type: "number" },
          { name: "internalExamFee", label: "Internal Exam Fee", type: "number" },
          { name: "tuitionFeePerYear", label: "Tuition Fees (Per Year)", type: "number" },
          { name: "totalFeePerYear", label: "Total Fees (Per Year)", type: "number" },
          { name: "registrationFee", label: "Registration Fee", type: "number" },
          { name: "academicFee", label: "Academic Fee", type: "number" },
          { name: "unitFee", label: "Unit Fee", type: "number" },
          { name: "totalFeeFullCourse", label: "Total Fee (Full Course)", type: "number" },
          { name: "language", label: "Language", type: "text" },
          { name: "softSkills", label: "Soft Skills", type: "textarea" },
        ].map((field) => (
          <div key={field.name}>
            <label className="block mb-1 font-medium">{field.label}</label>
            {field.type === "textarea" ? (
              //@ts-ignore
              <textarea {...register(field.name)} className="w-full border p-2 rounded" />
            ) : (
              <input
                type={field.type}
                //@ts-ignore
                {...register(field.name)}
                className="w-full border p-2 rounded"
              />
            )}
          </div>
        ))}

        {/* Select Dropdowns */}
        <div>
          <label className="block mb-1 font-medium">Criteria</label>
          <select {...register("criteria")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="UG">BACHELOR</option>
            <option value="PG">MASTERS</option>
            <option value="MBA">MBA</option>
            <option value="MEDICINE">MEDICINE</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-medium">Degree</label>
          <select {...register("degree")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
            <option value="PHD">PHD</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-medium">Streams</label>
          <select {...register("stream")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="REQUIRED">REQUIRED</option>
            <option value="NOT REQUIRED">NOT REQUIRED</option>
          </select>
        </div>

        {/* Dynamic Semester Fees */}
        <div className="md:col-span-2">
          <label className="block mb-2 font-medium">Semester Fees</label>
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-center gap-2 mb-2">
              <label className="w-1/5 font-medium">Semester {index + 1}</label>
              <input
                type="number"
                //@ts-ignore
                {...register(`semester.${index}.amount`)}
                placeholder="Amount"
                className="border p-2 rounded w-full"
              />
              <button
                type="button"
                onClick={() => remove(index)}
                className="text-red-500 text-xl"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => append({ amount: "" })}
            className="mt-2 bg-deepblue text-white px-4 py-2 rounded"
          >
            Add Semester
          </button>
        </div>

        {/* Submit */}
        <div className="md:col-span-2">
          <button type="submit" className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-6 py-3 rounded-lg hover:opacity-90 w-full">
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

const CollegeAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CollegeAddPageContent />
    </Suspense>
  );
};

export default CollegeAddPage;
