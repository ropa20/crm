// app/college/[collegeId]/course/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import {
  useForm,
  FormProvider,
  useFieldArray,
  Controller,
  useFormContext,
} from "react-hook-form";
import SearchableSelect from "@/app/components/searchableSelect";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
import Select from "react-select";

// 11. Admission document options
const admissionOptions = [
  "10TH MARKSHEET",
  "10TH CERTIFICATE",
  "10TH ADMIT CARD",
  "12TH MARKSHEET",
  "12TH CERTIFICATE",
  "SECONDARY-SCHOOL LEAVING CERTIFICATE",
  "12TH ADMIT CARD",
  "PASSPORT",
  "AADHAR CARD",
  "LETTER OF RECOMMENDATION (MIN 3)",
  "JEE MAIN/ADVANCED (IF QUALIFIED)",
  "EXTRACURRICULAR CERTIFICATE",
  "INTERNSHIP CERTIFICATE",
  "EXPERIENCE LETTER",
  "TESTAS (MIN MARKS 110)",
  "IELTS",
];

// 5. Duration options 1,1.5,...,6
const durationOptions = Array.from({ length: 11 }, (_, i) => 1 + 0.5 * i).map((v) => ({
  label: `${v}`,
  value: `${v}`,
}));

export default function CollegeAddPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CollegeForm />
    </Suspense>
  );
}

