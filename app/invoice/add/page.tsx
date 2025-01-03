"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";

const InvoiceAddPageInvoice = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);

  // Define form fields
  const contactFields = [
    {
      label: "To",
      name: "to",
      type: "text",
      placeholder: "To",
      required: true,
    },
    {
      label: "Date",
      name: "date",
      type: "date",
      placeholder: "date",
      required: true,
    },
    {
      label: "Invoice number",
      name: "invoiceNumber",
      type: "number",
      placeholder: "Invoice number",
      required: true,
    },
    {
      label: "Description",
      name: "description",
      type: "text",
      placeholder: "Add Description",
      required: true,
    },
    {
      label:"Quantity",
      name:"quantity",
      type:"number",
      required: true,
    },
    {
      label:"Price",
      name:"price",
      type:"number",
      requireed: true,
    },
    {
      label:"Gst",
      name:"gst",
      type:"number",
      required: true,
    }
  ];

  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts), // Use the Yup schema
  });

  useEffect(() => {
    const fetchContactData = async () => {
      if (id) {
        const response = await axios.get(`/api/contact?id=${id}`);
        setInitialData(response.data);
        reset(response.data); // Reset form with initial data
      }
    };
    fetchContactData();
  }, [id, reset]);

  // Form submit handler
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }
      const payload = data;
      const method = initialData ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const url = initialData ? `/api/contact?id=${id}` : "/api/contact";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Form Data Submitted Successfully:", result);
        router.push("/enquiry"); // Redirect after successful submission
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>

      {/* Form component (AddEdit) */}
      <AddEdit
        //@ts-ignore
        fields={contactFields}
        initialData={initialData}
        onSubmit={handleFormSubmit} // handleSubmit from react-hook-form
      />
    </div>
  );
};

const InvoiceAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <InvoiceAddPageInvoice />
    </Suspense>
  );
};

export default InvoiceAddPageInvoice;
