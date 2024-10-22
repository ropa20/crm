"use client";
import React, { useState, useEffect } from "react";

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
  const [formData, setFormData] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    if (initialData) {
      setFormData(initialData); // Set initial data if it exists
    } else {
      setFormData({}); // Otherwise, initialize with an empty object
    }
  }, [initialData]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, files } = e.target as HTMLInputElement;
    if (e.target.type === "file") {
      setFormData({ ...formData, [name]: files?.[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="mx-auto bg-white shadow-lg rounded-lg p-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {fields
            .filter((field) => field.type !== "file")
            .map((field) => (
              <div key={field.name} className="flex flex-col">
                <label
                  htmlFor={field.name}
                  className="text-sm font-semibold text-deepblue"
                >
                  {field.label}
                </label>
                {field.type === "select" ? (
                  <select
                    id={field.name}
                    name={field.name}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    required={field.required}
                  >
                    <option value="">Select {field.label}</option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={field.name}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    required={field.required}
                  />
                ) : field.type === "number" ? (
                  <input
                    type="number"
                    id={field.name}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    required={field.required}
                  />
                ) : field.type === "date" ? (
                  <input
                    type="date"
                    id={field.name}
                    name={field.name}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    required={field.required}
                  />
                ) : (
                  <input
                    type={field.type}
                    id={field.name}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                    required={field.required}
                  />
                )}
              </div>
            ))}
        </div>

        {/* File Upload Field */}
        <div className="flex flex-wrap gap-4">
          {fields
            .filter((field) => field.type === "file")
            .map((field) => (
              <div key={field.name} className="w-2/5">
                <label className="block mb-2 text-sm font-semibold text-deepblue">
                  {field.label}
                </label>
                <input
                  type="file"
                  name={field.name}
                  onChange={handleChange}
                  accept=".pdf, .jpg, .jpeg, .png"
                  className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none"
                  required={field.required}
                />
              </div>
            ))}
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            className="bg-deepblue text-white rounded-lg px-8 py-3 font-semibold hover:bg-parrotgreen transition duration-200"
          >
            {initialData ? "Edit" : "Add"} {/* Change button text */}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddEdit;
