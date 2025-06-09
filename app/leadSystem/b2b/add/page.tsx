"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { b2bFields } from "@/app/constants/fields"; // Correct import

const AddBusinessForm = () => {
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = 6;
  const progressWidth = ((currentStep + 1) / totalSteps) * 100;

  const calculateFormFields = () => {
    if (currentStep === 0) {
      return b2bFields.slice(0, 8);
    } else if (currentStep === 1) {
      return b2bFields.slice(8, 14);
    } else if (currentStep === 2) {
      return b2bFields.slice(14, 19);
    } else if (currentStep === 3) {
      return b2bFields.slice(19, 27);
    } else if (currentStep === 4) {
      return b2bFields.slice(27, 30);
    } else if (currentStep === 5) {
      return b2bFields.slice(30, 36);
    } else {
      const stepSize = Math.ceil(b2bFields.length / totalSteps);
      const startIndex = currentStep * stepSize;
      const endIndex = Math.min(startIndex + stepSize, b2bFields.length);
      return b2bFields.slice(startIndex, endIndex);
    }
  };
  const currentFormFields = calculateFormFields();

  // Type for form data
  type FormData = {
    [key: string]: {
      [key: string]: any;
    };
  };

  // Type for options in select/multi-select fields
  interface Option {
    value: string;
    label: string;
  }

  // Dynamically initialize form data
  const initializeFormData = (): FormData => {
    const initialData: FormData = {};
    b2bFields.forEach((field) => {
      const [parent, fieldName] = field.name.split(".");
      if (!initialData[parent]) {
        initialData[parent] = {};
      }
      initialData[parent][fieldName] =
        field.type === "multi-select"
          ? []
          : field.type === "file"
          ? null
          : "";
    });
    return initialData;
  };

  const [formData, setFormData] = useState<FormData>(initializeFormData());

  const [relationshipManagers, setRelationshipManagers] = useState<Option[]>(
    []
  );
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [stateOptions, setStateOptions] = useState<Option[]>([]);
  const [cityOptions, setCityOptions] = useState<Option[]>([]);
  const [loadingState, setLoadingState] = useState(false);
  const [loadingCity, setLoadingCity] = useState(false);

  // API Endpoints (Moved here for clarity)
  const statesApiEndpoint = "/api/states";
  const citiesApiEndpoint = "/api/cities";
  const employeeApiEndpoint = "/api/employees";

useEffect(() => {
  const fetchManagers = async () => {
    setLoadingManagers(true);
    try {
      const response = await fetch(employeeApiEndpoint);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Employee API Response:", data); 

      setRelationshipManagers(
        data.map((item: any) => ({
          value: item.id.toString(), 
          label: item.name, 
        }))
      );
    } catch (error) {
      console.error("Could not fetch relationship managers", error);
    } finally {
      setLoadingManagers(false);
    }
  };
  fetchManagers();
}, []);

  useEffect(() => {
    const fetchStates = async () => {
      setLoadingState(true);
      try {
        const response = await fetch(statesApiEndpoint);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        console.log("States API Response:", data); 
        // Make sure response is in the correct format

        setStateOptions(
          data.map((item: any) => ({
            value: item.value,
            label: item.label,
          }))
        );
      } catch (error) {
        console.error("Could not fetch states", error);
      } finally {
        setLoadingState(false);
      }
    };
    fetchStates();
  }, []);

  useEffect(() => {
    const fetchCities = async () => {
      setLoadingCity(true);
      try {
        const response = await fetch(citiesApiEndpoint);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        // Make sure response is in the correct format

        setCityOptions(
          data.map((item: any) => ({
            value: item.id.toString(), // Adjust according to your API response and ensure value is a string
            label: item.label, // Adjust according to your API response
          }))
        );
      } catch (error) {
        console.error("Could not fetch cities", error);
      } finally {
        setLoadingCity(false);
      }
    };
    fetchCities();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    const [parent, field] = name.split(".");

    setFormData((prevFormData) => {
      const updatedFormData: FormData = { ...prevFormData };

      if (!updatedFormData[parent]) {
        updatedFormData[parent] = {};
      }

      updatedFormData[parent][field] = value;
      return updatedFormData;
    });
  };

  const handleFileChange = (e: any) => {
    const { name } = e.target;
    const file = e.target.files && e.target.files[0];

    const [parent, field] = name.split(".");
    setFormData((prevFormData) => ({
      ...prevFormData,
      [parent]: {
        ...prevFormData[parent],
        [field]: file,
      },
    }));
  };

  const handleMultiSelectChange = (name: string, selectedValues: string[]) => {
    const [parent, field] = name.split(".");

    setFormData((prevFormData) => ({
      ...prevFormData,
      [parent]: {
        ...prevFormData[parent],
        [field]: selectedValues,
      },
    }));
  };

  const handleReminderChange = (e: any) => {
    const { name, value, checked } = e.target;
    const [parent, field] = name.split(".");

    setFormData((prevFormData) => {
      const currentReminders = prevFormData[parent][field] || [];
      let newReminders = [...currentReminders];

      if (checked) {
        newReminders.push(value);
      } else {
        // Add explicit type here as well
        newReminders = currentReminders.filter((v: string) => v !== value);
      }
      return {
        ...prevFormData,
        [parent]: {
          ...prevFormData[parent],
          [field]: newReminders,
        },
      };
    });
  };

  // Define the MultiSelectOption type
  type MultiSelectOption = {
    value: string;
    label: string;
  };

  const renderMultiSelect = (field: any, parent: string, fieldName: string) => {
    const selectedValues: string[] = formData[parent][fieldName] || [];
    const options = field.options as MultiSelectOption[] | undefined;

    return (
      <div className="flex flex-wrap">
        {options &&
          options.map((option) => (
            <label key={option.value} className="mr-4">
              <input
                type="checkbox"
                value={option.value}
                checked={selectedValues.includes(option.value)}
                onChange={(e) => {
                  const newValue = e.target.value;
                  const isChecked = e.target.checked;
                  let newValues = isChecked
                    ? [...selectedValues, newValue]
                    : selectedValues.filter((v) => v !== newValue);
                  handleMultiSelectChange(field.name, newValues);
                }}
                className="mr-1"
              />
              {option.label}
            </label>
          ))}
      </div>
    );
  };

  const nextStep = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    console.log("Form Data:", formData);
    // Optionally reset form data after submission
    // setFormData(initializeFormData()); // Commented out to retain data
    // setCurrentStep(0); // Commented out to retain current step
  };

  return (
    <div className="container mx-auto p-4">
      <div className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4 min-h-[600px]">
        {/*   <h2 className="text-2xl font-bold mb-6 text-center">Add New Business</h2> */}

        {/* Progress Bar */}
        <div className="relative pt-1 mb-4">
          {/* Reduced mb-6 to mb-4 */}
          <div className="overflow-hidden h-2 text-xs flex rounded bg-basicwhite">
            <div
              style={{ width: `${progressWidth}%` }}
              className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-bloodred"
            />
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span
              className={`text-left ${
                currentStep === 0 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              1. Basic Information
            </span>
            <span
              className={` ${
                currentStep === 1 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              2. Address & Location
            </span>
            <span
              className={` ${
                currentStep === 2 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              3.Business Details
            </span>
            <span
              className={` ${
                currentStep === 3 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              4. Commission / Payment Info
            </span>
            <span
              className={`text-right ${
                currentStep === 4 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              5. Documentation
            </span>
            <span
              className={`text-right ${
                currentStep === 4 ? "text-deepblue font-bold" : "text-deepblue"
              }`}
            >
              6.Remarks & Internal Notes
            </span>
          </div>
        </div>
        {/* Back Button */}
        <div className="mb-4">
          {" "}
          {/* Reduced mb-4 to mb-2 */}
          <button
            onClick={prevStep}
            className={`bg-gray-100 hover:bg-bloodred text-deepblue font-bold py-2 px-4 rounded inline-flex items-center ${
              currentStep === 0 && "hidden"
            }`}
          >
            <svg
              className="fill-current w-4 h-4 mr-2"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
            >
              <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm-3.7-5.2L12 5.3l1.4 1.4L6.3 12.8l7.1 7.1-1.4 1.4L2.3 13z" />
            </svg>
            Back
          </button>
        </div>
        {/* Form Content */}
        <form onSubmit={handleSubmit}>
          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-24">
            {" "}
            {/* Added mt-4 to push fields down */}
            {currentFormFields.map((field: any) => {
              const [parent, fieldName] = field.name.split(".");
              return (
                <div key={field.name} className="mb-8">
                  {/* Reduced mb-4 to mb-3 */}
                  <label
                    htmlFor={field.name}
                    className="block text-deepblue text-md font-bold mb-2"
                  >
                    {/* Reduced mb-2 to mb-1 */}
                    {field.label}
                    {field.required && (
                      <span className="text-bloodred">*</span>
                    )}
                  </label>
                  {/* Dynamic Input Rendering */}
                  {field.type === "select" ? (
                    <>
                      {field.name === "address.state" && loadingState ? (
                        <div>Loading states...</div>
                      ) : field.name === "address.city" && loadingCity ? (
                        <div>Loading cities...</div>
                      ) : field.name ===
                          "remarksInternal.relationshipManager" &&
                        loadingManagers ? (
                        <div>Loading Relationship Managers...</div>
                      ) : null}
                      <select
                        id={field.name}
                        name={field.name}
                        value={formData[parent][fieldName]}
                        onChange={handleChange}
                        className="shadow appearance-none border rounded w-full py-2 px-3 text-deepblue leading-tight focus:outline-none focus:shadow-outline border-deepblue"
                        required={field.required}
                        disabled={
                          (field.name === "address.state" && loadingState) ||
                          (field.name === "address.city" && loadingCity) ||
                          (field.name ===
                            "remarksInternal.relationshipManager" &&
                            loadingManagers)
                        }
                      >
                        <option value="">Select {field.label}</option>
                        {/* Conditionally render options based on the field */}
                        {field.name === "address.state"
                          ? stateOptions.map((option: Option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))
                          : field.name === "address.city"
                            ? cityOptions.map((option: Option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))
                            : field.name ===
            "remarksInternal.relationshipManager"
           ? relationshipManagers.map((manager: Option) => (
               <option key={manager.value} value={manager.value}>
                 {manager.label}
              </option>
           ))
        : field.options &&
          field.options.map((option: any) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
                              
               ))}
                      </select>
                    </>
                    
                  ) : field.type === "multi-select" ? (
                    renderMultiSelect(field, parent, fieldName)
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={field.name}
                      name={field.name}
                      value={formData[parent][fieldName]}
                      onChange={handleChange}
                      className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline border-deepblue"
                      required={field.required}
                    />
                  ) : field.type === "file" ? (
                    <input
                      type={field.type} // type="file"
                      id={field.name}
                      name={field.name}
                      onChange={handleFileChange}
                      className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline border-deepblue"
                      accept={field.accept} // Optional: Specify accepted file types
                      required={field.required}
                    />
                  ) : field.type === "checkbox-group" ? (
                    <div className="flex flex-wrap">
                      {field.options &&
                        field.options.map((option: any) => (
                          <label key={option.value} className="mr-4">
                            <input
                              type="checkbox"
                              name={`${field.name}`}
                              value={option.value}
                              checked={
                                formData[parent][fieldName]?.includes(
                                  option.value
                                ) || false
                              }
                              onChange={handleReminderChange}
                              className="mr-1"
                            />
                            {option.label}
                          </label>
                        ))}
                    </div>
                  ) : (
                    <input
                      type={field.type}
                      id={field.name}
                      name={field.name}
                      value={formData[parent][fieldName]}
                      onChange={handleChange}
                      className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline border-deepblue"
                      required={field.required}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Next and Submit Buttons */}
          <div className="flex justify-end">
            {currentStep < totalSteps - 1 ? (
              <button
                type="button"
                onClick={nextStep}
                className="bg-deepblue  text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              >
                Submit
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBusinessForm;