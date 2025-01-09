"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import Loader from "@/app/components/loader";
const BlogAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState<boolean>(false);
  const blogFields = [
    {
      label: "Title",
      name: "title",
      type: "text",
      placeholder: "Blog Title",
    },
    {
      label: "Content",
      name: "content",
      type: "editor",
      placeholder: "Write your blog content here...",
    },
    {
      label: "Author",
      name: "author",
      type: "text",
      placeholder: "Author's Name",
    },
    {
      label: "Date",
      name: "date",
      type: "date",
      placeholder: "Publication Date",
    },
    {
      label: "Picture URL",
      name: "picture",
      type: "file",
      placeholder: "Upload picture",
    },
    {
      label: "Meta Description",
      name: "metaDesc",
      type: "text",
      placeholder: "Meta description for SEO",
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
    },
    {
      label: "Description",
      name: "desc",
      type: "textarea",
      placeholder: "Brief description or excerpt",
    },
  ];

  useEffect(() => {
    const fetchBlogData = async () => {
      if (id) {
        setLoading(true); // Show loader while fetching
        try {
          const response = await axios.get(`/api/blogs?id=${id}`);
          setInitialData(response.data);
        } catch (error) {
          console.error("Error fetching blog data:", error);
          alert("Error fetching blog data");
        } finally {
          setLoading(false); // Hide loader once fetching is done
        }
      }
    };
    fetchBlogData();
  }, [id]);
if(loading){
  return<Loader />
}
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const formData = new FormData();
      for (const key in data) {
        if (key === "picture" && data[key]) {
          formData.append(key, data[key]);
        } else {
          formData.append(key, data[key]);
        }
      }
  
      const method = initialData ? "PUT" : "POST";
      const url = initialData ? `/api/blogs?id=${id}` : "/api/blogs";
      const response = await fetch(url, {
        method,
        body: formData,
      });
  
      if (!response.ok) {
        // Handle non-OK response (e.g., 400 or 500 errors)
        const errorText = await response.text(); // Read plain text in case of an error
        console.error("Error submitting form:", errorText);
        alert("Error submitting form: " + errorText); // Show error to the user
        return;
      }
  
      // Handle successful response (parse JSON)
      let result;
      try {
        result = await response.json(); // Try parsing the JSON
      } catch (jsonError) {
        console.error("Error parsing JSON:", jsonError);
        alert("Error parsing response from the server.");
        return;
      }
  
      console.log("Form Data Submitted Successfully:", result);
      router.push("/blog"); // Redirect after successful submission
    } catch (error) {
      console.error("Error submitting form:", error);
      alert("An error occurred while submitting the form.");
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
