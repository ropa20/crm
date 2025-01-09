"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { usePermissions } from "@/app/contexts/permissionContext";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import Loader from "@/app/components/loader";
const fields = [
  {
    label: "Title",
    value: "title",
  },
  {
    label: "Author",
    value: "author",
  },
  {
    label: "Date",
    value: "date",
  },
  {
    label: "Picture URL",
    value: "picture",
    type: "file",
  },
  {
    label: "Meta Description",
    value: "metaDesc",
  },
  {
    label: "Category",
    value: "category",
  },
  {
    label: "Description",
    value: "desc",
  },
  {
    label: "Content",
    value: "content",
  },
];

const BlogViewPage = () => {
  const params = useParams();
  const { id } = params;
  const { permissions } = usePermissions();
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch the blog data by ID when the component loads
  useEffect(() => {
    const fetchBlogData = async () => {
      try {
        const response = await axios.get(`/api/blogs?id=${id}`); // Replace with your actual API endpoint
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

  const handleEdit = (item: any) => {
    setLoading(true);
    setSelectedItem(item);
    router.push(`/blog/add?id=${item._id}`);
    setLoading(false);
  };

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>

      {selectedItem && (
        // @ts-ignore
        <View
          item={selectedItem}
          // @ts-ignore
          fields={fields}
          handleEdit={
            checkButtonVisibility(permissions, "blog", "edit")
              ? handleEdit
              : undefined
          }
        />
      )}
    </div>
  );
};

export default BlogViewPage;
