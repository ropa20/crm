// app/college/[collegeId]/course/[courseId]/courses/add/page.tsx
"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm, useFieldArray, Controller, SubmitHandler } from "react-hook-form";
import Loader from "@/app/components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import apiClient from "@/app/utils/apiClient";
import Select from "react-select";

interface Semester {
  amount: number;
}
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
  degree: "UG" | "PG" | "PHD" | "";
  languageRequired: "REQUIRED" | "NOT REQUIRED" | "";
  language?: string;
  admissionDoc: string[];
  finProof: string;
  career: string;
  scholarship: string;
  avgCtc: number;
  semester: Semester[];
  intake: string;
}
const admissionOptions = [
  { label: "10TH MARKSHEET", value: "10TH MARKSHEET" },
  { label: "10TH CERTIFICATE", value: "10TH CERTIFICATE" },
  { label: "10TH ADMIT CARD", value: "10TH ADMIT CARD" },
  { label: "12TH MARKSHEET", value: "12TH MARKSHEET" },
  { label: "12TH CERTIFICATE", value: "12TH CERTIFICATE" },
  { label: "SECONDARY-SCHOOL LEAVING CERTIFICATE", value: "SECONDARY-SCHOOL LEAVING CERTIFICATE" },
  { label: "12TH ADMIT CARD", value: "12TH ADMIT CARD" },
  { label: "PASSPORT", value: "PASSPORT" },
  { label: "AADHAR CARD", value: "AADHAR CARD" },
  { label: "LETTER OF RECOMMENDATION (MIN 3)", value: "LETTER OF RECOMMENDATION (MIN 3)" },
  { label: "JEE MAIN/ADVANCED (IF QUALIFIED)", value: "JEE MAIN/ADVANCED (IF QUALIFIED)" },
  { label: "EXTRACURRICULAR CERTIFICATE", value: "EXTRACURRICULAR CERTIFICATE" },
  { label: "INTERNSHIP CERTIFICATE", value: "INTERNSHIP CERTIFICATE" },
  { label: "EXPERIENCE LETTER", value: "EXPERIENCE LETTER" },
  { label: "TESTAS (MIN MARKS 110)", value: "TESTAS (MIN MARKS 110)" },
  { label: "IELTS (MIN BAND 6.0)", value: "IELTS (MIN BAND 6.0)" },
];
const contactFields = [
  { label: "Eligibility",         name: "eligibility",        type: "text",     placeholder: "Eligibility",    required: true },
  { label: "Application Date",    name: "applicationDate",    type: "date",     placeholder: "" },
  { label: "Stream Duration",     name: "duration",           type: "text",     placeholder: "Duration" },
  { label: "Intake Month",        name: "intake",             type: "text",     placeholder: "" },
  { label: "Application Fee",     name: "applicationFee",     type: "number",   placeholder: "" },
  { label: "Admission Charges",   name: "admissionCharges",   type: "number",   placeholder: "" },
  { label: "ERP (Per Year)",      name: "erpFee",             type: "number",   placeholder: "" },
  { label: "Library/Medical Fee", name: "libraryMedicalFee",  type: "number",   placeholder: "" },
  { label: "Internal Exam Fee",   name: "internalExamFee",    type: "number",   placeholder: "" },
  { label: "Tuition Fee (Per Yr)",name: "tuitionFeePerYear",  type: "number",   placeholder: "" },
  { label: "Total Fee (Per Yr)",  name: "totalFeePerYear",    type: "number",   placeholder: "" },
  { label: "Registration Fee",    name: "registrationFee",    type: "number",   placeholder: "" },
  { label: "Academic Fee",        name: "academicFee",        type: "number",   placeholder: "" },
  { label: "Soft Skills",         name: "softSkills",         type: "textarea", placeholder: "" },
  { label: "Unit Fee",            name: "unitFee",            type: "number",   placeholder: "" },
  { label: "Total Course Fee",    name: "totalFeeFullCourse", type: "number",   placeholder: "" },
  { label: "Degree",              name: "degree",            type: "select",   options: [
    { value: "",   label: "Select" },
    { value: "UG", label: "UG" },
    { value: "PG", label: "PG" },
    { value: "PHD",label: "PHD" },
  ]},
];

