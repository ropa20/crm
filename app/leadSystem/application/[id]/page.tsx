"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// ✅ CV Templates
import TemplateOne from "../Templates/TemplateOne";
import TemplateTwo from "../Templates/TemplateTwo";
import TemplateThree from "../Templates/TemplateThree";
import TemplateFour from "../Templates/TemplateFour";

interface Application {
  _id: string;
  userId: string;
  serviceName: string;
  serviceId: string;
  formSubmitted: boolean;
  formData: Record<string, any> | null;
  formSchemaVersion: string | null;
  payment: {
    status: string;
    transactionId: string;
    amount: number;
    paidAt: string;
    merchantOrderId: string;
    phonepeOrderId: string;
  };
  status: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/* ============================================================
   Render the correct CV Template dynamically
============================================================ */
const renderTemplate = (
  id: number,
  formData: any,
  selectedColor: string
): JSX.Element => {
  switch (id) {
    case 1:
      return <TemplateOne formData={formData} selectedColor={selectedColor} />;
    case 2:
      return <TemplateTwo formData={formData} selectedColor={selectedColor} />;
    case 3:
      return <TemplateThree formData={formData} selectedColor={selectedColor} />;
    case 4:
      return <TemplateFour formData={formData} selectedColor={selectedColor} />;
    default:
      return <p className="text-gray-500">Invalid template selected</p>;
  }
};

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function ApplicationView() {
  const { id } = useParams();
  const router = useRouter();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<number>(1);
  const [selectedColor, setSelectedColor] = useState<string>("#1E40AF");
  const [selectedImage, setSelectedImage] = useState("");
   
  // 🔹 Fetch application
  useEffect(() => {
    async function fetchApplication() {
      try {
        const res = await axios.get(`/api/application?id=${id}`);
        const appData = res.data;
        console.log(appData,"Templates")
        if (!appData) {
          setApplication(null);
          return;
        }

        // ✅ Flatten step-based formData (if available)
        const flattenedFormData = {
          ...(appData.formData?.step1 || {}),
          ...(appData.formData?.step2 || {}),
          ...(appData.formData?.step3 || {}),
          ...(appData.formData?.step4 || {}),
          ...(appData.formData?.step5 || {}),
          ...(appData.formData?.step6 || {}),
        };

     
        
        console.log(appData.formData?.step6,"Hello")
        const TemplateId = appData.formData?.step6?.cvTemplate?.templateId || 1;
        setSelectedTemplate(TemplateId)


        setApplication({
          ...appData,
          formData: Object.keys(flattenedFormData).length > 0 ? flattenedFormData : appData.formData,
        });

        // ✅ Load saved template/color
        if (appData?.metadata?.templateId) setSelectedTemplate(appData.metadata.templateId);
        if (appData?.metadata?.selectedColor) setSelectedColor(appData.metadata.selectedColor);
      } catch (error) {
        console.error("Error fetching application:", error);
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchApplication();
  }, [id]);

  // 🧩 Update template dynamically
  const handleTemplateChange = async (templateId: number) => {
    setSelectedTemplate(templateId);
    try {
      await axios.put(`/api/application/${id}/updateTemplate`, { templateId });
    } catch (error) {
      console.error("Failed to update template:", error);
    }
  };

  // ✏️ Edit redirect
  const handleEdit = () => {
    router.push(`/leadSystem/application/${id}/edit`);
  };

// 📄 Download PDF
const handleDownloadPDF = async () => {
  const element = document.getElementById("CV");
  if (!element) return;

 
  element.querySelectorAll("a").forEach(a => {
    a.style.color = "black";
    a.style.textDecoration = "none";
  });

  
  await new Promise((resolve) => setTimeout(resolve, 800));

  // ✅ Capture element with good clarity & accurate color (balanced scale)
  const canvas = await html2canvas(element, {
    scale: 1.5,             
    useCORS: true,
    allowTaint: true,
    backgroundColor: null,  
    logging: false,
    scrollY: 0             
  });

  // 🧩 Convert to compressed JPEG (smaller file, same look)
  const imgData = canvas.toDataURL("image/jpeg", 0.8); 

  const pdf = new jsPDF("p", "mm", "a4");
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

  pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);

  // 💾 Save PDF
  pdf.save(
    `${application?.formData?.firstName || "CV"}_${application?.formData?.lastName || ""}.pdf`
  );
};



  if (loading) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!application) {
    return <p className="text-center text-gray-600">No application found.</p>;
  }

  return (
    <div className="container mx-auto px-4 py-10">
      {/* Back + Edit Buttons */}
      <div className="flex justify-between mb-6">
        <button onClick={() => router.back()} className="text-deepblue">
          ← Back
        </button>
        <button
          onClick={handleEdit}
          className="text-deepblue underline font-semibold"
        >
          ✎ Edit
        </button>
      </div>

      <h1 className="mb-8 text-4xl font-extrabold text-gray-900">
        Application Overview
      </h1>

      {/* General Info */}
      <div className="mb-8 rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {application.serviceName}
          </h2>
          <span
            className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
              application.status === "SUBMITTED"
                ? "bg-green-500 text-white"
                : "bg-yellow-500 text-white"
            }`}
          >
            {application.status}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-y-3 gap-x-6 text-gray-700">
          <p>
            <span className="font-medium">Application ID:</span> {application._id}
          </p>
          <p>
            <span className="font-medium">User ID:</span> {application.userId}
          </p>
          <p>
            <span className="font-medium">Form Submitted:</span>{" "}
            {application.formSubmitted ? "✅ Yes" : "❌ No"}
          </p>
          <p>
            <span className="font-medium">Created At:</span>{" "}
            {new Date(application.createdAt).toLocaleString()}
          </p>
          <p>
            <span className="font-medium">Updated At:</span>{" "}
            {new Date(application.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Payment Section */}
      {application.payment && (
        <div className="mb-8 rounded-2xl border border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50 shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">💳 Payment</h3>
          <div className="grid sm:grid-cols-2 gap-y-3 gap-x-6 text-gray-700">
            <p>
              <span className="font-medium">Status:</span>{" "}
              {application.payment.status}
            </p>
            <p>
              <span className="font-medium">Amount:</span> ₹
              {application.payment.amount}
            </p>
            <p>
              <span className="font-medium">Transaction ID:</span>{" "}
              {application.payment.transactionId}
            </p>
            <p>
              <span className="font-medium">Paid At:</span>{" "}
              {new Date(application.payment.paidAt).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* CV Service */}
      {application.serviceName === "CV" && application.formData && (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">📄 CV Form</h3>

          {/* Template Selector */}
          {/* <div className="mb-6 flex items-center gap-4">
            <p className="font-semibold">Select Template:</p>
            {[1, 2, 3, 4].map((tpl) => (
              <div
                key={tpl}
                onClick={() => handleTemplateChange(tpl)}
                className={`cursor-pointer border-2 rounded overflow-hidden ${
                  selectedTemplate === tpl
                    ? "border-blue-500"
                    : "border-gray-300"
                }`}
              >
                <img
                  src={`/assets/images/template-${tpl}.png`}
                  alt={`Template ${tpl}`}
                  className="w-20 h-28 object-cover"
                />
              </div>
            ))}
          </div> */}

          <div
            id="CV"
            className="border rounded-lg bg-white shadow p-6 overflow-auto"
            style={{ borderColor: selectedColor }}
          >
            {renderTemplate(selectedTemplate, application.formData, selectedColor)}
          </div>

          <div className="flex justify-end mt-6">
            <button
              onClick={handleDownloadPDF}
              className="px-6 py-3 rounded-lg bg-deepblue text-white font-semibold hover:bg-naranga transition"
            >
              Download CV as PDF
            </button>
          </div>
        </div>
      )}

      {/* Non-CV Form Data */}
      {application.serviceName !== "CV" && (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">📝 Form Data</h3>
          {application.formData && Object.keys(application.formData).length > 0 ? (
            <div className="bg-gray-50 rounded-lg p-4 border overflow-x-auto">
              <table className="min-w-full text-sm text-gray-700">
                <tbody>
                  {Object.entries(application.formData).map(([key, value]) => (
                    <tr key={key} className="border-b hover:bg-gray-100">
                      <td className="py-2 pr-6 font-semibold">{key}</td>
                      <td className="py-2">
                        {typeof value === "object"
                          ? JSON.stringify(value, null, 2)
                          : String(value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-600 italic">No form data available.</p>
          )}
        </div>
      )}
    </div>
  );
}
