"use client";
import React, { useEffect, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import axios from "axios";

interface FieldConfig {
  label: string;
  name: string;
  type: string;
  placeholder?: string;
  options?: { value: string; label: string }[]; // For select fields
  required?: boolean;
}

interface AddEditProps {
  fields: FieldConfig[];
  initialData?: { [key: string]: any } | null; // Allow null as well
  onSubmit: (data: { [key: string]: any }) => void;
}

const AddEdit: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      // Remove file fields from initial values since we cannot set file input values programmatically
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
    console.log("file", File);

    try {
      const response = await axios.post("/api/auth/sign_s3", {
        fileName: file.name,
        fileType: file.type,
      });
      console.log("API Response:", response.data); // Debugging log
      const { uploadURL, fileURL } = response.data;

      await axios.put(uploadURL, file, {
        headers: {
          "Content-Type": file.type,
        },
      });

   // Set the S3 link as the field value
   setFieldValue(fieldName, fileURL);

   console.log("File uploaded successfully. File URL:", fileURL); 
   alert("File URL successfully generated!");// Optional: Log URL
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
        onSubmit={(values) => onSubmit(values)}
      >
        {({ setFieldValue }) => (
          <Form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {fields.map((field) => {
                // Handle the different field types
                if (field.type === "textarea") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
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
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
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

                if (field.type === "date") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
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
                }

                if (field.type === "checkbox") {
                  return (
                    <div key={field.name} className="flex items-center">
                      <Field
                        type="checkbox"
                        name={field.name}
                        className="mr-2 focus:ring focus:ring-deepblue"
                        required={field.required}
                      />
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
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

                // Default to text field
                if (field.type === "text") {
                  return (
                    <div key={field.name} className="flex flex-col">
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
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
                }
                if (field.type === "file") {
                  return (
                    <div key={field.name} className="w-full">
                      <label className="block mb-2 text-sm font-semibold text-deepblue">
                        {field.label}
                      </label>
                       {/* Display preview if the fileURL is set */}
        {formValues[field.name] && (
          <div className="mb-2 text-sm text-gray-700">
            <img
              src={formValues[field.name]}
              alt={field.label}
              className="w-80 h-auto mb-2"
            />
                        </div>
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
              })}
            </div>

            <div className="flex justify-center">
              <button
                type="submit"
                className="bg-deepblue text-white rounded-lg px-8 py-3 font-semibold hover:bg-parrotgreen transition duration-200"
              >
                {initialData ? "Edit" : "Add"}
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default AddEdit;
