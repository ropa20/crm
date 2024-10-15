// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const BlogAddPage = () => {
  const router = useRouter();

  const blogFields = [
    {
      label: "Title",
      name: "title",
      type: "text",
      placeholder: "Blog Title",
      required: true,
    },
    {
      label: "Content",
      name: "content",
      type: "textarea", // You may use 'textarea' type for multi-line input
      placeholder: "Write your blog content here...",
      required: true,
    },
    {
      label: "Author",
      name: "author",
      type: "text",
      placeholder: "Author's Name",
      required: true,
    },
    {
      label: "Date",
      name: "date",
      type: "date",
      placeholder: "Publication Date",
      required: true,
    },
    {
      label: "Picture URL",
      name: "picture",
      type: "file", // For URL input
      placeholder: "Enter picture URL",
      required: true,
    },
    {
      label: "Meta Description",
      name: "metaDesc",
      type: "text",
      placeholder: "Meta description for SEO",
      required: true,
    },
    {
      label: "Category",
      name: "category",
      type: "text",
      placeholder: "Category of the blog",
      required: true,
    },
    {
      label: "Description",
      name: "desc",
      type: "textarea", // You may also use 'textarea' for a longer description
      placeholder: "Brief description or excerpt",
      required: true,
    },
  ];

  const handleFormSubmit = (data: { [key: string]: any }) => {
    // Handle form submission
    console.log("Form Data:", data);
    // Implement your logic here, like calling an API endpoint
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <AddEdit fields={blogFields} onSubmit={handleFormSubmit} />
    </div>
  );
};

export default BlogAddPage;
