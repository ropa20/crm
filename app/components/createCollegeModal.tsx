import React, { useState, useEffect } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import axios from "axios";

interface CollegeModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (values: { name: string; country: string; state?: string; city?: string }) => void;
}

const CollegeModal: React.FC<CollegeModalProps> = ({ show, onClose, onSave }) => {
  const [states, setStates] = useState<{ label: string; value: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  if (!show) return null;

  const countries = [
    "INDIA","USA", "CANADA", "UK", "FINLAND", "MALTA", "LUXEMBOURG", 
    "CHINA", "NEPAL", "BANGLADESH", "BHUTAN", "NEW ZEALAND", 
    "SINGAPORE", "SWITZERLAND", "SWEDEN", "GERMANY", "GEORGIA", 
    "AUSTRIA", "AUSTRALIA", "RUSSIA", "ITALY"
  ];
  

  // Fetch states from the API
  const fetchStates = async () => {
    try {
      const response = await axios.get("/api/states"); // Replace with actual API URL
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };

  // Fetch cities based on the state selected
  const fetchCities = async (state: string) => {
    try {
      const response = await axios.get(`/api/cities?state=${state}`); // Replace with actual API URL
      setCities(response.data?.cities || []);
      console.log(response);
      
    } catch (error) {
      console.error("Error fetching cities:", error);
    }
  };

  // Validation schema
  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    country: Yup.string().required("Country is required"),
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
            city: "",
          }}
          validationSchema={validationSchema}
          onSubmit={(values) => {
            onSave(values);
          }}
        >
          {({ values, setFieldValue }) => {
            const handleCountryChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
              const selectedCountry = e.target.value;
              setFieldValue("country", selectedCountry);

              if (selectedCountry === "INDIA") {
                await fetchStates();
              } else {
                setStates([]);
                setCities([]);
                setFieldValue("state", "");
                setFieldValue("city", "");
              }
            };

            const handleStateChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
              const selectedState = e.target.value;
              setFieldValue("state", selectedState);
              await fetchCities(selectedState);
              setFieldValue("city", "");
            };

            return (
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
                    onChange={handleCountryChange}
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

                {/* State Dropdown */}
                {values.country === "INDIA" && (
                  <div className="flex flex-col mb-4">
                    <label className="text-sm font-semibold text-deepblue">State</label>
                    <Field
                      as="select"
                      name="state"
                      className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                      onChange={handleStateChange}
                    >
                      <option value="" label="Select state" />
                      {states.map((state) => (
                        <option key={state.value} value={state.value}>
                          {state.label}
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
                 {/* City Dropdown */}
                {values.country === "INDIA" && values.state && (
                  <div className="flex flex-col mb-4">
                    <label className="text-sm font-semibold text-deepblue">City</label>
                    <Field
                      as="select"
                      name="city"
                      className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    >
                      <option value="" label="Select city" />
                      {cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="city"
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
            );
          }}
        </Formik>
      </div>
    </div>
  );
};

export default CollegeModal;
