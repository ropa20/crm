import React from "react";
import Link from "next/link";
const VisitPage = () => {
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Visit Enqueries</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/contact/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl" // Tailwind for styling
          >
            + Add Visits
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VisitPage;
