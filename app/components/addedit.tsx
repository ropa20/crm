import React, { useEffect, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import axios from "axios";
import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";
import { contacts } from "@/app/utils/validation.utils";
import Select from "react-select";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faEye } from "@fortawesome/free-solid-svg-icons";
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
  grid?: string;
}

const AddEdit: React.FC<AddEditProps> = ({
  fields,
  initialData = {},
  onSubmit,
  grid,
}) => {
  const [formValues, setFormValues] = useState<{ [key: string]: any }>({});
  const [loading, setLoading] = useState(false); // Loading state
  const [giveAllPermissions, setGiveAllPermissions] = useState(false);

  useEffect(() => {
    if (initialData) {
      const filteredInitialData = Object.fromEntries(
        Object.entries(initialData).filter(
          ([key]) =>
            !fields.find((field) => field.name === key && field.type === "file")
        )
      );
      setFormValues(filteredInitialData);
      if(initialData?.permissions==="all")
        setGiveAllPermissions(true)
    } else {
      setFormValues({});
    }
  }, [initialData, fields]);

  useEffect(() => {
    if (ReactQuill && document.querySelector(".ql-editor")) {
      //@ts-ignore
      document.querySelector(".ql-editor")?.focus();
    }
  }, []);

  const handleFileUpload = async (
    file: File,
    fieldName: string,
    setFieldValue: (field: string, value: any) => void
  ) => {
    setLoading(true); // Activate loading state
    // Check if the field is 'profilePic' and if the file size is greater than 30KB
    // if (fieldName === "basicField.profilePic" && file.size > 30 * 1024) {
    //   // 30KB in bytes
    //   alert("File size exceeds 30KB. Please select a smaller image.");
    //   return;
    // }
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
    } finally {
      setLoading(false); // Deactivate loading state
    }
  };

  // Reorder fields to keep file inputs at the bottom
  const orderedFields = [
    ...fields.filter(
      (field) =>
        field.type !== "file" &&
        field.type !== "editor" &&
        field.type !== "multiselect" &&
        field.type !== "permission"
    ),
      ...fields.filter((field) => field.type === "editor"),
      ...fields.filter((field) => field.type === "file"),
      // ...fields.filter((field) => field.type === "permission"),
      // ...fields.filter((field) => field.type === "multiselect"),
  ];
  
  const getNestedValue = (obj: Record<string, any>, path: string) => {
    return path.split(".").reduce((acc, key) => acc && acc[key], obj);
  };

  const setNestedValue = (
    obj: Record<string, any>,
    path: string,
    value: any
  ) => {
    const keys = path.split(".");
    const lastKey = keys.pop()!;
    const nestedObj = keys.reduce(
      (acc, part) => (acc[part] = acc[part] || {}),
      obj
    );
    nestedObj[lastKey] = value;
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
  const handleGiveAllPermissionsChange = (e: any
) => {
    const checked = e.target.checked;
    setGiveAllPermissions(checked);

    // If checked, set all multiselect values to "all" and hide them
    if (checked) {
      fields
        .filter((field) => field.type === "multiselect")
        .forEach((field) => {
          // setNestedValue(values, field.name, "all"); // Set all selected values to "all"
          // setFieldValue(field.name, "all"); // Update Formik field value
        });
    } else {
      // If unchecked, reset multiselect values to empty
      fields
        .filter((field) => field.type === "multiselect")
        .forEach((field) => {
          // setNestedValue(values, field.name, []); // Reset selected values
          // setFieldValue(field.name, []); // Update Formik field value
        });
    }
  };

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
        // validationSchema={contacts}
        enableReinitialize
        onSubmit={(values) => onSubmit(values)}
      >
        {({ setFieldValue, values }) => (
          <Form className="space-y-6">
            <div
              className={`grid grid-cols-1 md:grid-cols-${grid ? 2 : 3} gap-6`}
            >
              {orderedFields.map((field) => {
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
                        className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                        required={field.required}
                        min={0} // Optional: Set a minimum value
                      />
                      <ErrorMessage
                        name={field.name}
                        component="div"
                        className="text-red-500 text-xs mt-1"
                      />
                    </div>
                  );
                }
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
                if (field.type === "editor") {
                  return (
                    <div key={field.name} className="flex flex-col w-full">
                      <label
                        htmlFor={field.name}
                        className="text-sm font-semibold text-deepblue"
                      >
                        {field.label}
                      </label>
                      <ReactQuill
                        value={formValues[field.name] || ""}
                        onChange={(value) => {
                          setFormValues((prev) => ({
                            ...prev,
                            [field.name]: value,
                          }));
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
                        style={{ minHeight: "400px" }} // Make editor larger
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
                        <><img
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
                              onClick={() => handleDownload(getValue(field.name), field.name)}
                              className="text-blue-500 hover:text-blue-700 flex items-center"
                            >
                              <FontAwesomeIcon icon={faDownload} className="mr-2" />
                              Download
                            </button>
                          </div></>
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
            {/* Move multiselect field outside of the grid */}
           { fields.filter((field) => field.type === "permission").map((field) => {
              const fieldName = field.name;
              const selectedValues = getNestedValue(values, fieldName) || []; // Ensure it's an array or fallback to empty array

              return (
              <div className="flex items-center mb-4">
              <input
              type="checkbox"
              checked={giveAllPermissions}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              handleGiveAllPermissionsChange(e);
              setFieldValue("permissions", e.target.checked ? "all" : "");
              }}
              className="mr-2"
            />
              <label className="text-lg font-semibold text-deepblue">Give All Permissions</label>
              </div>
              )
            })}
           {/* Display multiselect fields only if giveAllPermissions is false */}
           {!giveAllPermissions && fields
            .filter((field) => field.type === "multiselect") // Filtering by multiselect type
            .map((field) => {
          const fieldName = field.name;
          const selectedValues = getNestedValue(values, fieldName) || []; // Ensure it's an array or fallback to empty array

            return (
              <div key={fieldName}>
                <label className="text-sm font-semibold text-deepblue p-b py-4">
                  {field.label}
                </label>
                <div className="flex flex-col md:flex-row gap-5 my-5">
                  {field.options?.map((option) => {
                    const isSelected = selectedValues.includes(option.value);

                    return (
                      <div key={option.value} className="flex items-center">
                        <input
                          type="checkbox"
                          name={fieldName}
                          value={option.value}
                          className="mr-1"
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            //@ts-ignore
                            const updatedSelectedValues = new Set<string>(selectedValues); // Create a Set to avoid duplicates
                            if (e.target.checked) {
                              updatedSelectedValues.add(option.value); // Add the selected value
                            } else {
                              updatedSelectedValues.delete(option.value); // Remove the unselected value
                            }

                            // Update Formik values (ensure it's set to the correct nested field)
                            setNestedValue(values, fieldName, Array.from(updatedSelectedValues)); // Set the nested value
                            setFieldValue(fieldName, Array.from(updatedSelectedValues)); // Update Formik field value
                          }}
                          checked={isSelected} // Ensure the checkbox is checked based on selected values
                        />
                        <label htmlFor={option.value} className="text-sm text-gray-700">
                          {option.label}
                        </label>
                      </div>
                    );
                  })}
                </div>
                <ErrorMessage
                  name={fieldName}
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>
            );
           })}
            <button
              type="submit"
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white text-sm font-semibold rounded-lg mt-6 focus:outline-none focus:ring-2 focus:ring-deepblue focus:ring-opacity-50"
              disabled={loading} // Disable submit button during upload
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
