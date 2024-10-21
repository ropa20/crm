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
      type: "textarea",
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
      type: "text",
      placeholder: "Publication Date",
      required: true,
    },
    {
      label: "Picture URL",
      name: "picture",
      type: "file",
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
      placeholder: "Category of the blog",
      required: true,
      type: "select",
      options: [
        { value: "Test Prep & Visa", label: "Test Prep & Visa" },
        { value: "Latest News", label: "Latest News" },
        { value: "Admission", label: "Admission" },
        { value: "Loan & Scholarships", label: "Loan & Scholarships" },
      ],
    },
    {
      label: "Description",
      name: "desc",
      type: "textarea",
      placeholder: "Brief description or excerpt",
      required: true,
    },
  ];

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const response = await fetch("/api/blogs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: data.title,
          content: data.content,
          author: data.author,
          date: data.date,
          picture: data.picture,
          metaDesc: data.metaDesc,
          category: data.category,
          desc: data.desc,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Loan enquiry submitted successfully:", result);
        router.push("/blog");
      } else {
        const errorData = await response.json();
        console.error("Error submitting loan enquiry:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting loan enquiry:", error);
    }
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
// { name: "Test Prep & Visa", icon: "💻" },
// { name: "Latest News", icon: "✍️" },
// { name: "Admission", icon: "🏫" },
// { name: "Loan and Scholarships", icon: "💰" },
