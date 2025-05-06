// app/components/AddEdit.tsx
"use client";

import React, { useEffect, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faEye } from "@fortawesome/free-solid-svg-icons";
import apiClient from "@/app/utils/apiClient";

interface FieldConfig {
  label: string;
  name: string;
  type: string;
  folder?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
  /** If present, only show this field when the named field matches the value(s) */
  dependsOn?: {
    field: string;
    value: string | number | boolean | Array<string | number | boolean>;
    valueIsNot: string;
  };
  trueValue?: any;
  falseValue?: any;
  display?: "horizontal" | "dropdown";
}

interface AddEditProps {
  fields: FieldConfig[];
  initialData?: { [key: string]: any } | null;
  onSubmit: (data: { [key: string]: any }) => void;
  grid?: number;
}

const AddEdit: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
  grid = 3,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      // strip out file fields from initialData
      const base = Object.fromEntries(
        Object.entries(initialData).filter(
          ([key]) =>
            !fields.some((f) => f.name === key && f.type === "file")
        )
      );
      setFormValues(base);
    } else {
      setFormValues({});
    }
  }, [initialData, fields]);

  const handleFileUpload = async (
    file: File,
    fieldName: string,
    setFieldValue: (field: string, value: any) => void,
    folderNameFromConfig?: string
  ) => {
    setLoading(true);
    const folderName = folderNameFromConfig || fieldName.split(".").pop();
    try {
      const { uploadURL, fileURL } = (await apiClient.post("/api/auth/sign_s3", {
        fileName: file.name,
        fileType: file.type,
        folderName,
      })).data;
      await fetch(uploadURL, { method: "PUT", body: file });
      setFieldValue(fieldName, fileURL);
    } catch (err) {
      console.error(err);
      alert("Upload failed");
    } finally {
      setLoading(false);
    }
  };

  // reorder: text-like, then editor, then file
  const ordered = [
    ...fields.filter(
      (f) =>
        !["file"].includes(f.type)
    ),
    ...fields.filter((f) => f.type === "file"),
  ];

  const openPDF = (url: string) => {
    const w = window.open(url, "_blank");
    if (!w) console.error("Popup blocked");
  };

  const handleDownload = async (url: string, name: string) => {
    try {
      const res = await fetch(
        `/api/download?url=${encodeURIComponent(url)}&filename=${name}`
      );
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = name;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } catch {
      console.error("Download failed");
    }
  };

  return (
    <div className="mx-auto bg-white shadow-lg rounded-lg p-8">
      {loading && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex items-center justify-center z-50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white"></div>
          <p className="text-white absolute mt-24">Uploading…</p>
        </div>
      )}
      <Formik
        initialValues={formValues}
        enableReinitialize
        onSubmit={(vals) => onSubmit(vals)}
      >
        {({ setFieldValue, values }) => (
          <Form className="space-y-6">
            <div
              className={`grid grid-cols-1 md:grid-cols-${grid} gap-6`}
            >
              {ordered.map((field) => {
                // dependency logic
                if (field.dependsOn) {
                    const actual = field.dependsOn.field
                      .split(".")
                      .reduce((acc: any, key: string) => acc?.[key], values);
                
                    // show-when-equal
                    if (field.dependsOn.value !== undefined) {
                      if (actual !== field.dependsOn.value) return null;
                    }
                    // show-when-not-equal
                    if (field.dependsOn.valueIsNot !== undefined) {
                      if (actual === field.dependsOn.valueIsNot) return null;
                    }
                  }

                // textarea
                if (field.type === "textarea") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      <Field
                        as="textarea"
                        name={field.name}
                        placeholder={field.placeholder}
                        className="border rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                      />
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }

                // select
                if (field.type === "select") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      <Field
                        as="select"
                        name={field.name}
                        className="border rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                      >
                        <option value="">Select {field.label}</option>
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Field>
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }

                // number
                if (field.type === "number") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      <Field
                        name={field.name}
                        type="number"
                        placeholder={field.placeholder}
                        className="border rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                        min={0}
                      />
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }

                // phone number
                if (field.type === "phoneNumber") {
                    return (
                        <div key={field.name} className="flex flex-col">
                            <label className="text-sm font-semibold text-deepblue">
                                {field.label}
                            </label>
                            <Field
                              name={field.name}
                                type="text"
                               placeholder={field.placeholder}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                                required={field.required}
                               maxLength={10} // Set maximum length to 10 digits
                               pattern="\d{10}" // Regex to ensure exactly 10 digits
                              title="Phone number must be exactly 10 digits"
                               onInput={(e : any) => {
                                   e.target.value = e.target.value.replace(/[^0-9]/g, ""); // Remove non-numeric characters
                               }}
                            />
                            <ErrorMessage
                                name={field.name}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                            />
                    </div>
                    );
                }

                // checkbox
                if (field.type === "checkbox") {
                    // default to boolean true/false if not provided
                    const T = field.trueValue ?? true;
                    const F = field.falseValue ?? false;
                
                    return (
                    <div key={field.name} className="flex items-center gap-2">
                        <Field name={field.name}>
                        {({ field: f }: any) => (
                            <input
                            type="checkbox"
                            checked={f.value === T}
                            onChange={(e) => {
                                // set to T if checked, else F
                                f.onChange({
                                target: { name: field.name, value: e.target.checked ? T : F },
                                });
                            }}
                            className="h-4 w-4"
                            />
                        )}
                        </Field>
                        <label className="text-sm font-medium text-deepblue">
                        {field.label}
                        </label>
                        <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                        />
                    </div>
                    );
                }

                // multiselect
                if (field.type === "multiselect") {
                    return (
                      <div key={field.name} className="flex flex-col">
                        <label className="text-sm font-semibold text-deepblue mb-1">
                          {field.label}
                        </label>
                        <Field name={field.name}>
                          {({
                            field: { value },
                            form: { setFieldValue },
                          }: any) => {
                            const selected: string[] = value || [];
                
                            if (field.display === "horizontal") {
                              // render as inline checkboxes
                              return (
                                <div className="flex flex-wrap gap-4">
                                  {field.options!.map((opt) => {
                                    const checked = selected.includes(opt.value);
                                    return (
                                      <label
                                        key={opt.value}
                                        className="flex items-center gap-1 text-sm"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={(e) => {
                                            const next = new Set(selected);
                                            e.target.checked
                                              ? next.add(opt.value)
                                              : next.delete(opt.value);
                                            setFieldValue(field.name, Array.from(next));
                                          }}
                                          className="h-4 w-4 accent-deepblue"
                                        />
                                        {opt.label}
                                      </label>
                                    );
                                  })}
                                </div>
                              );
                            } else {
                              // default: dropdown multiple
                              return (
                                <select
                                  multiple
                                  value={selected}
                                  onChange={(e) => {
                                    const opts = Array.from(
                                      (e.target as HTMLSelectElement).selectedOptions
                                    ).map((o) => o.value);
                                    setFieldValue(field.name, opts);
                                  }}
                                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-deepblue focus:border-deepblue"
                                >
                                  {field.options!.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              );
                            }
                          }}
                        </Field>
                        <ErrorMessage
                          name={field.name}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                }

                // file
                if (field.type === "file") {
                  const getVal = (n: string) =>
                    n
                      .split(".")
                      .reduce(
                        (acc: any, p: string) => acc?.[p],
                        initialData
                      );
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      {getVal(field.name) && (
                        <>
                          <img
                            src={
                              getVal(field.name).endsWith(".pdf")
                                ? "/dummy.png"
                                : getVal(field.name)
                            }
                            alt={field.label}
                            className="h-24 w-24 mb-2"
                          />
                          <div className="flex gap-4">
                            <button
                              type="button"
                              onClick={() => openPDF(getVal(field.name))}
                              className="text-blue-500 flex items-center"
                            >
                              <FontAwesomeIcon icon={faEye} className="mr-1" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDownload(
                                  getVal(field.name),
                                  field.name
                                )
                              }
                              className="text-blue-500 flex items-center"
                            >
                              <FontAwesomeIcon
                                icon={faDownload}
                                className="mr-1"
                              />
                              Download
                            </button>
                          </div>
                        </>
                      )}
                      <input
                        type="file"
                        name={field.name}
                        accept=".pdf,.jpg,.png"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            handleFileUpload(
                              f,
                              field.name,
                              setFieldValue,
                              field.folder
                            );
                        }}
                        className="border rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }

                return (
                  <div key={field.name} className="flex flex-col">
                    <label className="text-sm font-semibold text-deepblue">
                      {field.label}
                    </label>
                    <Field
                      name={field.name}
                      type={field.type}
                      placeholder={field.placeholder}
                      className="border rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                      required={field.required}
                    />
                    <ErrorMessage
                      name={field.name}
                      component="div"
                      className="text-red-500 text-xs mt-1"
                    />
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-blue-900 to-deepblue text-white font-semibold rounded-lg mt-6 hover:opacity-90 transition"
              disabled={loading}
            >
              Submit
            </button>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default AddEdit;