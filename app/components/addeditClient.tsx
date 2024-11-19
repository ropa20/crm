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
import axios from "axios";

interface FieldConfig {
  label: string;
  name: string;
  type: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
  dependencies?: { field: string; value: any };
}

interface AddEditProps {
  fields: FieldConfig[];
  initialData?: { [key: string]: any } | null;
  onSubmit: (data: { [key: string]: any }) => void;
}

const AddEditClient: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [stream, setStream] = useState("");
  const [testas, setTestas] = useState("");
  const [pgDuration, setPgDuration] = useState<number | null>(null);
  const [ugDuration, setUgDuration] = useState<number | null>(null);
  const [loading, setLoading] = useState(false); // Loading state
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
    setLoading(true); // Activate loading state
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
    }finally {
      setLoading(false); // Deactivate loading state
    }
  };
  const orderedFields = [
    ...fields.filter(
      (field) => field.type !== "file" && field.type !== "editor"
    ),
    ...fields.filter((field) => field.type === "editor"),
    ...fields.filter((field) => field.type === "file"),
  ];
  return (
    <div className="mx-auto bg-white shadow-lg rounded-lg p-8">
       {loading && (
      <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex items-center justify-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white border-opacity-75"></div>
        <p className="text-white text-lg mt-4 absolute top-2/3">Uploading...</p>
      </div>
    )}
      <Formik
        initialValues={formValues}
        enableReinitialize
        onSubmit={(values) => {
          console.log("Submitting:", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue, values }) => {
          useEffect(() => {
            setStream(values?.studentReg?.stream || "");
            setTestas(values?.docField?.testas || "");
          }, [values?.studentReg?.stream, values?.docField?.testas]);

          return (
            <Form className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {orderedFields.map((field) => {
                  const fieldName = field.name;

                  if (field.type === "textarea") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        <label
                          htmlFor={fieldName}
                          className="text-sm font-semibold text-deepblue"
                        >
                          {field.label}
                        </label>
                        <Field
                          as="textarea"
                          name={fieldName}
                          placeholder={field.placeholder}
                          className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                          required={field.required}
                        />
                        <ErrorMessage
                          name={fieldName}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                  }

                  if (field.type === "select") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        <label
                          htmlFor={fieldName}
                          className="text-sm font-semibold text-deepblue"
                        >
                          {field.label}
                        </label>
                        <Field
                          as="select"
                          name={fieldName}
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
                          name={fieldName}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                  }

                  if (field.type === "checkbox") {
                    const { values, setFieldValue } =
                      useFormikContext<FormikValues>();

                    return (
                      <div key={fieldName} className="flex items-center">
                        <Field
                          type="checkbox"
                          name={fieldName}
                          checked={!!values[fieldName as keyof FormikValues]}
                          onChange={() =>
                            setFieldValue(
                              fieldName,
                              !values[fieldName as keyof FormikValues]
                            )
                          }
                          className="mr-2 focus:ring focus:ring-deepblue"
                          required={field.required}
                        />
                        <label
                          htmlFor={fieldName}
                          className="text-sm font-semibold text-deepblue"
                        >
                          {field.label}
                        </label>
                        <ErrorMessage
                          name={fieldName}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                  }
                  if (field.type === "file") {
                    const getValue = (name: any) => {
                      // Access the nested field value
                      const fieldParts = name.split("."); // Split the nested field name into parts
                      return fieldParts.reduce(
                        (acc: any, part: any) => acc?.[part],
                        formValues
                      ); // Access the nested value
                    };

                    return (
                      <div key={field.name} className="w-full">
                        <label className="block mb-2 text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                        {getValue(field.name) && (
                          <img
                            src={getValue(field.name) || ""}
                            alt={field.label}
                            className="w-60 h-auto mb-2"
                          />
                        )}
                        <input
                          type="file"
                          name={field.name}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              // Handle the file upload and update the nested field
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
                    <div key={fieldName} className="flex flex-col">
                      <label
                        htmlFor={fieldName}
                        className="text-sm font-semibold text-deepblue"
                      >
                        {field.label}
                      </label>
                      <Field
                        name={fieldName}
                        type={field.type}
                        placeholder={field.placeholder}
                        className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                      />
                      <ErrorMessage
                        name={fieldName}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                })}
                {/* Conditional rendering for nested fields */}
                {(stream === "PG" || stream === "PHD") && (
                  <>
                    <div className="flex flex-col">
                      {/* UG Duration Selector */}
                      <label
                        htmlFor="ugDuration"
                        className="text-sm font-semibold text-deepblue"
                      >
                        UG Duration
                      </label>
                      <Field
                        as="select"
                        name="academicField.ugDuration"
                        className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                          const selectedValue = Number(e.target.value);
                          setUgDuration(selectedValue);
                          setFieldValue(
                            "academicField.ugDuration",
                            selectedValue
                          ); // Update Formik's value
                        }}
                      >
                        <option value="">Select UG Duration</option>
                        <option value="2">2 Years</option>
                        <option value="3">3 Years</option>
                        <option value="4">4 Years</option>
                      </Field>

                      {/* Dynamic File Upload Inputs */}
                      {ugDuration &&
                        Array.from({
                          length:
                            ugDuration === 2 ? 4 : ugDuration === 3 ? 6 : 8,
                        }).map((_, idx) => (
                          <div key={`ug-upload-${idx}`} className="mt-4">
                            <label className="text-sm font-semibold text-deepblue mb-2">
                              UG Semester {idx + 1}
                            </label>
                            <input
                              type="file"
                              name={`academicField.ugFile${idx + 1}`}
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) {
                                  handleFileUpload(
                                    file,
                                    `academicField.ugFile${idx + 1}`,
                                    setFieldValue
                                  );
                                }
                              }}
                              accept=".pdf, .jpg, .jpeg, .png"
                              className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                            />
                            <ErrorMessage
                              name={`academicField.ugFile${idx + 1}`}
                              component="div"
                              className="text-red-500 text-xs mt-1"
                            />
                          </div>
                        ))}

                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Provisional degree
                        </label>
                        <input
                          type="file"
                          name="academicField.ug_provisionalDegree"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              handleFileUpload(
                                file,
                                "academicField.ug_provisionalDegree",
                                setFieldValue
                              );
                            }
                          }}
                          accept=".pdf, .jpg, .jpeg, .png"
                          className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                        />
                        <ErrorMessage
                          name="academicField.ug-provisionalDegree"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Complete degree
                        </label>
                        <input
                          type="file"
                          name="academicField.ug_completeDegree"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              handleFileUpload(
                                file,
                                "academicField.ug_completeDegree",
                                setFieldValue
                              );
                            }
                          }}
                          accept=".pdf, .jpg, .jpeg, .png"
                          className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                        />
                        <ErrorMessage
                          name="academicField.ug_completeDegree"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Transcript
                        </label>
                        <input
                          type="file"
                          name="academicField.ug_transcript"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              handleFileUpload(
                                file,
                                "academicField.ug_transcript",
                                setFieldValue
                              );
                            }
                          }}
                          accept=".pdf, .jpg, .jpeg, .png"
                          className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                        />
                        <ErrorMessage
                          name="academicField.ug_transcript"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    </div>
                  </>
                )}
                {/* Conditional rendering for PHD stream */}
                {stream === "PHD" && (
                  <div className="flex flex-col">
                    {/* PG Duration Selector */}
                    <label
                      htmlFor="pgDuration"
                      className="text-sm font-semibold text-deepblue"
                    >
                      PG Duration
                    </label>
                    <Field
                      as="select"
                      name="academicField.pgDuration"
                      className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                        const selectedValue = Number(e.target.value);
                        setPgDuration(selectedValue);
                        setFieldValue(
                          "academicField.pgDuration",
                          selectedValue
                        ); // Update Formik's state
                      }}
                    >
                      <option value="">Select PG Duration</option>
                      <option value="1">1 Year</option>
                      <option value="2">2 Years</option>
                      <option value="3">3 Years</option>
                    </Field>

                    {/* Dynamic File Upload Inputs */}
                    {pgDuration &&
                      Array.from({
                        length: pgDuration === 1 ? 2 : pgDuration === 2 ? 4 : 6,
                      }).map((_, idx) => (
                        <div key={`pg-upload-${idx}`} className="mt-4">
                          <label className="text-sm font-semibold text-deepblue mb-2">
                            PG Semester {idx + 1}
                          </label>
                          <input
                            type="file"
                            name={`academicField.pgFile${idx + 1}`}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) {
                                handleFileUpload(
                                  file,
                                  `academicField.pgFile${idx + 1}`,
                                  setFieldValue
                                );
                              }
                            }}
                            accept=".pdf, .jpg, .jpeg, .png"
                            className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                          />
                          <ErrorMessage
                            name={`academicField.pgFile${idx + 1}`}
                            component="div"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>
                      ))}

                    <div className="flex flex-col mt-5">
                      <label className="text-sm font-semibold text-deepblue">
                        PG Provisional degree
                      </label>
                      <input
                        type="file"
                        name="academicField.pg_provisionalDegree"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "academicField.pg_provisionalDegree",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="academicField.pg_provisionalDegree"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                    <div className="flex flex-col mt-5">
                      <label className="text-sm font-semibold text-deepblue">
                        PG Complete degree
                      </label>
                      <input
                        type="file"
                        name="academicField.pg_completeDegree"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "academicField.pg_completeDegree",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="academicField.pg_completeDegree"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                    <div className="flex flex-col mt-5">
                      <label className="text-sm font-semibold text-deepblue">
                        PG Transcript
                      </label>
                      <input
                        type="file"
                        name="academicField.pg_transcript"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleFileUpload(
                              file,
                              "academicField.pg_transcript",
                              setFieldValue
                            );
                          }
                        }}
                        accept=".pdf, .jpg, .jpeg, .png"
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                      />
                      <ErrorMessage
                        name="academicField.pg_transcript"
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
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
