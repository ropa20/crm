"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";

const FormatPage = () => {
  const [formats, setFormats] = useState<any[]>([]);
  const [filteredFormats, setFilteredFormats] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);

  const fetchFormats = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/format");
      setFormats(response.data);
      setFilteredFormats(response.data); // Initialize with all formats
    } catch (err) {
      setError("Failed to load formats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormats();
  }, []);

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/format?id=${selectedItem._id}`);
        setFormats((prevFormats) =>
          prevFormats.filter((format) => format._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting format:", error);
        setError("Failed to delete format.");
      } finally {
        await fetchFormats();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  if (loading) {
    return <div>Loading formats...</div>;
  }

  // Table headers will be fixed as "Name", "Drive Link", "PDF", "Actions"
  const tableHeaders = ["Name", "Drive Link", "PDF", "Actions"];

  // Function to generate drive link and pdf link for each type dynamically
  const generateLinks = (links: { [key: string]: string }) => {
    return Object.entries(links).map(([key, link]) => (
      <tr key={key}>
        <td className="border border-gray-300 px-4 py-2">
          {key.replace(/([A-Z])/g, " $1").trim()} {/* Display the key */}
        </td>
        <td className="border border-gray-300 px-4 py-2">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            View Link
          </a>
        </td>
        <td className="border border-gray-300 px-4 py-2">
          {/* PDF link if it exists */}
          {key.includes("Link") && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 hover:underline"
            >
              View PDF
            </a>
          )}
        </td>
        <td className="border border-gray-300 px-4 py-2">
          {renderActions(selectedItem)} {/* Render delete button */}
        </td>
      </tr>
    ));
  };

  const renderActions = (item: any) => (
    <button
      className="h-4 w-4 text-bloodred"
      onClick={() => openDeleteModal(item)}
    >
      <FontAwesomeIcon icon={faTrashCan} />
    </button>
  );

  return (
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between mt-10">
        <h1 className="text-3xl font-bold text-deepblue">Formats</h1>
        <Link
          href={`/format/add`}
          className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
        >
          + Add Format
        </Link>
      </div>
      <div className="my-10">
        {error && <div className="text-red-500">{error}</div>}
        <table className="table-auto border-collapse border border-gray-300 w-full">
          <thead>
            <tr>
              {tableHeaders.map((header) => (
                <th
                  key={header}
                  className="border border-gray-300 px-4 py-2 text-left"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredFormats.map((format) => (
              <div className="w-full" key={format._id}>
                {/* Generate drive links dynamically for each row */}
                {generateLinks({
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
                })}
              </div>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default FormatPage;