const SubCourseAddPageContent: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId, courseId } = params as { collegeId: string; courseId: string };
  const subCourseId = searchParams.get("subCourseId");

  const [loading, setLoading] = useState(false);
  const [courseOptions, setCourseOptions] = useState<{ label: string; value: string }[]>([]);
  const [newCourseName, setNewCourseName] = useState("");

  const { register, control, handleSubmit, reset, watch, setValue } = useForm<FormValues>({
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
      languageRequired: "",
      language: "",
      admissionDoc: [],
      finProof: "",
      intake:"",
      career: "",
      scholarship: "",
      avgCtc: 0,
      semester: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "semester",
  });

  // Fetch stream options and (if editing) sub-course data
  useEffect(() => {
    const fetchStreams = async () => {
      try {
        const res = await apiClient.get<string[]>("/api/college/courses");
        setCourseOptions(res.data.map(n => ({ label: n, value: n })));
      } catch (err) {
        console.error(err);
      }
    };

    const fetchData = async () => {
      if (!subCourseId) return;
      setLoading(true);
      try {
        const res = await apiClient.get(`/api/college/${collegeId}/course/${courseId}/courses?subCourseId=${subCourseId}`);
        const course = res.data.subCourse;
        // Extract semesterX into array
        const semKeys = Object.keys(course).filter(k => /^semester\d+$/.test(k));
        const semArr = semKeys
          .sort((a,b) => +a.replace("semester","") - +b.replace("semester",""))
          .map(key => ({ amount: course[key] }));
        const base = {...course};
        semKeys.forEach(k => delete base[k]);
        reset({...base, semester: semArr});
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStreams();
    fetchData();
  }, [collegeId, courseId, subCourseId, reset]);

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

  // new stream
  const handleAddNewCourse = async () => {
    if (!newCourseName.trim()) return;
    try {
      await apiClient.post("/api/college/courses",{name:newCourseName});
      setCourseOptions(prev => [...prev,{label:newCourseName,value:newCourseName}]);
      setValue("name", newCourseName);
      setNewCourseName("");
    } catch(e){
      console.error(e);
    }
  };

  if (loading) return <Loader />;

  const languageReq = watch("languageRequired");

  return (
    <div className="container mx-auto p-6">
      <button className="text-blue-600 underline mb-4" onClick={() => router.back()}>
        Back
      </button>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-white p-6 rounded-lg shadow">
        {/* Stream Name */}
        <div className="col-span-full lg:col-span-1">
          <label className="block mb-1 font-medium">Stream Name</label>
          <Controller
            name="name"
            control={control}
            render={({ field:{value,onChange} }) => (
              <SearchableSelect
                options={courseOptions}
                value={value}
                onChange={onChange}
                placeholder="Select or search…"
                className="w-full"
              />
            )}
          />
          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={newCourseName}
              onChange={e=>setNewCourseName(e.target.value)}
              placeholder="Add new stream"
              className="border p-2 rounded flex-1"
            />
            <button type="button" onClick={handleAddNewCourse} className="bg-deepblue text-white px-4 rounded">
              Add
            </button>
          </div>
        </div>

        {/* Existing fields */}
        {contactFields.map(f=>(
          <div key={f.name}>
            <label className="block mb-1 font-medium text-deepblue">{f.label}</label>
            {f.type==="select" ? (
              <select {...register(f.name as any)} className="w-full border p-2 rounded">
                {f.options!.map(o=>(
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.type==="textarea" ? (
              <textarea {...register(f.name as any)} className="w-full border p-2 rounded" />
            ) : (
              <input
                type={f.type}
                {...register(f.name as any)}
                placeholder={f.placeholder}
                className="w-full border p-2 rounded"
              />
            )}
          </div>
        ))}

        {/* 1. Language requirement */}
        <div>
          <label className="block mb-1 font-medium">Language Requirement</label>
          <select {...register("languageRequired")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="REQUIRED">REQUIRED</option>
            <option value="NOT REQUIRED">NOT REQUIRED</option>
          </select>
        </div>
        {languageReq==="REQUIRED" && (
          <div>
            <label className="block mb-1 font-medium">Language</label>
            <input
              type="text"
              {...register("language", { required: true })}
              placeholder="Enter language"
              className="w-full border p-2 rounded"
            />
          </div>
        )}

        <div>
          <label className="block mb-1 font-medium">Admission Documents</label>
          <Controller
            name="admissionDoc"
            control={control}
            render={({ field: { value, onChange, ref } }) => (
              <Select
                //@ts-ignore
                inputRef={ref}
                options={admissionOptions}
                isMulti
                className="react-select-container"
                classNamePrefix="react-select"
                value={admissionOptions.filter((opt) => value?.includes(opt.value))}
                onChange={(selected) =>
                  onChange(selected.map((opt) => opt.value))
                }
                placeholder="Select admission documents..."
              />
            )}
          />
        </div>

        {/* 3. Financial Proof */}
        <div>
          <label className="block mb-1 font-medium">Financial Proof</label>
          <input
            type="text"
            {...register("finProof")}
            placeholder="e.g. Bank statement"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* 4. Career Info */}
        <div>
          <label className="block mb-1 font-medium">Career</label>
          <input
            type="text"
            {...register("career")}
            placeholder="Brief career summary"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* 5. Scholarship */}
        <div>
          <label className="block mb-1 font-medium">Scholarship</label>
          <input
            type="text"
            {...register("scholarship")}
            placeholder="Scholarship details"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* 6. Average CTC */}
        <div>
          <label className="block mb-1 font-medium">Avg CTC</label>
          <input
            type="number"
            {...register("avgCtc", { valueAsNumber: true })}
            placeholder="e.g. 5.5 LPA"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* Semester Fees */}
        <div className="lg:col-span-3">
          <label className="block mb-1 font-medium text-deepblue">Semester Fees</label>
          {fields.map((fld, i) => (
            <div key={fld.id} className="flex items-center gap-2 mb-2">
              <label className="w-1/4">Semester {i+1}</label>
              <input
                type="number"
                {...register(`semester.${i}.amount` as const, { valueAsNumber: true })}
                placeholder="Amount"
                className="flex-1 border p-2 rounded"
              />
              <button type="button" onClick={()=>remove(i)} className="text-red-500">✕</button>
            </div>
          ))}
          <button type="button" onClick={()=>append({amount:0})} className="bg-deepblue text-white px-4 py-2 rounded">
            Add Semester
          </button>
        </div>

        {/* Submit */}
        <div className="lg:col-span-3 text-right">
          <button type="submit" disabled={loading} className="bg-deepblue text-white px-6 py-2 rounded hover:opacity-90">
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
