"use client";
import { useState } from "react";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";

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

const columns = [
  { header: "Title", accessor: "title" },
  { header: "Author", accessor: "author" },
  { header: "Date", accessor: "date" },
  { header: "Category", accessor: "category" },
];

const BlogPage = () => {
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/blog/${item.id}`);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button className="h-4 w-4">
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Blogs</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/blog/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Blog
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={data} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default BlogPage;
