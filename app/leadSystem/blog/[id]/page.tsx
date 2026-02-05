"use client";

import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePermissions } from "@/app/contexts/permissionContext";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import Loader from "@/app/components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import apiClient from "@/app/utils/apiClient";

const BlogViewPage = () => {
  const params = useParams();
  const { id } = params;
  const { permissions } = usePermissions();
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBlogData = async () => {
      try {
        const response = await apiClient.get(`/api/blogs?id=${id}`);
        setSelectedItem(response.data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Failed to fetch data.");
        setLoading(false);
      }
    };

    if (id) {
      fetchBlogData();
    }
  }, [id]);

  const handleEdit = () => {
    if (!selectedItem) return;
    setLoading(true);
    router.push(`/leadSystem/blog/add?id=${selectedItem._id}`);
    setLoading(false);
  };

  if (loading) return <Loader />;
  if (error) return <p className="text-red-500">{error}</p>;

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <button
          className="text-blue-500 hover:text-blue-700 underline font-medium"
          onClick={() => router.back()}
        >
          ← Back
        </button>

        {checkButtonVisibility(permissions, "blog", "edit") && (
          <button
            onClick={handleEdit}
            className="flex items-center gap-2 text-deepblue hover:text-blue-700 font-medium underline"
          >
            Edit <FontAwesomeIcon icon={faEdit} />
          </button>
        )}
      </div>

      {selectedItem && (
        <div className="bg-white rounded-lg shadow-lg p-6 md:p-8 space-y-6">
          {/* Title & Meta */}
          <div>
            <h1 className="text-3xl font-bold text-deepblue">{selectedItem.title}</h1>
            <p className="text-sm text-gray-600 mt-2">
              {selectedItem.author} • {selectedItem.date}
            </p>
          </div>

          {/* Featured Image */}
          {selectedItem.picture && (
            <div className="rounded-lg overflow-hidden shadow-md">
              <img
                src={selectedItem.picture}
                alt={selectedItem.title || "Blog image"}
                className="w-full h-auto object-cover max-h-[500px]"
              />
            </div>
          )}

          {/* Meta Description */}
          {selectedItem.metaDesc && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Meta Description</h3>
              <p className="text-gray-700 mt-1">{selectedItem.metaDesc}</p>
            </div>
          )}

          {/* Category */}
          {selectedItem.category && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Category</h3>
              <p className="text-gray-700 mt-1 inline-block px-3 py-1 bg-gray-100 rounded-full text-sm">
                {selectedItem.category}
              </p>
            </div>
          )}

          {/* Short Description */}
          {selectedItem.desc && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Short Description</h3>
              <p className="text-gray-700 mt-1">{selectedItem.desc}</p>
            </div>
          )}

          {/* Main Content */}
          <div>
            <h3 className="text-xl font-bold text-deepblue mb-4">Content</h3>
            <div
              className="prose prose-base max-w-none prose-headings:text-deepblue"
              dangerouslySetInnerHTML={{ __html: selectedItem.content }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogViewPage;