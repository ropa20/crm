"use client";
import React, { useEffect, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import axios from "axios";
import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";

// Dynamically import ReactQuill to avoid SSR issues
const ReactQuill = dynamic(() => import("react-quill"), { ssr: false });

interface FieldConfig {
  label: string;
  name: string;
  type: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
}

interface AddEditProps {
  fields: FieldConfig[];
  initialData?: { [key: string]: any } | null;
  onSubmit: (data: { [key: string]: any }) => void;
}

// Helper function to get nested values from an object using dot notation
const getNestedValue = (obj: any, path: string) => {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

// Helper function to set nested values in an object using dot notation
const setNestedValue = (obj: any, path: string, value: any) => {
  const keys = path.split('.');
  let current = obj;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value;
    } else {
      current[key] = current[key] || {};
      current = current[key];
    }
  });
};

const AddEdit: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    if (initialData) {
      const filteredInitialData = Object.fromEntries(
        Object.entries(initialData).filter(
          ([key]) =>
            !fields.find((field) => field.name === key && field.type === "file")
        )
      );
      setFormValues(filteredInitialData);
    } else {
      setFormValues({});
    }
  }, [initialData, fields]);

  const handleFileUpload = async (
    file: File,
    fieldName: string,
    setFieldValue: (field: string, value: any) => void
  ) => {
    try {
      const response = await axios.post("/api/auth/sign_s3", {
        fileName: file.name,
        fileType: file.type,
      });
      const { uploadURL, fileURL } = response.data;

      await axios.put(uploadURL, file, {
        headers: { "Content-Type": file.type },
      });

      setFieldValue(fieldName, fileURL);
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("File upload failed. Please try again.");
    }
  };

  return (
    <div className="mx-auto bg-white shadow-lg rounded-lg p-8">
      <Formik
        initialValues={formValues}
        enableReinitialize
        onSubmit={(values) => {
          console.log("Submitting:", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue }) => (
          <Form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {fields.map((field) => {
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
                        className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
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

                if (field.type === "select") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      <Field
                        as="select"
                        name={field.name}
                        className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                      >
                        <option value="">Select an option</option>
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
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

                if (field.type === "editor") {
                  return (
                    <div key={field.name} className="flex flex-col w-full">
                      <label className="text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      <ReactQuill
                        value={getNestedValue(formValues, field.name) || ""}
                        onChange={(value) => {
                          const newFormValues = { ...formValues };
                          setNestedValue(newFormValues, field.name, value);
                          setFormValues(newFormValues);
                          setFieldValue(field.name, value);
                        }}
                        modules={{
                          toolbar: [
                            [{ font: [] }],
                            [{ header: [1, 2, false] }],
                            ["bold", "italic", "underline", "strike"],
                            [{ color: [] }, { background: [] }],
                            [{ script: "sub" }, { script: "super" }],
                            [{ list: "ordered" }, { list: "bullet" }],
                            ["blockquote", "code-block"],
                            [{ align: [] }],
                            ["link", "image"],
                            ["clean"],
                          ],
                        }}
                        formats={[
                          "header",
                          "font",
                          "size",
                          "bold",
                          "italic",
                          "underline",
                          "strike",
                          "blockquote",
                          "list",
                          "bullet",
                          "script",
                          "indent",
                          "align",
                          "color",
                          "background",
                          "link",
                          "image",
                        ]}
                        className="border border-gray-300 rounded-lg mt-1 w-full h-64 focus:ring focus:ring-deepblue focus:outline-none"
                        style={{ minHeight: "400px" }}
                      />
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }

                if (field.type === "file") {
                  return (
                    <div key={field.name} className="w-full">
                      <label className="block mb-2 text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                      {getNestedValue(formValues, field.name) && (
                        <img
                          src={getNestedValue(formValues, field.name) || ""}
                          alt={field.label}
                          className="w-80 h-auto mb-2"
                        />
                      )}
                      <input
                        type="file"
                        name={field.name}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, field.name, setFieldValue);
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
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
                      className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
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
            <div className="flex justify-center">
              <button
                type="submit"
                className="bg-deepblue text-white rounded-lg px-8 py-3 font-semibold hover:bg-parrotgreen transition duration-200"
              >
                Submit
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default AddEdit;

