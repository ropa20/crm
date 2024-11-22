"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import router from "next/router";

const FormatPage = () => {
  const [formats, setFormats] = useState<any[]>([]);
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
    } catch (err) {
      setError("Failed to load formats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormats();
  }, []);

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <button
      className="h-4 w-4 text-bloodred"
      onClick={() => openDeleteModal(item)}
    >
      <FontAwesomeIcon icon={faTrashCan} />
    </button>
  );

  if (loading) {
    return <div>Loading formats...</div>;
  }

  if (error) {
    return <div className="text-red-500">{error}</div>;
  }

  return (
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between mt-10">
        <h1 className="text-3xl font-bold text-deepblue">Formats</h1>
        <div className="flex items-center w-full justify-end pr-2 md:pr-4">
          <Link
            href={`/format/add`}
            className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base hover:bg-parrotgreen transition duration-200"
          >
            + Add Format
          </Link>
        </div>
      </div>
      <div className="my-10 px-2">
        <table className="min-w-full border-collapse border border-gray-200">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-200 px-4 py-2 text-left">
                Name
              </th>
              <th className="border border-gray-200 px-4 py-2 text-left">
                Drive Link
              </th>
              <th className="border border-gray-200 px-4 py-2 text-left">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {formats.map((format) => (
              <tr key={format._id} className="hover:bg-gray-50">
                <td className="border border-gray-200 px-4 py-2">
                  {format.name || "N/A"}
                </td>
                <td className="border border-gray-200 px-4 py-2">
                  <a
                    href={format.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline"
                  >
                    View Link
                  </a>
                </td>
                <td className="border border-gray-200 px-4 py-2">
                  {renderActions(format)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FormatPage;
