import React from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";

interface DatabaseModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (name: string, desc?: string, priority?: string) => void;
  name: string;
  defaultValue?: string; // Initial value for name
  defaultDesc?: string; // Initial value for description
  defaultPriority?: string; // Initial value for priority
}

const TaskModal: React.FC<DatabaseModalProps> = ({
  show,
  onClose,
  onSave,
  name,
  defaultValue = "",
  defaultDesc = "",
  defaultPriority = "medium",
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-6 w-96">
        <h2 className="text-lg font-semibold text-center mb-4">
          {defaultValue ? `Edit ${name}` : `Enter ${name}`}
        </h2>
        <Formik
          initialValues={{
            name: defaultValue,
            desc: defaultDesc,
            priority: defaultPriority,
          }}
          validationSchema={Yup.object({
            name: Yup.string().required(`${name} name is required`),
            desc: Yup.string(),
            priority: Yup.string().oneOf(
              ["high", "medium", "low"],
              "Invalid priority value"
            ),
          })}
          onSubmit={(values) => {
            onSave(values.name, values.desc, values.priority);
            onClose();
          }}
        >
          {() => (
            <Form>
              <div className="flex flex-col mb-4">
                <label className="text-sm font-semibold text-deepblue">
                  {name} Name
                </label>
                <Field
                  name="name"
                  placeholder={`Enter ${name} name`}
                  className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                />
                <ErrorMessage
                  name="name"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              <div className="flex flex-col mb-4">
                <label className="text-sm font-semibold text-deepblue">
                  Description (Optional)
                </label>
                <Field
                  as="textarea"
                  name="desc"
                  placeholder={`Enter ${name} description`}
                  className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none resize-none h-24"
                />
                <ErrorMessage
                  name="desc"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              <div className="flex flex-col mb-4">
                <label className="text-sm font-semibold text-deepblue">
                  Priority (Optional)
                </label>
                <Field
                  as="select"
                  name="priority"
                  className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </Field>
                <ErrorMessage
                  name="priority"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              <div className="flex justify-between">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white py-2 px-4 rounded-lg"
                >
                  {defaultValue ? "Update" : "Create"}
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

export default TaskModal;
