"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";

const BlogAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);
  const [content, setContent] = useState("");

  const handleEditorChange = (
    event: any,
    editor: { getData: () => React.SetStateAction<string> }
  ) => {
    setContent(editor.getData());
  };

  const editorConfiguration = {
    toolbar: [
      "heading",
      "|",
      "bold",
      "italic",
      "link",
      "fontColor",
      "fontBackgroundColor",
      "|",
      "bulletedList",
      "numberedList",
      "blockQuote",
      "|",
      "undo",
      "redo",
      "purple",
    ],
    fontColor: {
      colors: [
        {
          color: "#FF5733",
          label: "Orange",
        },
        {
          color: "#5D6D7E",
          label: "Gray",
        },
        {
          color: "#800080", // Add purple color here
          label: "Purple",
        },
        // Add more custom colors if needed
      ],
    },
  };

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
      type: "editor",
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
      placeholder: "Upload picture",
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
      type: "select",
      options: [
        { value: "Test Prep & Visa", label: "Test Prep & Visa" },
        { value: "Latest News", label: "Latest News" },
        { value: "Admission", label: "Admission" },
        { value: "Loan & Scholarships", label: "Loan & Scholarships" },
      ],
      required: true,
    },
    {
      label: "Description",
      name: "desc",
      type: "textarea",
      placeholder: "Brief description or excerpt",
      required: true,
    },
  ];

  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts),
  });

  useEffect(() => {
    const fetchBlogData = async () => {
      if (id) {
        const response = await axios.get(`/api/blogs?id=${id}`);
        setInitialData(response.data);
        reset(response.data);
      }
    };
    fetchBlogData();
  }, [id, reset]);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) delete data._id;
      const method = id ? "PUT" : "POST";
      const url = id ? `/api/blogs?id=${id}` : "/api/blogs";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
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
        console.log("Blog submission successful:", result);
        router.push("/blog");
      } else {
        const errorData = await response.json();
        console.error("Error submitting blog:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting blog:", error);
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
      <AddEdit
        //@ts-ignore
        fields={blogFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};

const BlogAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BlogAddPageContent />
    </Suspense>
  );
};

export default BlogAddPage;
