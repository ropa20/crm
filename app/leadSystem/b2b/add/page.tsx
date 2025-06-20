// components/AddBusinessForm.tsx
"use client";
import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { b2bFields } from "@/app/constants/fields";
import apiClient from "@/app/utils/apiClient";
import { useEmployeeContext } from "@/app/contexts/employeeContext";

interface Option {
  value: string;
  label: string;
}
interface RemarkEntry {
  message: string;
  reminderTime: string;
}
const stepKeys = [
  "basic",
  "address",
  "details",
  "paymentInfo",
  "documentation",
  "remarks",
] as const;
type StepKey = typeof stepKeys[number];
const stepLabels = [
  "Basic Information",
  "Address & Location",
  "Business Details",
  "Commission / Payment Info",
  "Documentation",
  "Remarks & Internal Notes",
];

const B2BAddPageContent: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEdit = Boolean(editId);
  const { employeeId, employeeEmail } = useEmployeeContext();

  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = stepKeys.length;
  const progressWidth = ((currentStep + 1) / totalSteps) * 100;
  const [businessId, setBusinessId] = useState<string | null>(editId || null);

  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);
  const [otpError, setOtpError] = useState("");

  const [submittingStep, setSubmittingStep] = useState(false);
  const [stepError, setStepError] = useState("");
  const [loading, setLoading] = useState(isEdit);

  const [stateOptions, setStateOptions] = useState<Option[]>([]);
  const [loadingState, setLoadingState] = useState(false);
  const [cityOptions, setCityOptions] = useState<Option[]>([]);
  const [loadingCity, setLoadingCity] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [remarkEntries, setRemarkEntries] = useState<RemarkEntry[]>([{
    message: '',
    reminderTime: ''
  }]);
  const [timer, setTimer] = useState(120);
  const [isTimerOver, setIsTimerOver] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  type FlatData = Record<string, any>;
  const initializeFormData = (): Record<StepKey, FlatData> => {
    const initial = {} as Record<StepKey, FlatData>;
    stepKeys.forEach((key) => { initial[key] = {}; });
    return initial;
  };
  
  const [formData, setFormData] = useState<Record<StepKey, FlatData>>(initializeFormData());
    // Track selected country and state
  const selectedCountry = formData.address?.["basic.address.country"] || formData.address?.["address.country"] || "";

  const selectedState = formData.address?.["address.state"] || "";
  useEffect(() => {
    if (otpSent && !mobileVerified && !isTimerOver) {
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsTimerOver(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [otpSent, mobileVerified, isTimerOver]);
  // Flatten nested objects for edit
  const flatten = (obj: Record<string, any>, prefix = ""): FlatData =>
    Object.entries(obj).reduce((acc, [k, v]) => {
      const fullKey = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof File)) {
        Object.assign(acc, flatten(v, fullKey));
      } else {
        acc[fullKey] = v;
      }
      return acc;
    }, {} as FlatData);

  // Load existing data when editing
  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    apiClient.get(`/api/business?id=${editId}`)
      .then((res) => {
        const item = res.data;
        if (item) {
          setBusinessId(item._id);
          const data = initializeFormData();
          stepKeys.forEach((key) => {
            if (item[key]) Object.assign(data[key], flatten(item[key], key));
          });
          setFormData(data);
          setMobileVerified(true);
          setRemarkEntries(item?.remarks?.reminders || [])
          console.log(item?.remarks?.reminders)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [editId]);

  // Fetch employees and states
  useEffect(() => {
    setLoadingState(true);
    apiClient.get('/api/states')
      .then((r) => setStateOptions(r.data.map((i: any) => ({ value: i.value, label: i.label }))))
      .catch(console.error)
      .finally(() => setLoadingState(false));
  }, []);

  // Fetch cities when country is India and state changes
  useEffect(() => {
    if (selectedCountry === 'INDIA' && selectedState) {
      setLoadingCity(true);
      apiClient.get(`/api/cities?state=${encodeURIComponent(selectedState)}`)
        .then((r) => setCityOptions(r.data.cities?.map((i: any) => ({ value: i, label: i }))))
        .catch(console.error)
        .finally(() => setLoadingCity(false));
    } else {
      setCityOptions([]);
      setLoadingCity(false);
    }
  }, [selectedCountry, selectedState]);

  // Nest flat formData into payload
  const nestObject = (flat: FlatData): Record<string, any> => {
    const result: Record<string, any> = {};
    Object.entries(flat).forEach(([flatKey, value]) => {
      const parts = flatKey.split('.'); let cur = result;
      parts.forEach((p, i) => {
        if (i === parts.length - 1) cur[p] = value;
        else { cur[p] = cur[p] || {}; cur = cur[p]; }
      });
    });
    return result;
  };

  const renderRemarks = () => {
    const lastEntry = remarkEntries[remarkEntries.length - 1];
    const isLastEntryIncomplete = !lastEntry?.message?.trim() || !lastEntry?.reminderTime;

    return (
      <div className="mb-8">
        {remarkEntries?.map((entry, idx) => (
          <div key={idx} className="border p-4 rounded mb-4">
            <div className="mb-4">
              <div>
                <label className="block text-deepblue font-bold mb-1">Follow up Reminder</label>
                <input
                  type="datetime-local"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                  value={entry.reminderTime}
                  onChange={(e) => {
                    const newEntries = [...remarkEntries];
                    newEntries[idx].reminderTime = e.target.value;
                    setRemarkEntries(newEntries);
                  }}
                />
              </div>
              <label className="block text-deepblue font-bold mb-1">Remarks / Notes</label>
              <textarea
                value={entry.message}
                onChange={(e) => {
                  const newEntries = [...remarkEntries];
                  newEntries[idx].message = e.target.value;
                  setRemarkEntries(newEntries);
                }}
                className="shadow border rounded w-full py-2 px-3"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSetReminder(remarkEntries)}
              className="mx-2 text-white bg-deepblue p-2 rounded-lg"
            >
              Save Reminder
            </button>
            <button
              type="button"
              onClick={() =>
                setRemarkEntries((old) => old.filter((_, i) => i !== idx))
              }
              className="text-red-500 underline"
            >
              Remove Entry
            </button>
          </div>
        ))}

        <button
          type="button"
          disabled={isLastEntryIncomplete}
          onClick={() =>
            setRemarkEntries((old) => [...old, { message: "", reminderTime: "" }])
          }
          className={`py-1 px-4 rounded ${
            isLastEntryIncomplete
              ? "bg-gray-300 text-gray-600 cursor-not-allowed"
              : "bg-deepblue text-white"
          }`}
        >
          + Add Remark
        </button>
      </div>
    );
  };

  // Group fields by step
  const groupedFields = stepKeys.reduce((acc, key) => {
    acc[key] = b2bFields.filter((f) => f.name.startsWith(`${key}.`));
    return acc;
  }, {} as Record<StepKey, typeof b2bFields>);
  const currentStepKey = stepKeys[currentStep];
  const currentFormFields = groupedFields[currentStepKey];

  const mobileFieldName = useMemo(() => {
    if (currentStepKey !== 'basic') return null;
    const f = currentFormFields.find((f) => /phone|mobile/i.test(f.name));
    return f ? f.name.split('.')[1] : null;
  }, [currentStepKey]);

  // File upload via signed URL
  const handleFileUpload = async (
    file: File,
    name: string,
    setFieldValue: (f: string, v: any) => void,
    folderName?: string
  ) => {
    setUploading(true);
    const folder = folderName || name.split('.').pop();
    try {
      const { data } = await apiClient.post('/api/auth/sign_s3', { fileName: file.name, fileType: file.type, folderName: folder });
      const { uploadURL, fileURL } = data;
      const uploadRes = await fetch(uploadURL, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
      setFieldValue(name, fileURL);
    } catch (err) {
      console.error(err);
      alert('Upload failed.');
    } finally { setUploading(false); }
  };

  // OTP handlers
  const handleRequestOtp = async () => {
    if (!mobileFieldName) return;
    const fullName = `basic.${mobileFieldName}`;
    const phone = formData.basic[fullName];

    // validate +91XXXXXXXXXX format
    const re = /^\+91\d{10}$/;
    if (!re.test(phone)) {
      setOtpError("Wrong format: must be +91 followed by 10 digits");
      return;
    }

    setSendingOtp(true);
    setOtpError("");
    try {
      await apiClient.post('/api/request-otp', { phoneNumber: phone });
      setOtpSent(true);
    } catch {
      setOtpError('Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!mobileFieldName) return;
    if (!otpValue) return setOtpError('Enter OTP');
    setVerifyingOtp(true); setOtpError('');
    try {
      const fullName = `basic.${mobileFieldName}`;
      const phone = formData.basic[fullName];
      await apiClient.post('/api/verify-otp', { phoneNumber: phone, otp: otpValue });
      setMobileVerified(true);
    } catch {
      setOtpError('OTP verification failed');
    } finally { setVerifyingOtp(false); }
  };

  // Handle field changes
  const handleChange = (e: React.ChangeEvent<any>) => {
    const { name, type, value, checked, files } = e.target;
    if (!currentFormFields.some((f) => f.name === name)) return;
    let newVal: any;
    const def = currentFormFields.find((f) => f.name === name);
    if (type === 'checkbox' && (def?.type === 'multi-select' || def?.type === 'checkbox-group')) {
      const arr = formData[currentStepKey][name] || [];
      newVal = checked ? [...arr, value] : arr.filter((v: any) => v !== value);
    } else if (type === 'file' && files) {
      newVal = files[0];
    } else {
      newVal = value;
    }
    setFormData((prev) => ({ ...prev, [currentStepKey]: { ...prev[currentStepKey], [name]: newVal } }));
  };

  const handleMultiSelectChange = (name: string, selected: string[]) => {
    setFormData((prev) => ({ ...prev, [currentStepKey]: { ...prev[currentStepKey], [name]: selected } }));
  };

  const handleNext = async () => {
    setStepError('');
    setSubmittingStep(true);
    try {
      let payload: any;
      const key = stepKeys[currentStep];
      if (key === 'remarks') {
        // 1) build the nested object for this step
        const nested = nestObject(formData[key]);

        // 2) pull out the inner remarks object
        const remarkFields = nested.remarks as Record<string, any>;

        // 3) merge in your dynamic entries array
        payload = {
          remarks: {
            ...remarkFields,
            reminders: remarkEntries,
            relationshipManager: {employeeName: employeeEmail, employeeId: employeeId}
          }
        };
      } else {
        payload = nestObject(formData[key]);
      }
      if (!businessId) {
        const res = await apiClient.post('/api/business', payload);
        setBusinessId(res.data.id);
      } else {
        await apiClient.put(`/api/business?id=${businessId}`, payload);
      }
      if (currentStep < totalSteps - 1) {
        setCurrentStep(s => s + 1);
      } else {
        router.push(`/leadSystem/b2b`);
      }
    } catch (err: any) {
      setStepError(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmittingStep(false);
    }
  };

  const handleSetReminder = async (entry: any[]) => {
    console.log("clicked", entry);

    const lastEntry = entry[entry.length - 1];

    if (!lastEntry?.message?.trim()) {
      alert("Please enter a remark message.");
      return;
    }

    if (!lastEntry?.reminderTime) {
      alert("Please set a reminder time.");
      return;
    }

    try {
      const { data } = await apiClient.post("/api/reminders/set", {
        employeeId,
        message: lastEntry.message,
        time: lastEntry.reminderTime,
        businessId: businessId,
        type: "business"
      });

      if (data.success) {
        alert("✅ Reminder set!");
      } else {
        console.error("❌ Error setting reminder:", data.error);
      }
    } catch (error: any) {
      console.error("❌ Error setting reminder:", error.response?.data || error.message);
    }
  };

  const renderMultiSelect = (field: any) => {
    const vals: string[] = formData[currentStepKey][field.name] || [];
    return (
      <div className="flex flex-wrap">
        {field.options.map((opt: Option) => (
          <label key={opt.value} className="mr-4">
            <input type="checkbox" value={opt.value} checked={vals.includes(opt.value)} onChange={(e) => {
              const nv = e.target.checked ? [...vals, opt.value] : vals.filter((v) => v !== opt.value);
              handleMultiSelectChange(field.name, nv);
            }} className="mr-1" />
            {opt.label}
          </label>
        ))}
      </div>
    );
  };

  const renderField = (field: any) => {
    if (field.name === 'remarks.reminders') return renderRemarks();

    if (field.name === 'address.state' && selectedCountry !== 'INDIA') return null;
        // Custom city field behavior
    if (field.name === 'address.city') {
      if (selectedCountry !== 'INDIA') {
        return (
          <div key={field.name} className="mb-8">
            <label htmlFor={field.name} className="block text-deepblue font-bold mb-1">
              {field.label}{field.required && <span className="text-bloodred">*</span>}
            </label>
            <input
              type="text"
              id={field.name}
              name={field.name}
              value={formData[currentStepKey][field.name] || ""}
              onChange={handleChange}
              required={field.required}
              className="shadow border rounded w-full py-2 px-3 text-deepblue focus:outline-none"
            />
          </div>
        );
      }
    }
    const val = formData[currentStepKey][field.name] || "";
    const req = field.required || false;
    const loadingSelect =
      (field.name === 'address.state' && loadingState) ||
      (field.name === 'address.city' && loadingCity);

    let opts: Option[] | undefined;
    if (field.type === 'select') {
      if (field.name === 'address.state') opts = stateOptions;
      else if (field.name === 'address.city') opts = cityOptions;
      else opts = field.options;
    }

    const isMobile = field.isMobileField;

    return (
      <div key={field.name} className="mb-8">
        <label htmlFor={field.name} className="block text-deepblue font-bold mb-1">
          {field.label}{req && <span className="text-bloodred">*</span>}
        </label>

        {field.type === 'select' ? (
          loadingSelect ? <div>Loading...</div> : (
            <select id={field.name} name={field.name} value={val} onChange={handleChange} required={req} disabled={loadingSelect} className="shadow border rounded w-full py-2 px-3 text-deepblue focus:outline-none">
              <option value="">Select {field.label}</option>
              {opts?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )
        ) : field.type === 'multi-select' ? renderMultiSelect(field)
          : field.type === 'textarea' ? (<textarea id={field.name} name={field.name} value={val} onChange={handleChange} required={req} className="shadow border rounded w-full py-2 px-3 text-deepblue focus:outline-none" />)
          : field.type === 'file' ? (
            <>
              {val && (val.endsWith(".pdf") ? (
                <div className="flex flex-col items-start gap-2">
                  <img className="w-32 h-auto" src="/dummy.png" alt="PDF" />
                  <a
                    href={val}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline text-sm"
                  >
                    View PDF
                  </a>
                </div>
              ) : (
                <img className="w-40 h-auto" src={val} alt="Uploaded File" />
              ))}

              <input
                type="file"
                id={field.name}
                name={field.name}
                accept={field.accept}
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, field.name, (f, v) => setFormData(prev => ({ ...prev, [currentStepKey]: { ...prev[currentStepKey], [f]: v } })), field.folder);
                }}
                className="shadow border rounded w-full py-2 px-3 text-deepblue focus:outline-none"
                required={req}
              />
              {uploading && <p className="text-gray-500 text-sm mt-1">Uploading…</p>}
            </>
          ) : field.type === 'checkbox-group' ? (
            <div className="flex flex-wrap">
              {field.options.map((opt: Option) => (<label key={opt.value} className="mr-4"><input type="checkbox" name={field.name} value={opt.value} checked={val.includes(opt.value)} onChange={handleChange} className="mr-1" />{opt.label}</label>))}
            </div>
          ) : (
            <>
              <input
                type={field.type}
                id={field.name}
                name={field.name}
                value={val}
                onChange={handleChange}
                required={req}
                className="shadow border rounded w-full py-2 px-3 text-deepblue focus:outline-none"
              />

              {isMobile && (
                <div className="mt-2 flex flex-col space-y-2">
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      disabled={sendingOtp}
                      className="bg-deepblue text-white py-1 px-3 rounded w-fit"
                    >
                      {sendingOtp ? 'Sending...' : 'Verify Mobile'}
                    </button>
                  ) : !mobileVerified ? (
                    <>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          placeholder="OTP"
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          className="shadow border rounded py-1 px-2 text-deepblue focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={verifyingOtp}
                          className="bg-blue-500 text-white py-1 px-3 rounded"
                        >
                          {verifyingOtp ? 'Verifying...' : 'Submit OTP'}
                        </button>
                      </div>

                      {!isTimerOver ? (
                        <>
                          <p className="text-gray-600 text-sm">Resend available in {timer}s</p>
                          <button
                            type="button"
                            onClick={()=>setOtpSent(false)}
                            className="text-red-600 text-xs underline w-fit"
                          >
                            Change Number
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleRequestOtp}
                            className="text-blue-600 underline text-sm w-fit"
                          >
                            Resend OTP
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-green-600 font-bold text-lg">✓ Verified</span>
                  )}
                </div>
              )}

              {isMobile && otpError && <p className="text-red-600 text-sm mt-1">{otpError}</p>}
            </>
          )}
      </div>
    );
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    handleNext();
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="container mx-auto p-4">
      <button className="text-blue-500 underline mb-4" onClick={() => router.back()}>Back</button>
      <div className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
        <div className="relative pt-1 mb-4">
          <div className="overflow-hidden h-2 flex rounded bg-basicwhite"><div style={{ width: `${progressWidth}%` }} className="bg-bloodred h-full" /></div>
          <div className="flex justify-between text-sm mt-1">{stepLabels.map((lbl, i) => <span key={i} className={i === currentStep ? "text-deepblue font-bold" : "text-deepblue"}>{i+1}. {lbl}</span>)}</div>
        </div>
        <form ref={formRef} onSubmit={handleNextStep}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">{currentFormFields.map(renderField)}</div>
          {stepError && <p className="text-red-600 mt-2">{stepError}</p>}
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" onClick={() => setCurrentStep(s => Math.max(s - 1, 0))} className={`${currentStep===0 ? "invisible" : ""} bg-gray-100 text-deepblue font-bold py-2 px-4 rounded`}>Back</button>
            <button
              type="submit"
              disabled={submittingStep || (currentStep === 0 && !mobileVerified)}
              className={`${
                currentStep < totalSteps - 1 ? "bg-deepblue" : "bg-green-500"
              } text-white font-bold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {submittingStep
                ? currentStep < totalSteps - 1
                  ? "Saving..."
                  : "Submitting..."
                : currentStep < totalSteps - 1
                ? "Next"
                : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const B2BAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <B2BAddPageContent />
    </Suspense>
  );
};

export default B2BAddPage;