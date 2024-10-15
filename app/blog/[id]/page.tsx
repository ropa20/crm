"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
const fields = [
  {
    label: "Title",
    value: "title",
  },
  {
    label: "Content",
    value: "content",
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
];
const data = [
  {
    id: 1,
    title: "Understanding React Hooks",
    content: "This blog explains the concept of React hooks and their usage.",
    author: "Jane Doe",
    date: "2024-10-01",
    picture: "https://example.com/image1.jpg",
    metaDesc: "A comprehensive guide to React Hooks.",
    category: "React",
    desc: "Explore the various hooks provided by React and how to use them effectively.",
  },
  {
    id: 2,
    title: "Getting Started with Next.js",
    content: "A beginner's guide to Next.js framework.",
    author: "John Smith",
    date: "2024-10-02",
    picture: "https://example.com/image2.jpg",
    metaDesc:
      "Learn how to build server-side rendered applications with Next.js.",
    category: "Next.js",
    desc: "This blog covers the basics of Next.js, including its features and setup.",
  },
  // Add more blog data here if necessary
];
const BlogViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/blog/add`);
  };
  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <View item={data[0]} fields={fields} handleEdit={handleEdit} />
    </div>
  );
};

export default BlogViewPage;
