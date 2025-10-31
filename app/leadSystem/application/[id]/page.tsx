"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faVideo } from "@fortawesome/free-solid-svg-icons";
import { uploadS3File } from "@/app/utils/methods";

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
  videoAttachment?: string; // Video attachment field (shared for APS and Visa)
}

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

export default function ApplicationView() {
  const { id } = useParams();
  const router = useRouter();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<number>(1);
  const [selectedColor, setSelectedColor] = useState<string>("#1E40AF");
  const [selectedImage, setSelectedImage] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);// NEW: Track video upload
  const [error, setError] = useState<string | null>(null);// NEW: Error handling
  const [videoUrl, setVideoUrl] = useState<string | null>(null);// NEW: Store presigned URL for streaming
  const [hasVideoAccess, setHasVideoAccess] = useState<boolean | null>(null); // NEW: Track video access

  // 🔹 Get JWT token (replace with your method to retrieve the token)
  const getToken = () => {
    return localStorage.getItem("token") || ""; // Adjust based on your storage method
  };

  // 🔹 Fetch application
  useEffect(() => {
    async function fetchApplication() {
      try {
        const token = getToken();
        const res = await axios.get(`/api/application?id=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const appData = res.data;
        console.log(appData, "Templates");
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

        console.log(appData.formData?.step6, "Hello");
        const TemplateId = appData.formData?.step6?.cvTemplate?.templateId || 1;
        setSelectedTemplate(TemplateId);

        setApplication({
          ...appData,
          formData: Object.keys(flattenedFormData).length > 0 ? flattenedFormData : appData.formData,
          videoAttachment: appData.videoAttachment || "",
        });

        // ✅ Load saved template/color
        if (appData?.metadata?.templateId) setSelectedTemplate(appData.metadata.templateId);
        if (appData?.metadata?.selectedColor) setSelectedColor(appData.metadata.selectedColor);
      } catch (error) {
        console.error("Error fetching application:", error);
        setError("Failed to load application. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchApplication();
  }, [id]);

  // 🔹 NEW: Check video access and fetch presigned URL
  useEffect(() => {
    async function checkVideoAccess() {
      if (!application?.videoAttachment) {
        setHasVideoAccess(false);
        return;
      }

      try {
        const token = getToken();
        if (!token) {
          setHasVideoAccess(false);
          setError("Please log in to access the video.");
          return;
        }

        // Check service-specific purchase (APS or Visa)
        const serviceToCheck = application.serviceName === "Visa" ? "visa" : "aps";
        const res = await axios.get(`/api/check-${serviceToCheck}-purchase`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const canAccess = res.data.hasPurchased;
        setHasVideoAccess(canAccess);

        if (canAccess && application.videoAttachment) {
          const videoRes = await axios.get(`/api/get-video?key=${application.videoAttachment}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setVideoUrl(videoRes.data.url);
        }
      } catch (error) {
        console.error("Error checking video access:", error);
        setError("Failed to load video access. Please try again.");
        setHasVideoAccess(false);
      }
    }

    if (application) checkVideoAccess();
  }, [application]);

  // 🧩 Update template dynamically
  const handleTemplateChange = async (templateId: number) => {
    setSelectedTemplate(templateId);
    try {
      const token = getToken();
      await axios.put(
        `/api/application/${id}/updateTemplate`,
        { templateId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      console.error("Failed to update template:", error);
      setError("Failed to update template. Please try again.");
    }
  };

  // ✏️ Edit redirect
  const handleEdit = () => {
    router.push(`/leadSystem/application/${id}/edit`);
  };

  // 📄 Download PDF

const handleDownloadPDF = async () => {
  const el = document.getElementById("CV");
  if (!el) return;

  // Force black text
  el.querySelectorAll("a").forEach((a) => {
    a.style.color = "black";
    a.style.textDecoration = "none";
  });
 el.classList.add("pdf-full-height");
  await new Promise((r) => setTimeout(r, 100)); // let layout reflow
  
  await new Promise((r) => setTimeout(r, 1200));

  // Unlock full height
  const orig = { overflow: el.style.overflow, height: el.style.height };
  Object.assign(el.style, { overflow: "visible", height: "auto" });
  el.offsetHeight; // reflow

  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    width: el.scrollWidth,
    height: el.scrollHeight,
    windowWidth: el.scrollWidth,
    windowHeight: el.scrollHeight,
    scrollX: 0,
    scrollY: 0,
  });

  Object.assign(el.style, orig); // restore

  const imgData = canvas.toDataURL("image/jpeg", 0.7);
  const pdf = new jsPDF("p", "mm", "a4");
  const pdfW = 210;
  const pdfH = 297;
  const ratio = canvas.width / pdfW;
  const imgH = canvas.height / ratio;

  let y = 0;
  pdf.addImage(imgData, "PNG", 0, y, pdfW, imgH);
  y -= pdfH;

  while (y >= -imgH) {
    pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, y, pdfW, imgH);
    y -= pdfH;
  }
  pdf.save(`${application?.formData?.firstName || "CV"}_${application?.formData?.lastName || ""}.pdf`);
};

  // 🔹 NEW: Handle video upload
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      setError("Video file size must be less than 100MB");
      return;
    }

    setError(null);
    setUploadingVideo(true);
    const key = await uploadS3File(file, "videos", true); // Upload to private bucket
    setUploadingVideo(false);

    if (key && application) {
      try {
        const token = getToken();
        // Update application with videoAttachment
        await axios.put(
          `/api/application?id=${id}`,
          { videoAttachment: key },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        // Update local state
        setApplication({ ...application, videoAttachment: key });
        // Fetch presigned URL for streaming if user has access
        if (hasVideoAccess) {
          const res = await axios.get(`/api/get-video?key=${key}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setVideoUrl(res.data.url);
        }
      } catch (error) {
        console.error("Error updating application with video:", error);
        setError("Failed to save video. Please try again.");
      }
    } else {
      setError("Video upload failed. Please try again.");
    }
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

      {/* Error Message */}
      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-3 text-red-700 mb-5">
          {error}
        </div>
      )}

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

      {/* Video Upload and Streaming Section for Visa */}
      {application.serviceName === "Visa" && (
        <div className="mb-8 rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">🎥 Video Attachment</h3>
          <div
            className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition ${
              uploadingVideo
                ? "border-blue-400 bg-blue-50"
                : "border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/30"
            }`}
          >
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={uploadingVideo}
            />
            <FontAwesomeIcon
              icon={faVideo}
              className="w-10 h-10 text-gray-400 mb-2"
            />
            <p className="text-sm text-gray-600">
              {uploadingVideo ? (
                <span className="text-blue-500 font-medium">Uploading...</span>
              ) : (
                <>
                  <span className="font-semibold text-indigo-600">
                    Click to upload video
                  </span>{" "}
                  or drag & drop
                </>
              )}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              MP4, AVI, or MOV (max 100MB)
            </p>
          </div>
          {application.videoAttachment && hasVideoAccess === true && (
            <div className="mt-4">
              <p className="text-xs text-gray-500 mb-2">Stream uploaded video:</p>
              <video
                controls
                src={videoUrl || ""}
                className="w-full max-w-md rounded-md shadow"
                style={{ maxHeight: "400px" }}
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}
          {application.videoAttachment && hasVideoAccess === false && (
            <div className="mt-4">
              <p className="text-sm text-red-600">
                You have not purchased the Visa service to stream this video.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Video Upload and Streaming Section for APS */}
      {application.serviceName === "APS" && (
        <div className="mb-8 rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">🎥 Video Attachment</h3>
          <div
            className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition ${
              uploadingVideo
                ? "border-blue-400 bg-blue-50"
                : "border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/30"
            }`}
          >
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={uploadingVideo}
            />
            <FontAwesomeIcon
              icon={faVideo}
              className="w-10 h-10 text-gray-400 mb-2"
            />
            <p className="text-sm text-gray-600">
              {uploadingVideo ? (
                <span className="text-blue-500 font-medium">Uploading...</span>
              ) : (
                <>
                  <span className="font-semibold text-indigo-600">
                    Click to upload video
                  </span>{" "}
                  or drag & drop
                </>
              )}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              MP4, AVI, or MOV (max 100MB)
            </p>
          </div>
          {application.videoAttachment && hasVideoAccess === true && (
            <div className="mt-4">
              <p className="text-xs text-gray-500 mb-2">Stream uploaded video:</p>
              <video
                controls
                src={videoUrl || ""}
                className="w-full max-w-md rounded-md shadow"
                style={{ maxHeight: "400px" }}
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}
          {application.videoAttachment && hasVideoAccess === false && (
            <div className="mt-4">
              <p className="text-sm text-red-600">
                You have not purchased the APS service to stream this video.
              </p>
            </div>
          )}
        </div>
      )}

      {/* CV Service */}
      {application.serviceName === "CV" && application.formData && (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">📄 CV Form</h3>

<div
  id="CV"
  className="bg-white"
  style={{
    width: "210mm",
    margin: 0,
    padding: 0,
    overflow: "visible",   // Critical
    display: "block",
  }}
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