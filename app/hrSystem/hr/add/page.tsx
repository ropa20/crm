"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
import { hrAddFields } from "@/app/constants/fields";

const HRAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [activeAccordion1, setActiveAccordion1] = useState<boolean>(false);
  const [activeAccordion2, setActiveAccordion2] = useState<boolean>(false);
  const [activeAccordion3, setActiveAccordion3] = useState<boolean>(false);
  const [activeAccordion4, setActiveAccordion4] = useState<boolean>(false);
  const [activeAccordion5, setActiveAccordion5] = useState<boolean>(false);
  const [hrId, setHRId] = useState<string | null>(null);
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts),
  });

  useEffect(() => {
    const fetchHRData = async () => {
      if (id) {
        setLoading(true);
        try {
          const response = await apiClient.get(`/api/hr?id=${id}`);
          setInitialData(response?.data);
          setLoading(false);
        } catch (error) {
          console.error("Error fetching HR data:", error);
          setLoading(false);
        }
      }
    };
    fetchHRData();
  }, [id, reset]);

  if (loading) {
    return <Loader />;
  }

  // POST / PUT for basic HR details
  const handleBasicFormSubmit = async (data: any) => {
    try {
      if (id) {
        data.hrId = hrId;
        delete data._id;
      }

      const payload = data;
      const method = initialData ? "PUT" : "POST";
      const url = initialData ? `/api/hr?id=${id}` : "/api/hr";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        setHRId(result.hrId);
        alert("HR details added/updated successfully");
      } else {
        alert("Failed to create/update HR");
      }
    } catch (error) {
      console.error("Error creating/updating HR:", error);
    }
  };

  // PUT for bank details
  const handleBankFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id;
    try {
      const url = id ? `/api/hr?id=${id}` : `/api/hr?id=${hrId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        alert("Bank form updated successfully");
        setActiveAccordion2(false);
      } else {
        console.log("Failed to update bank form");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
    }
  };

  // PUT for document details
  const handleDocFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id;
    try {
      const url = id ? `/api/hr?id=${id}` : `/api/hr?id=${hrId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        alert("Documents form updated successfully");
        setActiveAccordion3(false);
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };

  // PUT for company document details
  const handleCompDocFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id;
    try {
      const url = id ? `/api/hr?id=${id}` : `/api/hr?id=${hrId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        alert("Company documents form updated successfully");
        setActiveAccordion4(false);
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>

      {/* Accordion 1: HR Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion1(true)}
        >
          <span>1. HR Details</span>
          <span>{activeAccordion1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion1 && (
          <div className="p-4">
            <AddEdit
              //@ts-ignore
              fields={hrAddFields.basicFields}
              onSubmit={handleBasicFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 2: Bank Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion2(true)}
        >
          <span>2. Bank Details</span>
          <span>{activeAccordion2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion2 && (
          <div className="p-4">
            <AddEdit
              fields={hrAddFields.bankFields}
              onSubmit={handleBankFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 3: Onboarding Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion3(true)}
        >
          <span>3. Onboarding Documents</span>
          <span>{activeAccordion3 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion3 && (
          <div className="p-4">
            <AddEdit
              fields={hrAddFields.docFields}
              onSubmit={handleDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 4: Company Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion4(true)}
        >
          <span>4. Europass Documents</span>
          <span>{activeAccordion4 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion4 && (
          <div className="p-4">
            <AddEdit
              fields={hrAddFields.companyFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 5: Salary Structure */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion5(true)}
        >
          <span>5. Salary Structure</span>
          <span>{activeAccordion5 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion5 && (
          <div className="p-4">
            <span className="py-2 text-lg">Earnings</span>
            <AddEdit
              fields={hrAddFields.salaryFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
            <span className="py-2 text-lg">Deductions</span>
            <AddEdit
              fields={hrAddFields.taxFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const HRAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <HRAddPageContent />
    </Suspense>
  );
};

export default HRAddPage;
