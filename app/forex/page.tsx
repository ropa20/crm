"use client";
import Table from "../components/table";
import Link from "next/link";

const ForexPage = () => {
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Forex</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/contact/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl" // Tailwind for styling
          >
            + Add Forex
          </Link>
        </div>
      </div>
      <div className="my-20 px-4">
        <Table />
      </div>
    </div>
  );
};

export default ForexPage;