function CollegeForm() {
  const router = useRouter();
  const { collegeId } = useParams() as { collegeId: string };
  const courseId = useSearchParams().get("courseId");
  const [loading, setLoading] = useState(false);
  const [streamOptions, setStreamOptions] = useState<{ label: string; value: string }[]>([]);
  const [languageOptions, setLanguageOptions] = useState<{ label: string; value: string }[]>([]);
  const [newStream, setNewStream] = useState("");
  const [newLanguage, setNewLanguage] = useState("");
  const [newAdmReq, setNewAdmReq] = useState("");
  const [admReqOptions, setAdmReqOptions] = useState<{ label: string; value: string }[]>([]);
  const [newArea, setNewArea] = useState("");
  const [areaOptions, setAreaOptions] = useState<{ label: string; value: string }[]>([]);
  // -- RHF setup --
  const methods = useForm({
    defaultValues: {
      stream: "", stream_publish: true,
      degree: "", degree_publish: true,
      name: "", name_publish: true,
      credit: "", credit_publish: true,
      duration: "", duration_publish: true,
      intakes: [] as { month: string; deadline: string }[], intakes_publish: true,
      applicationFee: "", applicationFee_publish: true,
      branchLocation: "", branchLocation_publish: true,
      language: [] as string[], language_publish: true,
      languageReq: "", languageReq_publish: true,
      admissionDoc: [] as string[], admissionDoc_publish: true,
      admissionEligibility: "", admissionEligibility_publish: true,
      totalFeePerYear: "", totalFeePerYear_publish: true,
      totalCourseFee: "", totalCourseFee_publish: true,
      enrollmentFee: "", enrollmentFee_publish: true,
      financialRequirement: "", financialRequirement_publish: true,
      futureCareer: "", futureCareer_publish: true,
      avgCtc: "", avgCtc_publish: true,
      scholarship: "", scholarship_publish: true,
      // now a string[] directly
      semester: [] as string[], semester_publish: true,
    },
  });
  const { register, control, handleSubmit, reset, watch, setValue } = methods;

  // dynamic arrays
  const intakes = useFieldArray({ control, name: "intakes" })
  
  //@ts-ignore
  const semesters = useFieldArray<string>({ control, name: "semester" });
  const semValues = watch("semester");

  // load options & existing
  useEffect(() => {
    // streams & languages
    apiClient.get<string[]>("/api/college/courses").then((r) =>
      setStreamOptions(r.data.map((s) => ({ label: s, value: s })))
    );
    apiClient.get<string[]>("/api/college/streams").then((r) =>
      setAreaOptions(r.data.map((s) => ({ label: s, value: s })))
    );
    apiClient.get<string[]>("/api/college/languages").then((r) =>
      setLanguageOptions(r.data.map((l) => ({ label: l, value: l })))
    );
    apiClient.get<string[]>("/api/college/admReqs").then((r) =>
      setAdmReqOptions(r.data.map((l) => ({ label: l, value: l })))
    );
    if (!courseId) return;
    setLoading(true);
    apiClient
      .get(`/api/college/${collegeId}/course?courseId=${courseId}`)
      .then((r) => {
        const c = r.data.course;
        // intakes
        const intakeEntries = (c.intakes || []).map((x: any) => ({
          month: x.month,
          deadline: x.deadline,
        }));
        // strip out
        const base = { ...c };
        delete (base as any).intakes;

        // reset with primitive string[]
        reset({ ...base, intakes: intakeEntries });
      })
      .finally(() => setLoading(false));
  }, [collegeId, courseId, reset]);

  const onSubmit = async (data: any) => {
    // data.semester is now a string[] already
    const payload = { ...data };
    const method = courseId ? "PUT" : "POST";
    await fetch(`/api/college/${collegeId}/course`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    router.push(`/college/${collegeId}`);
  };

  const addStream = async () => {
    if (!newStream.trim()) return;
    await apiClient.post("/api/college/courses", { name: newStream });
    setStreamOptions((prev) => [...prev, { label: newStream, value: newStream }]);
    setValue("stream", newStream);
    setNewStream("");
  };
  const addArea = async () => {
    if (!newArea.trim()) return;
    await apiClient.post("/api/college/streams", { name: newArea });
    setAreaOptions((prev) => [...prev, { label: newArea, value: newArea }]);
    //@ts-ignore
    setValue("area", newArea);
    setNewArea("");
  };
  const addAdmReq = async () => {
    if (!newAdmReq.trim()) return;
    await apiClient.post("/api/college/admReqs", { name: newAdmReq });
    setAdmReqOptions((prev) => [...prev, { label: newAdmReq, value: newAdmReq }]);
    //@ts-ignore
    setValue("admissionDoc", newAdmReq);
    setNewAdmReq("");
  };
  const addLanguage = async () => {
    if (!newLanguage.trim()) return;
    await apiClient.post("/api/college/languages", { name: newLanguage });
    setLanguageOptions((prev) => [...prev, { label: newLanguage, value: newLanguage }]);
    //@ts-ignore
    setValue("language", newLanguage);
    setNewLanguage("");
  };
  const deleteCourse = async (name: string) => {
    if (!confirm(`Delete course "${name}"?`)) return;
    try {
      await apiClient.delete(
        `/api/college/courses?name=${encodeURIComponent(name)}`
      );
      setStreamOptions((prev) => prev.filter((o) => o.value !== name));
    } catch (e) {
      console.error(e);
      alert("Delete failed");
    }
  };
  const deleteArea = async (name: string) => {
    if (!confirm(`Delete area "${name}"?`)) return;
    try {
      await apiClient.delete(
        `/api/college/streams?name=${encodeURIComponent(name)}`
      );
      setAreaOptions((prev) => prev.filter((o) => o.value !== name));
    } catch (e) {
      console.error(e);
      alert("Delete failed");
    }
  };
  const deleteAdmReq = async (name: string) => {
    if (!confirm(`Delete Admission Requirement "${name}"?`)) return;
    try {
      await apiClient.delete(
        `/api/college/admReqs?name=${encodeURIComponent(name)}`
      );
      setAdmReqOptions((prev) => prev.filter((o) => o.value !== name));
    } catch (e) {
      console.error(e);
      alert("Delete failed");
    }
  };
  const deleteLanguage = async (name: string) => {
    if (!confirm(`Delete language "${name}"?`)) return;
    try {
      await apiClient.delete(
        `/api/college/languages?name=${encodeURIComponent(name)}`
      );
      setLanguageOptions((prev) => prev.filter((o) => o.value !== name));
    } catch (e) {
      console.error(e);
      alert("Delete failed");
    }
  };
  if (loading) return <Loader />;

  return (
    <FormProvider {...methods}>
      <div className="container mx-auto p-4">
        <button className="underline text-blue-500 mb-4" onClick={() => router.back()}>
          Back
        </button>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white p-6 rounded"
        >
          {/* 1. Subject Area */}
          <Section label="Subject Area (stream)" publish="stream_publish">
            <Controller
              name="stream"
              control={control}
              render={({ field: { value, onChange } }) => (
                <SearchableSelect
                  options={areaOptions}
                  value={value}
                  onChange={onChange}
                  placeholder="Select or search…"
                  className="w-full"
                  onDelete={deleteArea}
                />
              )}
            />
            <div className="flex gap-2 mt-2">
              <input
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                placeholder="Add new area"
                className="border p-2 rounded flex-1"
              />
              <button type="button" onClick={addArea} className="bg-deepblue text-white px-4 rounded">
                Add
              </button>
            </div>
          </Section>

          {/* 2. Degree */}
          <Section label="Degree" publish="degree_publish">
            <select {...register("degree")} className="w-full border p-2 rounded">
              <option value="">Select</option>
              <option>UG</option>
              <option>PG</option>
              <option>PHD</option>
            </select>
          </Section>

          {/* 3. Course Name */}
          <Section label="Course Name" publish="name_publish">
            <Controller
              name="name"
              control={control}
              render={({ field: { value, onChange } }) => (
                <SearchableSelect
                  options={streamOptions}
                  value={value}
                  onChange={onChange}
                  placeholder="Select or search…"
                  className="w-full"
                  onDelete={deleteCourse}
                />
              )}
            />
            <div className="flex gap-2 mt-2">
              <input
                value={newStream}
                onChange={(e) => setNewStream(e.target.value)}
                placeholder="Add new course"
                className="border p-2 rounded flex-1"
              />
              <button type="button" onClick={addStream} className="bg-deepblue text-white px-4 rounded">
                Add
              </button>
            </div>
          </Section>

          {/* 4. Credits */}
          <Section label="Credits (ECTS)" publish="credit_publish">
            <select {...register("credit")} className="w-full border p-2 rounded">
              <option value="">Select</option>
              <option>60</option>
              <option>90</option>
              <option>120</option>
              <option>180</option>
              <option>210</option>
            </select>
          </Section>

          {/* 5. Duration */}
          <Section label="Duration (years)" publish="duration_publish">
            <select {...register("duration")} className="w-full border p-2 rounded">
              <option value="">Select</option>
              {durationOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Section>

          {/* 6. Intakes & Deadlines */}
          <Section label="Intake Months & Deadlines" publish="intakes_publish">
            {intakes.fields.map((fld, idx) => (
              <div key={fld.id} className="flex gap-1 mb-2">
                <input
                  {...register(`intakes.${idx}.month` as const)}
                  placeholder="Month"
                  className="border p-2 rounded flex-1"
                />
                <input
                  {...register(`intakes.${idx}.deadline` as const)}
                  type="date"
                  className="border p-2 rounded flex-1"
                />
                <button
                  type="button"
                  onClick={() => intakes.remove(idx)}
                  className="text-red-500"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => intakes.append({ month: "", deadline: "" })}
              className="bg-deepblue text-white px-2 py-2 rounded"
            >
              Add Intake
            </button>
          </Section>

          {/* 7. Application Fee */}
          <Section label="Application Fee" publish="applicationFee_publish">
            <input
              {...register("applicationFee")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 8. Branch Location */}
          <Section label="College Branch Location" publish="branchLocation_publish">
            <input
              {...register("branchLocation")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 9. Language */}
          <Section label="Course Language" publish="language_publish">
          <Controller
              name="language"
              control={control}
              render={({ field: { value, onChange } }) => (
                <SearchableSelect
                  options={languageOptions}
                  value={value}
                  onChange={onChange}
                  placeholder="Select or search…"
                  className="w-full"
                  onDelete={deleteLanguage}
                  isMulti
                />
              )}
            />
            <div className="flex gap-2 mt-2">
              <input
                value={newLanguage}
                onChange={(e) => setNewLanguage(e.target.value)}
                placeholder="Add new language"
                className="border p-2 rounded flex-1"
              />
              <button
                type="button"
                onClick={addLanguage}
                className="bg-deepblue text-white px-4 rounded"
              >
                Add
              </button>
            </div>
          </Section>

          {/* 10. Language Requirement */}
          <Section label="Course Language Requirement" publish="languageReq_publish">
            <input
              {...register("languageReq")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 11. Admission Document */}
            <Section label="Admission Document" publish="admissionDoc_publish">
            <Controller
                  name="admissionDoc"
                  control={control}
                  render={({ field }) => (
                  <Select
                      {...field}
                      //@ts-ignore
                      options={admissionOptions.map((s) => ({ label: s, value: s }))}
                      isMulti
                      closeMenuOnSelect={false}
                      classNamePrefix="react-select"
                      placeholder="Select admission docs..."
                      isSearchable
                  />
                  )}
              />
            </Section>

          {/* 12. Admission Eligibility Requirements */}
          <Section label="Admission Eligibility Requirements" publish="admissionEligibility_publish">
          <Controller
              name="admissionEligibility"
              control={control}
              render={({ field: { value, onChange } }) => (
                <SearchableSelect
                  options={admReqOptions}
                  value={value}
                  onChange={onChange}
                  placeholder="Select or search…"
                  className="w-full"
                  onDelete={deleteAdmReq}
                  isMulti
                />
              )}
            />
            <div className="flex gap-2 mt-2">
              <input
                value={newAdmReq}
                onChange={(e) => setNewAdmReq(e.target.value)}
                placeholder="Add new eligibility requirement"
                className="border p-2 rounded flex-1"
              />
              <button type="button" onClick={addAdmReq} className="bg-deepblue text-white px-4 rounded">
                Add
              </button>
            </div>
          </Section>

          {/* 13. Total Fee / Year */}
          <Section label="Total Fee / Year" publish="totalFeePerYear_publish">
            <input
              {...register("totalFeePerYear")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 14. Total Course Fee */}
          <Section label="Total Course Fee" publish="totalCourseFee_publish">
            <input
              {...register("totalCourseFee")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 15. Enrollment Fee */}
          <Section label="Enrollment Fee" publish="enrollmentFee_publish">
            <input
              {...register("enrollmentFee")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 16. Financial Requirement */}
          <Section label="Financial Requirement" publish="financialRequirement_publish">
            <input
              {...register("financialRequirement")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 17. Your Future Career */}
          <Section label="Your Future Career" publish="futureCareer_publish">
            <input
              {...register("futureCareer")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 18. Average CTC */}
          <Section label="Average CTC" publish="avgCtc_publish">
            <input
              {...register("avgCtc")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 19. Scholarship */}
          <Section label="Scholarship" publish="scholarship_publish">
            <input
              {...register("scholarship")}
              type="text"
              className="w-full border p-2 rounded"
            />
          </Section>

          {/* 20. Semester Fees */}
          <Section label="Semester Fees" publish="semester_publish">
            {semesters.fields.map((field, i) => (
                <div key={field.id} className="flex items-center gap-2 mb-2">
                <label className="w-1/6">Sem {i + 1}</label>
                <Controller
                    name={`semester.${i}`}
                    control={control}
                    render={({ field: { value, onChange } }) => (
                    <input
                        type="text"
                        placeholder="Amount"
                        className="border p-2 rounded flex-1"
                        value={value ?? ""}
                        onChange={onChange}
                    />
                    )}
                />
                <button
                    type="button"
                    onClick={() => semesters.remove(i)}
                    className="text-red-500"
                >
                    ✕
                </button>
                </div>
            ))}

            <button
                type="button"
                //@ts-ignore
                onClick={() => semesters.append("")}
                className="bg-deepblue text-white px-4 py-2 rounded"
            >
                Add Semester
            </button>
           </Section>


          {/* Submit */}
          <div className="col-span-full text-right">
            <button
              type="submit"
              className="bg-deepblue text-white px-6 py-2 rounded-lg"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </FormProvider>
  );
}

// Section wrapper consuming RHF context
function Section({
  label,
  publish,
  children,
}: {
  label: string;
  publish: string;
  children: React.ReactNode;
}) {
  const { register } = useFormContext();
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{label}</h3>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" {...register(publish)} />
          <span>Publish</span>
        </label>
      </div>
      <div>{children}</div>
    </div>
  );
}
