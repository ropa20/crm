// app/college/[collegeId]/course/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import SearchableSelect from "@/app/components/searchableSelect";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
import Select from "react-select";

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

const CollegeAddPageContent: React.FC = () => {
  const router = useRouter();
  const { collegeId } = useParams() as { collegeId: string };
  const courseId = useSearchParams().get("courseId");
  const [loading, setLoading] = useState(false);
  const [courseOptions, setCourseOptions] = useState<{ label: string; value: string }[]>([]);
  const [newCourseName, setNewCourseName] = useState("");

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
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
      // language requirement toggle + input
      languageReq: "",
      language: "",
      stream: "",
      // new
      admissionDoc: [] as string[],
      finProof: "",
      career: "",
      intake: "",
      scholarship: "",
      avgCtc: "",
      // semester array
      semester: [] as { amount: string }[],
    },
  });

  const languageReq = watch("languageReq");

  const { fields, append, remove } = useFieldArray({
    control,
    name: "semester",
  });

  // load courses & existing course (if editing)
  useEffect(() => {
    const loadCourses = async () => {
      try {
        const res = await apiClient.get<string[]>("/api/college/courses");
        setCourseOptions(res.data.map((n) => ({ label: n, value: n })));
      } catch (e) {
        console.error(e);
      }
    };

    const loadCourseData = async () => {
      if (!courseId) return;
      setLoading(true);
      try {
        const res = await apiClient.get(
          `/api/college/${collegeId}/course?courseId=${courseId}`
        );
        const c = res.data.course;
        // extract semesters
        const semKeys = Object.keys(c).filter((k) => /^semester\d+$/.test(k));
        const semArr = semKeys
          .sort(
            (a, b) =>
              +a.replace("semester", "") - +b.replace("semester", "")
          )
          .map((k) => ({ amount: c[k].toString() }));
        // remove them
        const base = { ...c };
        semKeys.forEach((k) => delete (base as any)[k]);

        reset({ ...base, semester: semArr });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
    loadCourseData();
  }, [collegeId, courseId, reset]);

  const handleAddNewCourse = async () => {
    if (!newCourseName.trim()) return;
    try {
      await apiClient.post("/api/college/courses", { name: newCourseName });
      setCourseOptions((prev) => [
        ...prev,
        { label: newCourseName, value: newCourseName },
      ]);
      setValue("name", newCourseName);
      setNewCourseName("");
    } catch (e) {
      console.error(e);
    }
  };

  const onSubmit = async (data: any) => {
    // flatten semesters
    const semPayload: Record<string, number> = {};
    data.semester.forEach((s: any, i: number) => {
      semPayload[`semester${i}`] = Number(s.amount || 0);
    });
    delete data.semester;

    // clear language if not required
    if (data.languageReq !== "REQUIRED") data.language = "";

    try {
      const url = `/api/college/${collegeId}/course`;
      const method = courseId ? "PUT" : "POST";
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, ...semPayload }),
      });
      router.push(`/college/${collegeId}`);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteCourse = async (name: string) => {
    if (!confirm(`Delete course "${name}"?`)) return;
    try {
      await apiClient.delete(
        `/api/college/courses?name=${encodeURIComponent(name)}`
      );
      setCourseOptions((prev) => prev.filter((o) => o.value !== name));
    } catch (e) {
      console.error(e);
      alert("Delete failed");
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
        {/* Course Name */}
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
          <div className="flex gap-2 mt-2">
            <input
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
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

        {/* Existing text/number/textarea fields */}
        {[
          ["eligibility", "Eligibility", "text"],
          ["applicationDate", "Application Date", "date"],
          ["criteria", "Criteria", "select", ["UG", "PG", "MBA", "MEDICINE"]],
          ["duration", "Duration (yrs)", "number"],
          ["intake", "Intake month", "text"],
          ["applicationFee", "Application Fee", "number"],
          ["admissionCharges", "Admission Charges", "number"],
          ["erpFeePerYear", "ERP Fee / Yr", "number"],
          ["libraryMedicalFee", "Library/Med Fee", "number"],
          ["internalExamFee", "Internal Exam Fee", "number"],
          ["tuitionFeePerYear", "Tuition Fee / Yr", "number"],
          ["totalFeePerYear", "Total Fee / Yr", "number"],
          ["registrationFee", "Registration Fee", "number"],
          ["academicFee", "Academic Fee", "number"],
          ["softSkills", "Soft Skills", "textarea"],
          ["unitFee", "Unit Fee", "number"],
          ["totalFeeFullCourse", "Total Course Fee", "number"],
        ].map(([name, label, type, opts]: any) => (
          <div key={name}>
            <label className="block mb-1 font-medium">{label}</label>
            {type === "textarea" ? (
              <textarea
                {...register(name)}
                className="w-full border p-2 rounded"
              />
            ) : type === "select" ? (
              <select
                {...register(name)}
                className="w-full border p-2 rounded"
              >
                <option value="">Select</option>
                {opts.map((o: string) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...register(name)}
                type={type}
                className="w-full border p-2 rounded"
              />
            )}
          </div>
        ))}

        {/* Degree */}
        <div>
          <label className="block mb-1 font-medium">Degree</label>
          <select {...register("degree")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
            <option value="PHD">PHD</option>
          </select>
        </div>

        {/* Language Requirement */}
        <div>
          <label className="block mb-1 font-medium">Language Req</label>
          <select
            {...register("languageReq")}
            className="w-full border p-2 rounded"
          >
            <option value="">Select</option>
            <option value="REQUIRED">Required</option>
            <option value="NOT REQUIRED">Not Required</option>
          </select>
        </div>
        {languageReq === "REQUIRED" && (
          <div>
            <label className="block mb-1 font-medium">Language</label>
            <input
              {...register("language")}
              type="text"
              placeholder="Enter language"
              className="w-full border p-2 rounded"
              required
            />
          </div>
        )}

        {/* Stream */}
        <div>
          <label className="block mb-1 font-medium">Stream</label>
          <select {...register("stream")} className="w-full border p-2 rounded">
            <option value="">Select</option>
            <option value="REQUIRED">Required</option>
            <option value="NOT REQUIRED">Not Required</option>
          </select>
        </div>

        {/* Admission Documents */}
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
        {/* Financial Proof */}
        <div>
          <label className="block mb-1 font-medium">FinProof</label>
          <input
            {...register("finProof")}
            type="text"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* Career */}
        <div>
          <label className="block mb-1 font-medium">Career</label>
          <input
            {...register("career")}
            type="text"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* Scholarship */}
        <div>
          <label className="block mb-1 font-medium">Scholarship</label>
          <input
            {...register("scholarship")}
            type="text"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* Avg CTC */}
        <div>
          <label className="block mb-1 font-medium">Avg CTC</label>
          <input
            {...register("avgCtc")}
            type="number"
            className="w-full border p-2 rounded"
          />
        </div>

        {/* Semester Fees */}
        <div className="col-span-full md:col-span-2">
          <label className="block mb-2 font-medium">Semester Fees</label>
          {fields.map((f, i) => (
            <div key={f.id} className="flex items-center gap-2 mb-2">
              <label className="w-1/6">Sem {i + 1}:</label>
              <input
                type="number"
                {...register(`semester.${i}.amount` as const)}
                className="border p-2 rounded flex-1"
                placeholder="Amount"
              />
              <button
                type="button"
                onClick={() => remove(i)}
                className="text-red-500"
              >
                ✕
              </button>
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

        {/* Submit */}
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

export default function CollegeAddPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CollegeAddPageContent />
    </Suspense>
  );
}
