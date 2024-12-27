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
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faEye } from "@fortawesome/free-solid-svg-icons";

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
  validation?: any; // Validation schema(s)
  academic?: boolean;
  grid?: string;
}

const AddEditClient: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
  validation,
  academic,
  grid
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [stream, setStream] = useState("");
  const [testas, setTestas] = useState("");
  const [pgDuration, setPgDuration] = useState<number | null>(null);
  const [ugDuration, setUgDuration] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [europassPackage, setEuropassPackage] = useState("");
  const [invoiceFiles, setInvoiceFiles] = useState([{}]);
  const [lorFiles, setLorFiles] = useState([{}]);
  const [lomFiles, setLomFiles] = useState([{}]);
  const [sopFiles, setSopFiles] = useState([{}]);

  const [semesterFiles, setSemesterFiles] = useState([{}]);

  const [showModal, setShowModal] = useState(false);
  const [customPackage, setCustomPackage] = useState("");
  const [selectedPackage, setSelectedPackage] = useState("");
  const [selectedCountry, setSelectedCountry]=useState("INDIA");
  const [country, setCountry] = useState("");
  const [customCountry, setCustomCountry] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [course, setCourse] = useState("");
  const [session, setSession] = useState("");
  const [exam, setExam] = useState("")
  const [customState, setCustomState] = useState("");
  const [customCity, setCustomCity] = useState("");
  const [customCourse, setCustomCourse] = useState("");
  const [customSession, setCustomSession] = useState("");
  const [customExam, setCustomExam] = useState("");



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
  const handleDownload = async (url: string, label: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = label;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading the file", error);
    }
  };
  const openPDF = (url: string) => {
    const pdfWindow = window.open(url, "_blank");
    if (!pdfWindow) {
      console.error("Failed to open PDF in a new window.");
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
            setCity(values?.studentReg?.cityApplyingFor || "")
            setCourse(values?.studentReg?.courseApplyingFor || "")
          }, [
            values?.studentReg?.stream,
            values?.docField?.testas,
            values?.academicField?.ugDuration,
            values?.academicField?.pgDuration,
            values?.studentReg?.europassPackage,
            values?.studentReg?.country,
            values?.studentReg?.state,
            // values?.studentReg?.cityApplyingFor,
            values?.studentReg?.courseApplyingFor
          ]);

          return (
            <Form className="space-y-6">
              <div className={`grid grid-cols-1 md:grid-cols-${grid ? 2 : 3} gap-6`}>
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
                      const fieldParts = name.split(".");
                      return fieldParts.reduce(
                        (acc: any, part: any) => acc?.[part],
                        formValues
                      ); 
                    };
                    return (
                      <div key={field.name} className="w-full">
                        <label className="block mb-2 text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                        {getValue(field.name) && (
                          <div className="flex flex-col justify-center items-center"><img
                            src={getValue(field.name)?.endsWith("pdf") ? "/dummy.png" : getValue(field.name) || ""}
                            alt={field.label}
                            className="w-auto h-[100px] mb-2" /><div className="flex space-x-4 mt-2">
                              <button
                                onClick={() => openPDF(getValue(field.name))}
                                className="text-blue-500 hover:text-blue-700 flex items-center"
                              >
                                <FontAwesomeIcon icon={faEye} className="mr-2" />
                                View PDF
                              </button>
                              <button
                                onClick={() => handleDownload(getValue(field.name), fieldName)}
                                className="text-blue-500 hover:text-blue-700 flex items-center"
                              >
                                <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                Download
                              </button>
                            </div></div>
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
                    const getInvoiceValue = (name: string) => {
                      const fieldParts = name.split(".");
                      return fieldParts.reduce((acc, part) => acc?.[part], formValues); // Access the existing file value based on the name
                    };
                  
                    return (
                      <div className="flex flex-col gap-4">
                        {invoiceFiles.map((_, index) => {
                          const invoiceFileName = `docField.invoiceFile${index}`;
                          const existingInvoice = getInvoiceValue(invoiceFileName);
                  
                          return (
                            <div key={index} className="flex flex-col">
                              <label
                                htmlFor={invoiceFileName}
                                className="text-sm font-semibold text-deepblue"
                              >
                                Invoice {index + 1}
                              </label>
                  
                              {/* Display the existing file if available */}
                              {existingInvoice && (
                                <div className="flex flex-col items-center mb-2">
                                  <img
                                  //@ts-ignore
                                    src={existingInvoice.endsWith("pdf") ? "/dummy.png" : existingInvoice}
                                    alt={`Invoice ${index + 1}`}
                                    className="h-auto md:w-[100px] w-[100px] mb-2"
                                  />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(`docField.invoiceFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(`docField.invoiceFile${index}`, `invoiceFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                </div>
                              )}
                  
                              {/* File input for uploading new file */}
                              <input
                                type="file"
                                name={invoiceFileName}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, invoiceFileName, setFieldValue);
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                  
                              <ErrorMessage
                                name={invoiceFileName}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                  
                        <button
                          type="button"
                          onClick={() => setInvoiceFiles([...invoiceFiles, {}])}
                          className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen` text-white px-4 py-2 rounded-lg transition duration-300"
                        >
                          Another Invoice
                        </button>
                      </div>
                    );
                  }
                  if (field.type === "lor") {
                    const getLorValue = (name: string) => {
                      const fieldParts = name.split(".");
                      return fieldParts.reduce((acc, part) => acc?.[part], formValues); // Access the existing file value based on the name
                    };
                  
                    return (
                      <div className="flex flex-col gap-4">
                        {lorFiles.map((_, index) => {
                          const lorFileName = `docField.lorFile${index}`;
                          const existingLor = getLorValue(lorFileName);
                  
                          return (
                            <div key={index} className="flex flex-col">
                              <label
                                htmlFor={lorFileName}
                                className="text-sm font-semibold text-deepblue"
                              >
                                LOR {index + 1}
                              </label>
                  
                              {/* Display the existing file if available */}
                              {existingLor && (
                                <div className="flex flex-col items-center mb-2">
                                  <img
                                  //@ts-ignore
                                    src={existingLor.endsWith("pdf") ? "/dummy.png" : existingLor}
                                    alt={`LOR ${index + 1}`}
                                    className="h-auto md:w-[100px] w-[100px] mb-2"
                                  />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(`docField.lorFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(`docField.lorFile${index}`, `lorFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                </div>
                              )}
                  
                              {/* File input for uploading new file */}
                              <input
                                type="file"
                                name={lorFileName}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, lorFileName, setFieldValue);
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                  
                              <ErrorMessage
                                name={lorFileName}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                  
                        <button
                          type="button"
                          onClick={() => setLorFiles([...lorFiles, {}])}
                          className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen` text-white px-4 py-2 rounded-lg transition duration-300"
                        >
                          Another LOR
                        </button>
                      </div>
                    );
                  }
                  if (field.type === "lom") {
                    const getLomValue = (name: string) => {
                      const fieldParts = name.split(".");
                      return fieldParts.reduce((acc, part) => acc?.[part], formValues); // Access the existing file value based on the name
                    };
                  
                    return (
                      <div className="flex flex-col gap-4">
                        {lomFiles.map((_, index) => {
                          const lomFileName = `docField.lomFile${index}`;
                          const existingLom = getLomValue(lomFileName);
                  
                          return (
                            <div key={index} className="flex flex-col">
                              <label
                                htmlFor={lomFileName}
                                className="text-sm font-semibold text-deepblue"
                              >
                                LOM {index + 1}
                              </label>
                  
                              {/* Display the existing file if available */}
                              {existingLom && (
                                <div className="flex flex-col items-center mb-2">
                                  <img
                                  //@ts-ignore
                                    src={existingLom.endsWith("pdf") ? "/dummy.png" : existingLom}
                                    alt={`LOM ${index + 1}`}
                                    className="h-auto md:w-[100px] w-[100px] mb-2"
                                  />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(`docField.lomFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(`docField.lomFile${index}`, `lomFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                </div>
                              )}
                  
                              {/* File input for uploading new file */}
                              <input
                                type="file"
                                name={lomFileName}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, lomFileName, setFieldValue);
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                  
                              <ErrorMessage
                                name={lomFileName}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                  
                        <button
                          type="button"
                          onClick={() => setLomFiles([...lomFiles, {}])}
                          className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen` text-white px-4 py-2 rounded-lg transition duration-300"
                        >
                          Another LOM
                        </button>
                      </div>
                    );
                  }
                  if (field.type === "sop") {
                    const getSopValue = (name: string) => {
                      const fieldParts = name.split(".");
                      return fieldParts.reduce((acc, part) => acc?.[part], formValues); // Access the existing file value based on the name
                    };
                    return (
                      <div className="flex flex-col gap-4">
                        {sopFiles.map((_, index) => {
                          const sopFileName = `docField.sopFile${index}`;
                          const existingSop = getSopValue(sopFileName);
                  
                          return (
                            <div key={index} className="flex flex-col">
                              <label
                                htmlFor={sopFileName}
                                className="text-sm font-semibold text-deepblue"
                              >
                                SOP {index + 1}
                              </label>
                  
                              {/* Display the existing file if available */}
                              {existingSop && (
                                <div className="flex flex-col items-center mb-2">
                                  <img
                                  //@ts-ignore
                                    src={existingSop.endsWith("pdf") ? "/dummy.png" : existingSop}
                                    alt={`SOP ${index + 1}`}
                                    className="h-auto md:w-[100px] w-[100px] mb-2"
                                  />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(`docField.sopFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(`docField.sopFile${index}`, `sopFile${index}`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                </div>
                              )}
                  
                              {/* File input for uploading new file */}
                              <input
                                type="file"
                                name={sopFileName}
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, sopFileName, setFieldValue);
                                  }
                                }}
                                accept=".pdf, .jpg, .jpeg, .png"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                  
                              <ErrorMessage
                                name={sopFileName}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                  
                        <button
                          type="button"
                          onClick={() => setSopFiles([...sopFiles, {}])}
                          className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen` text-white px-4 py-2 rounded-lg transition duration-300"
                        >
                          Another SOP
                        </button>
                      </div>
                    );
                  }
                  if (field.type === "semester") {
                    const getInvoiceValue = (name: string) => {
                      const fieldParts = name;
                      return formValues[fieldParts]; // Access the existing file value based on the name
                    };
                    
                    return (
                      <div className="flex flex-col gap-4">
                        {semesterFiles.map((_, index) => {
                          const semesterFileName = `semester${index}`;
                          const existingSemester = getInvoiceValue(semesterFileName);
                  
                          return (
                            <div key={index} className="flex flex-col">
                              <label
                                htmlFor={semesterFileName}
                                className="text-sm font-semibold text-deepblue"
                              >
                                Semester {index + 1}
                              </label>
                  
                              {/* Display the existing value in a text input if available */}
                              {existingSemester && (
                                <div className="flex flex-col mb-2">
                                  <input
                                    type="text"
                                    name={semesterFileName}
                                    //@ts-ignore
                                    value={existingSemester}
                                    onChange={(event) => {
                                      const value = event.target.value;
                                      setFieldValue(semesterFileName, value); // Set the updated file path
                                    }}
                                    className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                                  />
                                </div>
                              )}
                  
                              {/* Text input for new file */}
                              {!existingSemester && (
                                <input
                                  type="text"
                                  name={semesterFileName}
                                  onChange={(event) => {
                                    const value = event.target.value;
                                    setFieldValue(semesterFileName, value); // Set the new file path
                                  }}
                                  className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                                />
                              )}
                  
                              <ErrorMessage
                                name={semesterFileName}
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>
                          );
                        })}
                  
                        <button
                          type="button"
                          onClick={() => setSemesterFiles([...semesterFiles, {}])}
                          className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-4 py-2 rounded-lg transition duration-300"
                        >
                          Another Semester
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
                              {values?.docField?.testasAdmitCard && (
                                <><img
                                  src={values?.docField?.testasAdmitCard?.endsWith("pdf") ? "/dummy.png" : values?.docField?.testasAdmitCard || ""}
                                  alt={"TESTAS ADMIT"}
                                  className="w-[100px] h-auto mb-2" />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField?.testasAdmitCard)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField?.testasAdmitCard, `testasAdmitCard`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                  </>
                              )}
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
                              {values?.docField.testasCertificate && (
                                <><img
                                  src={values?.docField.testasCertificate?.endsWith("pdf") ? "/dummy.png" : values?.docField.testasCertificate || ""}
                                  alt={"TESTAS CERTIFICATE"}
                                  className="w-[100px] h-auto mb-2" /><div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField?.testasCertificate)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField?.testasCertificate, `testasCertificate`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div></>
                              )}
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
                              {values?.docField.apsReceipt && (
                                <><img
                                  src={values?.docField.apsReceipt?.endsWith("pdf") ? "/dummy.png" : values?.docField.apsReceipt || ""}
                                  alt={"APS Receipt"}
                                  className="w-[100px] h-auto mb-2" /><div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField.apsReceipt)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField.apsReceipt, `apsReceipt`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div></>
                              )}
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
                              {values?.docField.apsAuthLetter && (
                                <><img
                                  src={values?.docField.apsAuthLetter?.endsWith("pdf") ? "/dummy.png" : values?.docField.apsAuthLetter || ""}
                                  alt={"APS Auth Letter"}
                                  className="w-[100px] h-auto mb-2" /><div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField.apsAuthLetter)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField.apsAuthLetter, `apsAuthLetter`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div></>
                              )}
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
                              {values?.docField.apsConsentLetter && (
                                <><img
                                  src={values?.docField.apsConsentLetter?.endsWith("pdf") ? "/dummy.png" : values?.docField.apsConsentLetter || ""}
                                  alt={"APS Consent Letter"}
                                  className="w-[100px] h-auto mb-2" /><div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField.apsConsentLetter)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField.apsConsentLetter, `apsConsentLetter`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div></>
                              )}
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
                              {values?.docField.apsCertificate && (
                                <>
                                <img
                                  src={values?.docField.apsCertificate?.endsWith("pdf") ? "/dummy.png": values?.docField?.apsCertificate || ""}
                                  alt={"APS Certificate"}
                                  className="w-[100px] h-auto mb-2"
                                />
                                <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField?.testasAdmitCard)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField?.testasAdmitCard, `testasAdmitCard`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                </div>
                                </>
                              )}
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
                  if (field.type === "ielts") {
                    return (
                      <>
                        {/* Dropdown for ielts */}
                        <div className="flex flex-col mb-4">
                          <label
                            htmlFor="ielts"
                            className="text-sm font-semibold text-deepblue"
                          >
                            IELTS
                          </label>
                          <select
                            id="ieltsDropdown"
                            name="docField.ielts"
                            value={values?.docField?.ielts || ""} // Ensure the selected value is properly set for edit mode
                            onChange={(e) => {
                              setFieldValue("docField.ielts", e.target.value);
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
                            name="docField.ielts"
                            component="div"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>
                        {/* Conditionally render input fields if the selected option is "REQUIRED" */}
                        {values?.docField?.ielts === "REQUIRED" && (
                          <>
                            {/* ielts Receipt */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="ieltsReceipt"
                                className="text-sm font-semibold text-deepblue"
                              >
                                IELTS Receipt (pdf only)
                              </label>
                              {values?.docField.ieltsReceipt && (
                                <><img
                                  src={values?.docField.ieltsReceipt?.endsWith("pdf") ? "/dummy.png" : values?.docField.ieltsReceipt || ""}
                                  alt={"ielts Receipt"}
                                  className="w-[100px] h-auto mb-2" />
                                  <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField.ieltsReceipt)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField.ieltsReceipt, `ieltsReceipt`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                  </div>
                                </>
                              )}
                              <input
                                type="file"
                                name="docField.ieltsReceipt"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.ieltsReceipt",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.ieltsReceipt"
                                component="div"
                                className="text-red-500 text-xs mt-1"
                              />
                            </div>

                            {/* ielts Certificate */}
                            <div className="flex flex-col mb-4">
                              <label
                                htmlFor="ieltsCertificate"
                                className="text-sm font-semibold text-deepblue"
                              >
                                IELTS Certificate (pdf only)
                              </label>
                              {values?.docField.ieltsCertificate && (
                                <>
                                <img
                                  src={values?.docField.ieltsCertificate?.endsWith("pdf") ? "/dummy.png": values?.docField?.ieltsCertificate || ""}
                                  alt={"ielts Certificate"}
                                  className="w-[100px] h-auto mb-2"
                                />
                                <div className="flex space-x-4 mt-2">
                                    <button
                                      onClick={() => openPDF(values?.docField?.ieltsCertificate)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faEye} className="mr-2" />
                                      View PDF
                                    </button>
                                    <button
                                      onClick={() => handleDownload(values?.docField?.ieltsCertificate, `ieltsCertificate`)}
                                      className="text-blue-500 hover:text-blue-700 flex items-center"
                                    >
                                      <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                      Download
                                    </button>
                                </div>
                                </>
                                
                              )}
                              <input
                                type="file"
                                name="docField.ieltsCertificate"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(
                                      file,
                                      "docField.ieltsCertificate",
                                      setFieldValue
                                    );
                                  }
                                }}
                                accept=".pdf"
                                className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                              />
                              <ErrorMessage
                                name="docField.ieltsCertificate"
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
                                German Language Certificate (pdf only)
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
                              setFieldValue("city", ""); // Reset the city field value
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
                            value={course || ""}
                            onChange={(event: any) => {
                              const selectedCourse = event.target.value;
                              setCourse(selectedCourse);
                              if (selectedCourse !== "OTHERS") {
                                setCustomCourse("");
                              }
                              setFieldValue(fieldName, selectedCourse);
                            }}
                            required={field.required}
                          >
                            <option value="">Select Course</option>
                            {/* @ts-ignore */}
                            {field.options.map((courseOption) => (
                              //@ts-ignore
                              <option key={courseOption} value={courseOption.value}>
                                {/* @ts-ignore */}
                                {courseOption.label}
                              </option>
                            ))}
                            <option value="OTHERS">OTHERS</option>
                          </Field>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage name={fieldName} component="div" className="text-red-500 text-xs mt-1" />
                      </div>
                    );
                  }  
                  if (field.type === "city") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dropdown for Cities based on selected state */}
                        <Field
                          as="select"
                          name={fieldName}
                          className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                          value={city}
                          onChange={(event: any) => {
                            const selectedCity = event.target.value;
                            setCity(selectedCity); // Set selected city value
                            setFieldValue(fieldName, selectedCity); // Update form field value
                          }}
                          required={field.required}
                        >
                          <option value="">Select City</option>
                          {/* @ts-ignore */}
                          {state && field.options[state]?.map((cityOption) => (
                            <option key={cityOption} value={cityOption}>
                              {cityOption}
                            </option>
                          ))}
                        </Field>
                  
                        {/* Error Message */}
                        <ErrorMessage name={fieldName} component="div" className="text-red-500 text-xs mt-1" />
                      </div>
                    );
                  }                          
                  if (field.type === "session") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dynamic Field Rendering for Session */}
                        {session === "OTHERS" ? (
                          // Input field for custom session when "OTHERS" is selected
                          <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                            <input
                              type="text"
                              value={customSession || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setCustomSession(value);
                                setFieldValue(fieldName, value);
                              }}
                              placeholder="Enter custom session"
                              className="w-full focus:outline-none"
                            />
                            {/* Reset Button */}
                            <p
                              className="cursor-pointer text-gray-500 ml-2"
                              onClick={() => {
                                setCustomSession("");
                                setSession("");
                                setFieldValue(fieldName, ""); // Reset to dropdown
                              }}
                            >
                              X
                            </p>
                          </div>
                        ) : (
                          // Dropdown for Sessions
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={session || ""}
                            onChange={(event: any) => {
                              const selectedSession = event.target.value;
                              setSession(selectedSession);
                              if (selectedSession !== "OTHERS") {
                                setCustomSession("");
                              }
                              setFieldValue(fieldName, selectedSession);
                            }}
                            required={field.required}
                          >
                            <option value="">Select Session</option>
                            {field?.options?.map((sessionOption) => (
                              <option key={sessionOption?.value} value={sessionOption?.value}>
                                {sessionOption?.label}
                              </option>
                            ))}
                            <option value="OTHERS">OTHERS</option>
                          </Field>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage name={fieldName} component="div" className="text-red-500 text-xs mt-1" />
                      </div>
                    );
                  }
                  if (field.type === "course") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dynamic Field Rendering for Course */}
                        {course === "OTHERS" ? (
                          // Input field for custom Course when "OTHERS" is selected
                          <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                            <input
                              type="text"
                              value={customCourse || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setCustomCourse(value);
                                setFieldValue(fieldName, value);
                              }}
                              placeholder="Enter custom course"
                              className="w-full focus:outline-none"
                            />
                            {/* Reset Button */}
                            <p
                              className="cursor-pointer text-gray-500 ml-2"
                              onClick={() => {
                                setCustomCourse("");
                                setCourse("");
                                setFieldValue(fieldName, ""); // Reset to dropdown
                              }}
                            >
                              X
                            </p>
                          </div>
                        ) : (
                          // Dropdown for Course
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={course || ""}
                            onChange={(event: any) => {
                              const selectedCourse = event.target.value;
                              setCourse(selectedCourse);
                              if (selectedCourse !== "OTHERS") {
                                setCustomCourse("");
                              }
                              setFieldValue(fieldName, selectedCourse);
                            }}
                            required={field.required}
                          >
                            <option value="">Select Course</option>
                            {field?.options?.map((courseOption) => (
                              <option key={courseOption?.value} value={courseOption?.value}>
                                {courseOption?.label}
                              </option>
                            ))}
                            <option value="OTHERS">OTHERS</option>
                          </Field>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage name={fieldName} component="div" className="text-red-500 text-xs mt-1" />
                      </div>
                    );
                  }   
                  if (field.type === "exam") {
                    return (
                      <div key={fieldName} className="flex flex-col">
                        {/* Label */}
                        <label htmlFor={fieldName} className="text-sm font-semibold text-deepblue">
                          {field.label}
                        </label>
                  
                        {/* Dynamic Field Rendering for Exam */}
                        {exam === "OTHERS" ? (
                          // Input field for custom Exam when "OTHERS" is selected
                          <div className="flex justify-between items-center border border-gray-300 rounded-lg px-4 py-2 mt-1">
                            <input
                              type="text"
                              value={customExam || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setCustomExam(value);
                                setFieldValue(fieldName, value);
                              }}
                              placeholder="Enter custom exam"
                              className="w-full focus:outline-none"
                            />
                            {/* Reset Button */}
                            <p
                              className="cursor-pointer text-gray-500 ml-2"
                              onClick={() => {
                                setCustomExam("");
                                setExam("");
                                setFieldValue(fieldName, ""); // Reset to dropdown
                              }}
                            >
                              X
                            </p>
                          </div>
                        ) : (
                          // Dropdown for Sessions
                          <Field
                            as="select"
                            name={fieldName}
                            className="border border-gray-300 rounded-lg px-4 py-2 mt-1"
                            value={course || ""}
                            onChange={(event: any) => {
                              const selectedExam = event.target.value;
                              setExam(selectedExam);
                              if (selectedExam !== "OTHERS") {
                                setCustomExam("");
                              }
                              setFieldValue(fieldName, selectedExam);
                            }}
                            required={field.required}
                          >
                            <option value="">Select Exam</option>
                            {field?.options?.map((examOption) => (
                              <option key={examOption?.value} value={examOption?.value}>
                                {examOption?.label}
                              </option>
                            ))}
                            <option value="OTHERS">OTHERS</option>
                          </Field>
                        )}
                  
                        {/* Error Message */}
                        <ErrorMessage name={fieldName} component="div" className="text-red-500 text-xs mt-1" />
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
                {(stream === "PG" && academic) && (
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
                        }).map((_, idx) => {
                          const fieldKey = `academicField.ugFile${idx + 1}`;
                          const existingFileURL =
                            values?.academicField?.[`ugFile${idx + 1}`];
                          return (
                            <div key={`ug-upload-${idx}`} className="mt-4">
                              <label className="text-sm font-semibold text-deepblue mb-2">
                                UG Semester {idx + 1}
                              </label>
                              {existingFileURL && (
                                <>
                                {existingFileURL.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                </div>
                                ) : (
                                <img
                                 src={existingFileURL}
                                 alt={`ugFile${idx + 1}`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )}
                                <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(existingFileURL)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(existingFileURL, `ugFile${idx + 1}`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                              </div>
                                </>  
                              )
                              }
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
                          {values?.academicField?.ug_transcript && 
                          (
                                values?.academicField?.ug_transcript?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.ug_transcript)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.ug_transcript, `ug_transcript`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.ug_transcript}
                                 alt={`ug transcript`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
                              )
                              }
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
                        {values?.academicField?.ug_provisionalDegree &&  (
                                values?.academicField?.ug_provisionalDegree?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.ug_provisionalDegree)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.ug_provisionalDegree, `ug_provisionalDegree`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.ug_provisionalDegree}
                                 alt={`ug transcript`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                        {values?.academicField?.ug_completeDegree && 
                        ((
                          values?.academicField?.ug_completeDegree?.endsWith(".pdf") ? (
                           <div className="flex flex-col items-center">
                           {/* Dummy Image */}
                           <img
                            src="/dummy.png"
                            alt="Dummy PDF Thumbnail"
                            className="h-auto md:w-[100px] w-[100px] mb-2"
                           />
                           <div className="flex space-x-4 mt-2">
                           <button
                            onClick={() => openPDF(values?.academicField?.ug_completeDegree)}
                            className="text-blue-500 hover:text-blue-700 flex items-center"
                            >
                            <FontAwesomeIcon icon={faEye} className="mr-2" />
                            View PDF
                            </button>
                            <button
                            onClick={() => handleDownload(values?.academicField?.ug_completeDegree, `ug_completeDegree`)}
                            className="text-blue-500 hover:text-blue-700 flex items-center"
                            >
                            <FontAwesomeIcon icon={faDownload} className="mr-2" />
                              Download
                            </button>
                            </div>
                      </div>
                      ) : (
                          <img
                           src={values?.academicField?.ug_completeDegree}
                           alt={`ug transcript`}
                           className="w-full md:h-[100px] h-[100px] mb-2"
                          />
                          )
                        )
                        )
                        }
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
                {(stream === "PHD" && academic) && (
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
                          );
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
                          return (
                            <div key={`ug-upload-${idx}`} className="mt-4">
                              <label className="text-sm font-semibold text-deepblue mb-2">
                                UG Semester {idx + 1}
                              </label>
                              {existingFileURL && (
                                <>
                                {existingFileURL.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                </div>
                                ) : (
                                <img
                                 src={existingFileURL}
                                 alt={`ugFile${idx + 1}`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )}
                                <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(existingFileURL)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(existingFileURL, `ugFile${idx + 1}`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                              </div>
                                </>  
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
                                values?.academicField?.ug_transcript?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.ug_transcript)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.ug_transcript, `ug_transcript`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.ug_transcript}
                                 alt={`ug transcript`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                values?.academicField?.ug_provisionalDegree?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.ug_provisionalDegree)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.ug_provisionalDegree, `ug_provisionalDegree`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.ug_provisionalDegree}
                                 alt={`ug_provisionalDegree`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                values?.academicField?.ug_completeDegree?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.ug_completeDegree)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.ug_completeDegree, `ug_completeDegree`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.ug_completeDegree}
                                 alt={`ug_completeDegree`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                existingFileURL.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(existingFileURL)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(existingFileURL, `pgFile${idx + 1}`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={existingFileURL}
                                 alt={`pgFile${idx + 1}`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                values?.academicField?.pg_transcript?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.pg_transcript)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.pg_transcript, `pg_transcript`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.pg_transcript}
                                 alt={`ug transcript`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                values?.academicField?.pg_provisionalDegree?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.pg_provisionalDegree)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.pg_provisionalDegree, `pg_provisionalDegree`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.pg_provisionalDegree}
                                 alt={`pg_provisionalDegree`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                                values?.academicField?.pg_completeDegree?.endsWith(".pdf") ? (
                                 <div className="flex flex-col items-center">
                                 {/* Dummy Image */}
                                 <img
                                  src="/dummy.png"
                                  alt="Dummy PDF Thumbnail"
                                  className="h-auto md:w-[100px] w-[100px] mb-2"
                                 />
                                 <div className="flex space-x-4 mt-2">
                                 <button
                                  onClick={() => openPDF(values?.academicField?.pg_completeDegree)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faEye} className="mr-2" />
                                  View PDF
                                  </button>
                                  <button
                                  onClick={() => handleDownload(values?.academicField?.pg_completeDegree, `pg_completeDegree`)}
                                  className="text-blue-500 hover:text-blue-700 flex items-center"
                                  >
                                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                                    Download
                                  </button>
                                  </div>
                            </div>
                            ) : (
                                <img
                                 src={values?.academicField?.pg_completeDegree}
                                 alt={`pg_completeDegree`}
                                 className="w-full md:h-[100px] h-[100px] mb-2"
                                />
                                )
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
                className="w-full bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white font-semibold py-2 rounded-lg transition duration-200"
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
