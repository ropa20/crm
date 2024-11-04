"use client";
import React, { useEffect, useState } from "react";
import {
  ErrorMessage,
  Field,
  Form,
  Formik,
  useFormikContext,
  FormikValues,
} from "formik";
import { contacts } from "../utils/validation.utils"; // Import the validation schema
import axios from "axios"; // For API calls
import { nanoid } from "nanoid"; // Import nanoid for unique identifiers

interface FieldConfig {
  label: string;
  name: string;
  type: string;
  placeholder?: string;
  options?: { value: string; label: string }[]; // For select fields
  required?: boolean;
  dependencies?: { field: string; value: any }; // Dependencies for conditional rendering
}

interface AddEditProps {
  fields: FieldConfig[];
  initialData?: { [key: string]: any } | null; // Allow null as well
  onSubmit: (data: { [key: string]: any }) => void;
}

const AddEditClient: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [stream, setStream] = useState(""); // State for stream selection
  const [testas, setTestas] = useState(""); // State for testas selection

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
    console.log("file", File);

    try {
      const response = await axios.post("/api/auth/sign_s3", {
        fileName: file.name,
        fileType: file.type,
      });

      const { uploadURL, fileURL } = response.data;

      await axios.put(uploadURL, file, {
        headers: {
          "Content-Type": file.type,
        },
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
        // validationSchema={contacts}
        onSubmit={(values) => {
          console.log("Submitting:", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue, values }) => {
          // Track changes to the stream and testas values
          useEffect(() => {
            setStream(values.stream || "");
            setTestas(values.testas || "");
          }, [values.stream, values.testas]);

          return (
            <Form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {fields.map((field) => {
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
                  if (field.type === "checkbox") {
                    const { values, setFieldValue } =
                      useFormikContext<FormikValues>(); // Typecast as FormikValues

                    return (
                      <div key={field.name} className="flex items-center">
                        <Field
                          type="checkbox"
                          name={field.name}
                          checked={!!values[field.name as keyof FormikValues]} // Ensures a boolean value
                          onChange={() =>
                            setFieldValue(
                              field.name,
                              !values[field.name as keyof FormikValues]
                            )
                          } // Toggles the value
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
                  if (field.type === "file") {
                    return (
                      <div key={field.name} className="w-full">
                        <label className="block mb-2 text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                        {initialData?.[field.name] && (
                          <div className="mb-2 text-sm text-gray-700">
                            <img
                              src={initialData[field.name]}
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

                  // Render the input fields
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
                })}
                {/* Conditional rendering for UG PDF upload based on stream */}
                {stream === "PG" && (
                  <div className="flex flex-col">
                    <label className="text-sm font-semibold text-deepblue">
                      Upload UG PDF
                    </label>
                    <input
                      type="file"
                      name="ugPdf"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          handleFileUpload(file, "ugPdf", setFieldValue);
                        }
                      }}
                      accept=".pdf, .jpg, .jpeg, .png"
                      className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                    />
                    <ErrorMessage
                      name="ugPdf"
                      component="div"
                      className="text-red-500 text-xs mt-1"
                    />
                  </div>
                )}
                {/* Conditional rendering for TESTAS fields based on testas selection */}
                {testas === "REQUIRED" && (
                  <>
                    <div className="flex flex-col">
                      <label
                        htmlFor="testasRegistration"
                        className="text-sm font-semibold text-deepblue"
                      >
                        Testas Registration
                      </label>
                      <input
                        type="file"
                        name="testasRegistration"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "testasRegistration",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="testasRegistration"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label
                        htmlFor="testasAdmitCard"
                        className="text-sm font-semibold text-deepblue"
                      >
                        Testas Admit Card
                      </label>
                      <input
                        type="file"
                        name="testasAdmitCard"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "testasAdmitCard",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="testasAdmitCard"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label
                        htmlFor="testasCertificate"
                        className="text-sm font-semibold text-deepblue"
                      >
                        Testas Certificate
                      </label>
                      <input
                        type="file"
                        name="testasCertificate"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "testasCertificate",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="testasCertificate"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-deepblue text-white font-semibold py-2 rounded-lg hover:bg-blue-700 transition duration-200"
              >
                Submit
              </button>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default AddEditClient;
