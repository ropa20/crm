import React, { useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";

interface CollegeModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (values: { name: string; country: string; state?: string; district?: string }) => void;
}

const CollegeModal: React.FC<CollegeModalProps> = ({ show, onClose, onSave }) => {
  const [selectedCountry, setSelectedCountry] = useState<string>("");

  if (!show) return null;

  const countries = ["India", "USA", "Canada"];
  const states = ["Karnataka", "Maharashtra", "Tamil Nadu", "Delhi"];

  // Define the Yup schema with explicit type casting
  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    country: Yup.string().required("Country is required"),
    state: Yup.string().when("country", {
      is: (country: string) => country === "India",
      then: (schema) => schema.required("State is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    district: Yup.string().when("country", {
      is: (country: string) => country === "India",
      then: (schema) => schema.required("District is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
  });
  

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-lg font-semibold text-center mb-4">Enter Location Details</h2>
        <Formik
          initialValues={{
            name: "",
            country: "",
            state: "",
            district: "",
          }}
          validationSchema={validationSchema}
          onSubmit={(values) => {
            onSave(values);
          }}
        >
          {({ values, setFieldValue }) => (
            <Form>
              {/* Name Field */}
              <div className="flex flex-col mb-4">
                <label className="text-sm font-semibold text-deepblue">Name</label>
                <Field
                  name="name"
                  placeholder="Enter name"
                  className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                />
                <ErrorMessage
                  name="name"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              {/* Country Dropdown */}
              <div className="flex flex-col mb-4">
                <label className="text-sm font-semibold text-deepblue">Country</label>
                <Field
                  as="select"
                  name="country"
                  className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                    const selectedValue = e.target.value;
                    setSelectedCountry(selectedValue);
                    setFieldValue("country", selectedValue);

                    // Reset state and district if the country changes
                    if (selectedValue !== "India") {
                      setFieldValue("state", "");
                      setFieldValue("district", "");
                    }
                  }}
                >
                  <option value="" label="Select country" />
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </Field>
                <ErrorMessage
                  name="country"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              {/* State Dropdown (Conditional) */}
              {values.country === "India" && (
                <div className="flex flex-col mb-4">
                  <label className="text-sm font-semibold text-deepblue">State</label>
                  <Field
                    as="select"
                    name="state"
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                  >
                    <option value="" label="Select state" />
                    {states.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="state"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
              )}

              {/* District Input Field (Conditional) */}
              {values.country === "India" && (
                <div className="flex flex-col mb-4">
                  <label className="text-sm font-semibold text-deepblue">District</label>
                  <Field
                    name="district"
                    placeholder="Enter district"
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                  />
                  <ErrorMessage
                    name="district"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-between">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white py-2 px-4 rounded-lg"
                >
                  Create
                </button>
                <button
                  type="button"
                  className="bg-gray-200 text-gray-700 py-2 px-4 rounded-lg"
                  onClick={onClose}
                >
                  Cancel
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
};

export default CollegeModal;
