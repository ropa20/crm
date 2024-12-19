"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";

type Course = {
  courseId: string;
  name: string;
  eligibility: string;
  applicationDate: string;
  courses: SubCourse[];
};

type SubCourse = {
  subCourseId: string;
  name: string;
  fee: string;
};

type College = {
  _id: string;
  name: string;
  country: string;
  state: string;
  district: string;
  createdAt: string;
  courses: Course[];
};

const CollegeTable = () => {
  const params = useParams();
  const { collegeId } = params;
  const router = useRouter();
  const [college, setCollege] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const response = await fetch(`/api/college?id=${collegeId}`);
        const data = await response.json();
        setCollege(data);
      } catch (error) {
        console.error("Error fetching colleges:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchColleges();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg font-medium text-gray-600">Loading colleges...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex flex-col gap-6">
          <div
            key={college._id}
            className="border rounded-lg p-4 shadow-sm bg-white space-y-4"
          >
            {/* College Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Image
                src="/university.png" // Replace with actual logo path
                alt={`${college.name} Logo`}
                width={200}
                height={200}
                className=""
              />
              <div>
                <h2 className="text-lg font-semibold text-gray-800">{college.name}</h2>
                <p className="text-sm text-gray-500">
                  {college.country}
                </p>
                <p className="text-sm text-gray-500">
                {college.state && college.state + "," } {college.district && college.district}
                </p>
              </div>
            </div>

            {/* Courses Section */}
            <div className="space-y-4">
              {college?.courses?.map((course:any) => (
                <div key={course.courseId} className="border-t pt-4 space-y-2">
                  <div className="text-m">
                    <span className="font-medium text-gray-800">{course.name}</span>{" "}
                    <span className="text-gray-600">- {course.eligibility}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Application Date:{" "}
                    {new Date(course.applicationDate).toLocaleDateString()}
                  </div>

                  {/* Sub-Courses */}
                  {course?.subcourses?.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-semibold text-gray-800">Streams :</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
                        {course?.subcourses.map((subCourse:any) => (
                          <div
                            key={subCourse.subCourseId}
                            className="p-2 border text-white bg-gradient-to-r from-green-500 to-green-700 rounded-lg"
                          >
                            <p className="text-sm font-medium">
                              {subCourse.name}
                            </p>
                            <p className="text-sm">Fee: ₹{subCourse.fee}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
      </div>
    </div>
  );
};

export default CollegeTable;
