import Link from "next/link";
import React from "react";

const CounsellingPage = () => {
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue w-full">Counselling forms</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/counselling/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Student
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CounsellingPage;
