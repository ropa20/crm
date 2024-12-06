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
  validation?: any; // Validation schema(s)
}

const AddEditClient: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
  validation,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [stream, setStream] = useState("");
  const [testas, setTestas] = useState("");
  const [pgDuration, setPgDuration] = useState<number | null>(null);
  const [ugDuration, setUgDuration] = useState<number | null>(null);
  const [loading, setLoading] = useState(false); // Loading state
  const [europassPackage, setEuropassPackage] = useState(""); // Loading state
  const [invoiceFiles, setInvoiceFiles] = useState([{}]);
  const [showModal, setShowModal] = useState(false);
  const [customPackage, setCustomPackage] = useState("");
  const [selectedPackage, setSelectedPackage] = useState(""); // State for selected package
  const [selectedCountry, setSelectedCountry]=useState("");
  const [country, setCountry] = useState("");
  const [customCountry, setCustomCountry] = useState("");
  const [state, setState] = useState("");
  const [customState, setCustomState] = useState("");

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
    if (
      fieldName === "academicField.passportSizePhoto" &&
      file.size > 30 * 1024
    ) {
      // 30KB in bytes
      alert("File size exceeds 30KB. Please select a smaller image.");
      return;
    }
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
    } finally {
      setLoading(false); // Deactivate loading state
    }
  };
  const orderedFields = [
    ...fields.filter((field) => field.type !== "editor"),
    ...fields.filter((field) => field.type === "editor"),
  ];

  return (
    <div className="mx-auto bg-white shadow-lg rounded-lg p-8">
      {loading && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex items-center justify-center z-50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white border-opacity-75"></div>
          <p className="text-white text-lg mt-4 absolute top-2/3">
            Uploading...
          </p>
        </div>
      )}
      <Formik
        initialValues={formValues}
        enableReinitialize
        // validate={validation}
        // validationSchema={validation}
        // Apply the validation schema here
        onSubmit={(values) => {
          console.log("Submitting:", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue, values }) => {
          useEffect(() => {
            setStream(values?.studentReg?.stream || "");
            setTestas(values?.docField?.testas || null);
            setUgDuration(values?.academicField?.ugDuration);
            setPgDuration(values?.academicField?.pgDuration);
            setEuropassPackage(values?.studentReg?.europassPackage || "");
            setCountry(values?.studentReg?.country || "");
            setState(values?.studentReg?.state || "")

          }, [
            values?.studentReg?.stream,
            values?.docField?.testas,
            values?.academicField?.ugDuration,
            values?.academicField?.pgDuration,
            values?.studentReg?.europassPackage,
            values?.studentReg?.country,
            values?.studentReg?.state,

          ]);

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
                  if (field.type === "invoice") {
                    return (
                      <div className="flex flex-col gap-4">
                        {invoiceFiles.map((_, index) => (
                          <div key={index} className="flex flex-col">
                            <label
                              htmlFor={`invoiceFile${index}`}
                              className="text-sm font-semibold text-deepblue"
                            >
                              Invoice {index + 1}
                            </label>
                            <input
                              type="file"
                              name={`docField.invoiceFile${index}`}
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) {
                                  handleFileUpload(
                                    file,
                                    `docField.invoiceFile${index}`,
                                    setFieldValue
                                  );
                                }
                              }}
                              accept=".pdf, .jpg, .jpeg, .png"
                              className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                            />
                            <ErrorMessage
                              name={`docField.invoiceFile${index}`}
                              component="div"
                              className="text-red-500 text-xs mt-1"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setInvoiceFiles([...invoiceFiles, {}])}
                          className="bg-deepblue text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-300"
                        >
                          Add Another Invoice
                        </button>
                      </div>
                    );
                  }
                  if (field.type === "package") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label
                          htmlFor={fieldName}
                          className="text-sm font-semibold text-deepblue"
                        >
                          {field.label}
                        </label>

                        {/* Dynamic Field Rendering */}
                        {selectedPackage !== " " &&
                        (!europassPackage ||
                          field.options?.some(
                            (option) => option.value === europassPackage
                          )) ? (
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={selectedPackage || europassPackage || ""}
                            onChange={(event: any) => {
                              const selectedValue = event.target.value;

                              // Switch to input field if "Others" is selected
                              if (selectedValue === " ") {
                                setCustomPackage(""); // Clear any previous custom input
                              }

                              setSelectedPackage(selectedValue);
                              setFieldValue(fieldName, selectedValue);
                            }}
                            required={field.required}
                          >
                            <option value="">Select an option</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                            <option value=" ">Others</option>
                          </Field>
                        ) : (
                          <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                            {/* Input Field for Custom Package */}
                            <input
                              type="text"
                              value={customPackage || europassPackage || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setCustomPackage(value);
                                setFieldValue(fieldName, value);
                              }}
                              placeholder="Enter custom package"
                              className="w-full focus:outline-none"
                            />
                            {/* Reset Button */}
                            <p
                              className="cursor-pointer text-gray-500 ml-2"
                              onClick={() => {
                                // Reset to initial dropdown state
                                setSelectedPackage(""); // Reset dropdown
                                setCustomPackage(""); // Clear custom input
                                setFieldValue(fieldName, ""); // Reset form value
                              }}
                            >
                              X
                            </p>
                          </div>
                        )}

                        {/* Error Message */}
                        <ErrorMessage
                          name={fieldName}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                  }
                  if (field.type === "testas") {
                    return (
                      <>
                        {/* Dropdown for Testas */}
                        <div className="flex flex-col mb-4">
                          <label
                            htmlFor="testasDropdown"
                            className="text-sm font-semibold text-deepblue"
                          >
                            Testas
                          </label>
                          <select
                            id="testasDropdown"
                            name="docField.testas"
                            value={values?.docField?.testas || ""} // Ensure the selected value is properly set for edit mode
                            onChange={(e) => {
                              setFieldValue("docField.testas", e.target.value);
                            }}
                            className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                          >
                            <option value="">Select an option</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ErrorMessage
                            name="docField.testas"
                            component="div"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>

                        {/* Conditionally render input fields if the selected option is "REQUIRED" */}
                        {values?.docField?.testas === "REQUIRED" && (
                          <>
                            {/* Testas Registration */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="testasRegistration"
                                className="text-sm font-semibold text-deepblue"
                              >
                                Testas Registration
                              </label>
                              <select
                                id="testasRegistration"
                                name="docField.testasRegistration"
                                value={
                                  values?.docField?.testasRegistration || ""
                                }
                                onChange={(e) => {
                                  setFieldValue(
                                    "docField.testasRegistration",
                                    e.target.value
                                  );
                                }}
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              >
                                <option value="">Select an option</option>
                                <option value="DONE">DONE</option>
                                <option value="PENDING">PENDING</option>
                              </select>
                              <ErrorMessage
                                name="docField.testasRegistration"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>

                            {/* Testas Admit Card */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="testasAdmitCard"
                                className="text-sm font-semibold text-deepblue"
                              >
                                Testas Admit Card
                              </label>
                              <input
                                type="file"
                                name="docField.testasAdmitCard"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.testasAdmitCard",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.testasAdmitCard"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>

                            {/* Testas Certificate */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="testasCertificate"
                                className="text-sm font-semibold text-deepblue"
                              >
                                Testas Certificate
                              </label>
                              <input
                                type="file"
                                name="docField.testasCertificate"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.testasCertificate",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.testasCertificate"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          </>
                        )}
                      </>
                    );
                  }
                  if (field.type === "aps") {
                    return (
                      <>
                        {/* Dropdown for Testas */}
                        <div className="flex flex-col mb-4">
                          <label
                            htmlFor="aps"
                            className="text-sm font-semibold text-deepblue"
                          >
                            APS
                          </label>
                          <select
                            id="apsDropdown"
                            name="docField.aps"
                            value={values?.docField?.aps || ""} // Ensure the selected value is properly set for edit mode
                            onChange={(e) => {
                              setFieldValue("docField.aps", e.target.value);
                            }}
                            className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                          >
                            <option value="">Select an option</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ErrorMessage
                            name="docField.aps"
                            component="div"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>

                        {/* Conditionally render input fields if the selected option is "REQUIRED" */}
                        {values?.docField?.aps === "REQUIRED" && (
                          <>
                            {/* APS Receipt */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="apsReceipt"
                                className="text-sm font-semibold text-deepblue"
                              >
                                APS Receipt (pdf only)
                              </label>
                              <input
                                type="file"
                                name="docField.apsReceipt"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.apsReceipt",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.apsReceipt"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>

                            {/* APS Student Authorized letter */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="apsStudentAuthLetter"
                                className="text-sm font-semibold text-deepblue"
                              >
                                APS Student Authorized letter (pdf only)
                              </label>
                              <input
                                type="file"
                                name="docField.apsAuthLetter"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.apsAuthLetter",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.apsAuthLetter"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                            {/* APS Consent letter */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="apsConsentLetter"
                                className="text-sm font-semibold text-deepblue"
                              >
                                APS Student Consent letter (pdf only)
                              </label>
                              <input
                                type="file"
                                name="docField.apsConsentLetter"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.apsConsentLetter",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.apsConsentLetter"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>

                            {/* APS Certificate */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="apsCertificate"
                                className="text-sm font-semibold text-deepblue"
                              >
                                APS Certificate (pdf only)
                              </label>
                              <input
                                type="file"
                                name="docField.apsCertificate"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.apsCertificate",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.apsCertificate"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          </>
                        )}
                      </>
                    );
                  }
                  if (field.type === "language") {
                    return (
                      <>
                        {/* Dropdown for Testas */}
                        <div className="flex flex-col mb-4">
                          <label
                            htmlFor="germanLanguage"
                            className="text-sm font-semibold text-deepblue"
                          >
                            German Language
                          </label>
                          <select
                            id="germanLanguage"
                            name="docField.germanLanguage"
                            value={values?.docField?.germanLanguage || ""} // Ensure the selected value is properly set for edit mode
                            onChange={(e) => {
                              setFieldValue(
                                "docField.germanLanguage",
                                e.target.value
                              );
                            }}
                            className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                          >
                            <option value="">Select an option</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ErrorMessage
                            name="docField.germanLanguage"
                            component="div"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>

                        {/* Conditionally render input fields if the selected option is "REQUIRED" */}
                        {values?.docField?.germanLanguage === "REQUIRED" && (
                          <>
                            {/* Language Admission receipt */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="germanLanguageReceipt"
                                className="text-sm font-semibold text-deepblue"
                              >
                                German Language Receipt (pdf only)
                              </label>
                              <input
                                type="file"
                                name="docField.germanLanguageReceipt"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.germanLanguageReceipt",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.germanLanguageReceipt"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          </>
                        )}
                      </>
                    );
                  }
                  if (field.type === "country") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dynamic Field Rendering */}
                        {selectedCountry !== " " &&
                        (!country ||
                          field.options?.some((option) => option.value === country)) ? (
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={selectedCountry || country || ""}
                            onChange={(event:any) => {
                              const selectedValue = event.target.value;
                  
                              // Switch to input field if "Others" is selected
                              if (selectedValue === " ") {
                                setCustomCountry(""); // Clear any previous custom input
                              }
                  
                              setSelectedCountry(selectedValue);
                              setFieldValue(fieldName, selectedValue);
                            }}
                            required={field.required}
                          >
                            <option value="">Select an option</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                            <option value=" ">Others</option>
                          </Field>
                        ) : (
                          <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                            {/* Input Field for Custom Package */}
                            <input
                              type="text"
                              value={customCountry || country || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setCustomCountry(value);
                                setFieldValue(fieldName, value);
                              }}
                              placeholder="Enter custom package"
                              className="w-full focus:outline-none"
                            />
                            {/* Reset Button */}
                            <p
                              className="cursor-pointer text-gray-500 ml-2"
                              onClick={() => {
                                // Reset to initial dropdown state
                                setSelectedCountry(""); // Reset dropdown
                                setCustomCountry(""); // Clear custom input
                                setFieldValue(fieldName, ""); // Reset form value
                              }}
                            >
                              X
                            </p>
                          </div>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage
                          name={fieldName}
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                    );
                  }
                  
                  if (field.type === "state") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dynamic Field Rendering for State */}
                        {(selectedCountry === "INDIA" ||country!=="INDIA" || selectedCountry === " ") ? (
                          // If "India" is selected or "Others" is selected
                          selectedCountry === "INDIA" ? (
                            // Dropdown for States when India is selected
                            <Field
                              as="select"
                              name={fieldName}
                              className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                              value={state || ""}
                              onChange={(event: any) => {
                                const selectedState = event.target.value;
                                setState(selectedState);
                                setFieldValue(fieldName, selectedState);
                              }}
                              required={field.required}
                            >
                              <option value="">Select State</option>
                              {/* @ts-ignore */}
                              {field?.options.map((stateOption) => (
                                <option key={stateOption.value} value={stateOption.value}>
                                  {stateOption.label}
                                </option>
                              ))}
                            </Field>
                          ) : (
                            // Input field for custom state when "Others" is selected
                            <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                              <input
                                type="text"
                                value={customState || state || ""} // Show customState or existing state value
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setCustomState(value);
                                  setFieldValue(fieldName, value);
                                }}
                                placeholder="Enter custom state"
                                className="w-full focus:outline-none"
                              />
                              {/* Reset Button */}
                              <p
                                className="cursor-pointer text-gray-500 ml-2"
                                onClick={() => {
                                  // Reset to initial dropdown state
                                  setCustomState(""); // Clear custom state input
                                  setFieldValue(fieldName, ""); // Reset form value
                                }}
                              >
                                X
                              </p>
                            </div>
                          )
                        ) : (
                          // Dropdown for other countries' states
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={state || ""}
                            onChange={(event: any) => {
                              const selectedState = event.target.value;
                              setState(selectedState);
                              setFieldValue(fieldName, selectedState);
                            }}
                            required={field.required}
                          >
                            <option value="">Select State</option>
                            {/* Add other state options or dynamic options here */}
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </Field>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage
                          name={fieldName}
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
                {/* Conditional rendering PG nested fields */}
                {stream === "PG" && (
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
                          console.log(selectedValue, "ug duration");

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
                        }).map((_, idx) => {
                          const fieldKey = `academicField.ugFile${idx + 1}`;
                          const existingFileURL =
                            values?.academicField?.[`ugFile${idx + 1}`];
                          console.log(
                            "fileug",
                            values?.academicField?.[`ugFile${idx + 1}`]
                          );

                          return (
                            <div key={`ug-upload-${idx}`} className="mt-4">
                              <label className="text-sm font-semibold text-deepblue mb-2">
                                UG Semester {idx + 1}
                              </label>
                              {existingFileURL && (
                                <img
                                  src={existingFileURL}
                                  alt={`UG Semester ${idx + 1}`}
                                  className="w-60 h-auto mb-2"
                                />
                              )}
                              <input
                                type="file"
                                name={fieldKey}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      fieldKey,
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name={fieldKey}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Transcript
                        </label>
                        {values?.academicField?.ug_transcript && (
                          <img
                            src={values.academicField.ug_transcript}
                            alt="UG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Provisional degree
                        </label>
                        {values?.academicField?.ug_provisionalDegree && (
                          <img
                            src={values.academicField.ug_provisionalDegree}
                            alt="UG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                          name="academicField.ug_provisionalDegree"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Complete degree
                        </label>
                        {values?.academicField?.ug_completeDegree && (
                          <img
                            src={values.academicField.ug_completeDegree}
                            alt="UG Complete degree"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                    </div>
                  </>
                )}

                {/* Conditional rendering PG and PHD nested fields */}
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
                          console.log(selectedValue, "ug duration");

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
                        }).map((_, idx) => {
                          const fieldKey = `academicField.ugFile${idx + 1}`;
                          const existingFileURL =
                            values?.academicField?.[`ugFile${idx + 1}`];
                          console.log(
                            "fileug",
                            values?.academicField?.[`ugFile${idx + 1}`]
                          );

                          return (
                            <div key={`ug-upload-${idx}`} className="mt-4">
                              <label className="text-sm font-semibold text-deepblue mb-2">
                                UG Semester {idx + 1}
                              </label>
                              {existingFileURL && (
                                <img
                                  src={existingFileURL}
                                  alt={`UG Semester ${idx + 1}`}
                                  className="w-60 h-auto mb-2"
                                />
                              )}
                              <input
                                type="file"
                                name={fieldKey}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      fieldKey,
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name={fieldKey}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Transcript
                        </label>
                        {values?.academicField?.ug_transcript && (
                          <img
                            src={values.academicField.ug_transcript}
                            alt="UG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Provisional degree
                        </label>
                        {values?.academicField?.ug_provisionalDegree && (
                          <img
                            src={values.academicField.ug_provisionalDegree}
                            alt="UG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                          name="academicField.ug_provisionalDegree"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          UG Complete degree
                        </label>
                        {values?.academicField?.ug_completeDegree && (
                          <img
                            src={values.academicField.ug_completeDegree}
                            alt="UG Complete degree"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                    </div>

                    {/* PHD */}
                    <div className="flex flex-col">
                      {/* UG Duration Selector */}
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
                          ); // Update Formik's value
                        }}
                      >
                        <option value="">Select PG Duration</option>
                        <option value="1">1 Years</option>
                        <option value="2">2 Years</option>
                        <option value="3">3 Years</option>
                      </Field>

                      {/* Dynamic File Upload Inputs */}
                      {pgDuration &&
                        Array.from({
                          length:
                            pgDuration === 1 ? 2 : pgDuration === 2 ? 4 : 6,
                        }).map((_, idx) => {
                          const fieldKey = `academicField.pgFile${idx + 1}`;
                          const existingFileURL =
                            values?.academicField?.[`pgFile${idx + 1}`];
                          return (
                            <div key={`pg-upload-${idx}`} className="mt-4">
                              <label className="text-sm font-semibold text-deepblue mb-2">
                                PG Semester {idx + 1}
                              </label>
                              {existingFileURL && (
                                <img
                                  src={existingFileURL}
                                  alt={`PG Semester ${idx + 1}`}
                                  className="w-60 h-auto mb-2"
                                />
                              )}
                              <input
                                type="file"
                                name={fieldKey}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      fieldKey,
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name={fieldKey}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          PG Transcript
                        </label>
                        {values?.academicField?.pg_transcript && (
                          <img
                            src={values.academicField.pg_transcript}
                            alt="PG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                      <div className="flex flex-col mt-5">
                        <label className="text-sm font-semibold text-deepblue">
                          PG Provisional degree
                        </label>
                        {values?.academicField?.pg_provisionalDegree && (
                          <img
                            src={values.academicField.pg_provisionalDegree}
                            alt="PG Transcript"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
                        {values?.academicField?.pg_completeDegree && (
                          <img
                            src={values.academicField.pg_completeDegree}
                            alt="PG Complete degree"
                            className="w-60 h-auto mb-2"
                          />
                        )}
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
