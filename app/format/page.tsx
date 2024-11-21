"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDownload,
  faEdit,
  faEye,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import Table from "../components/table";
import router from "next/router";

const FormatPage = () => {
  const [formats, setFormats] = useState<any[]>([]);
  const [filteredFormats, setFilteredFormats] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [modalData, setModalData] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const fetchFormats = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/format");
      setFormats(response.data);
      setFilteredFormats(response.data);
    } catch (err) {
      setError("Failed to load formats.");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: "name", label: "Name" },
    { key: "driveLink", label: "Drive Link" },
    { key: "pdf", label: "PDF" },
    { key: "actions", label: "Actions" },
  ];

  useEffect(() => {
    fetchFormats();
  }, []);

  const openModal = (data: any) => {
    if (data && data.name && data.driveLink) {
      setModalData(data);
      setIsModalOpen(true);
    } else {
      console.error("Invalid modal data:", data);
    }
  };

  const closeModal = () => {
    setModalData(null);
    setIsModalOpen(false);
    setPdfFile(null); // Reset PDF file on modal close
  };

  const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    if (file) {
      setPdfFile(file);
    }
  };

  const handleFileUpload = async (
    file: File,
    fieldName: string,
    setFieldValue: (field: string, value: any) => void
  ) => {
    setLoading(true); // Activate loading state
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

  const handleSave = async () => {
    if (modalData && pdfFile) {
      const name = modalData.name;
      const link = modalData.driveLink;
      const pdfKey = name.replace("Link", "File");

      try {
        // Upload the PDF first
        await handleFileUpload(pdfFile, pdfKey, (fieldName, fileURL) => {
          const payload = {
            [name]: link,
            [pdfKey]: fileURL,
          };

          // Send the updated payload
          axios
            .put(`/api/format?id=${modalData._id}`, payload)
            .then(() => {
              setIsModalOpen(false);
              fetchFormats();
            })
            .catch((error) => {
              console.error("Error saving format:", error);
              setError("Failed to save format.");
            });
        });
      } catch (error) {
        console.error("Error uploading file:", error);
        setError("File upload failed.");
      }
    }
  };

  const generateLinks = (links: { [key: string]: string }, format: any) => {
    console.log(format, links);

    return Object.entries(links).map(([key, link]) => (
      <tr key={key} className="hover:bg-gray-200 transition duration-200">
        <td className="border border-gray-300 px-4 py-2 text-black hover:bloodred cursor-pointer">
          {key
            .replace(/([A-Z])/g, " $1")
            .trim()
            .replace(/\b\w/g, (char: any) => char.toUpperCase())
            .split(" ")
            .slice(0, -1)
            .join(" ")}{" "}
        </td>
        <td className="border border-gray-300 px-4 py-2">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            {link}
          </a>
        </td>
        <td className="border border-gray-300 px-4 py-2 flex gap-5">
          {key.includes("Link") && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 hover:underline"
            >
              <FontAwesomeIcon className="text-deepblue" icon={faEye} />
            </a>
          )}
          <FontAwesomeIcon icon={faDownload} />
        </td>
        <td className="border border-gray-300 px-4 py-2">
          <button
            className="h-4 w-4"
            onClick={() => {
              setSelectedItem(format);
              openModal({ name: key, driveLink: link });
            }}
          >
            <FontAwesomeIcon className="text-green-800" icon={faEdit} />
          </button>
        </td>
      </tr>
    ));
  };

  if (loading) {
    return <div>Loading formats...</div>;
  }

  return (
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between mt-10">
        <h1 className="text-3xl font-bold text-deepblue">Formats</h1>
      </div>
      <div className="my-10">
        {error && <div className="text-red-500">{error}</div>}
        <table className="min-w-full border border-gray-300 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-gradient-to-r from-blue-900 to-deepblue text-white">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-6 py-3 text-left font-medium text-sm uppercase tracking-wider border-b border-gray-300"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredFormats.map((format) =>
              generateLinks(
                {
                  contractLink: format.contractLink,
                  offerLetterLink: format.offerLetterLink,
                  experienceLetterLink: format.experienceLetterLink,
                  relievingLetterLink: format.relievingLetterLink,
                  invoiceLink: format.invoiceLink,
                  internshipCertificateLink: format.internshipCertificateLink,
                  letterHeadLink: format.letterHeadLink,
                  idCardLink: format.idCardLink,
                  salarySlipLink: format.salarySlipLink,
                  termsAndConditionsLink: format.termsAndConditionsLink,
                  refundPolicyLink: format.refundPolicyLink,
                  policyGuidelinesLink: format.policyGuidelinesLink,
                  admissionProcessLink: format.admissionProcessLink,
                  bookletLink: format.bookletLink,
                  brochuresLink: format.brochuresLink,
                  marketingDocumentsLink: format.marketingDocumentsLink,
                  mouFormatLink: format.mouFormatLink,
                  packageLink: format.packageLink,
                },
                format
              )
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && modalData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-11/12 md:w-1/2 max-w-lg">
            <div className="flex justify-between items-center p-4 border-b border-gray-300">
              <h2 className="text-lg font-bold text-deepblue">Details</h2>
              <button
                onClick={closeModal}
                className="text-gray-500 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <div className="p-6">
              <div className="mb-5">
                <strong>Name: </strong>
                {modalData.name
                  .replace(/([A-Z])/g, " $1") // Insert space before capital letters
                  .trim() // Remove leading/trailing spaces
                  .replace(/\b\w/g, (char: any) => char.toUpperCase()) // Capitalize first letter of each word
                  .split(" ") // Split into words
                  .slice(0, -1) // Remove the last word
                  .join(" ")}{" "}
              </div>
              <div className="mt-2">
                <strong>Drive Link:</strong>
                <input
                  type="text"
                  value={modalData.driveLink}
                  onChange={(e) =>
                    setModalData({ ...modalData, driveLink: e.target.value })
                  }
                  className="mt-2 p-2 border border-gray-300 rounded-md w-full"
                />
              </div>

              <div className="mt-4">
                <label htmlFor="pdf" className="block mb-2">
                  Upload PDF:
                </label>
                <input
                  type="file"
                  id="pdf"
                  accept="application/pdf"
                  onChange={handlePdfChange}
                  className="border p-2 w-full"
                />
              </div>

              <div className="mt-4 flex justify-between">
                <button
                  onClick={handleSave}
                  className="bg-gradient-to-r from-blue-900 to-deepblue text-white py-2 px-4 rounded"
                >
                  Save
                </button>
                <button
                  onClick={closeModal}
                  className="bg-gray-300 text-gray-700 py-2 px-4 rounded"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormatPage;
