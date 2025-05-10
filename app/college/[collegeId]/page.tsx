"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "@/app/components/table";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "@/app/components/deletemodel";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
const columns = [
  { header: "Course Name", accessor: "name", type: "text" },
  {
    header: "Duration",
    accessor: "eligibdurationility",
    type: "text",
  },
];

const CollegePage = () => {
  const router = useRouter();
  const params = useParams();
  const { permissions } = usePermissions();

  const { collegeId } = params;
  const [course, setCourse] = useState<any[]>([]);
  const [originalCourses, setOriginalCourses] = useState<any[]>([]); // To store the original list of courses
  const [college, setCollege] = useState<any>();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);

  const fetchCollege = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/api/college?id=${collegeId}`);
      const courses = response?.data?.colleges?.[0]?.courses || [];
      const coursesWithStreamCount = courses?.map((course: any) => ({
        ...course,
        streamCount: course.subcourses?.length || 0,
      }));
      setCourse(coursesWithStreamCount);
      setOriginalCourses(courses); // Save the original list
      setCollege(response?.data?.colleges?.[0] || "College Details");
    } catch (err) {
      setError("Failed to load college data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (collegeId) {
      fetchCollege();
    }
  }, [collegeId]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query === "") {
      setCourse(originalCourses); // Reset to the original list
    } else {
      const filteredCourses = originalCourses.filter((item) =>
        item.name.toLowerCase().includes(query.toLowerCase())
      );
      setCourse(filteredCourses);
    }
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await apiClient.delete(`/api/college/${collegeId}/course?id=${collegeId}`, {
          headers: { "Content-Type": "application/json" },
          data: { courseId: selectedItem?.courseId },
        });
        setCourse((prevCourses: any[]) =>
          prevCourses.filter((c) => c.courseId !== selectedItem?.courseId)
        );
        setOriginalCourses((prevCourses: any[]) =>
          prevCourses.filter((c) => c.courseId !== selectedItem?.courseId)
        ); // Update originalCourses as well
        setShowModal(false);
      } catch (error) {
        console.error("Failed to delete course:", error);
        setError("Failed to delete course. Please try again later.");
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const handleView = (item: any) => {
    router.push(`/college/${collegeId}/${item.courseId}`);
  };

  const handleAddCourse = () => {
    if(college?.country === "INDIA")
      router.push(`/college/${collegeId}/addCourse`);
    else if(college?.country !== "INDIA")
      router.push(`/college/${collegeId}/addAbroadCourse`);
  };

  const handleEditCourse = (item: any) => {
    console.log(item);
    
    if(college?.country === "INDIA")
      router.push(`/college/${collegeId}/addCourse?courseId=${item.courseId}`);
    else if(college?.country !== "INDIA") 
      router.push(`/college/${collegeId}/addAbroadCourse?courseId=${item.courseId}`);
  };

  const renderActions = (item: any) => (
    <>
      {item?.stream=== "REQUIRED" &&<button className="underline hover:text-bloodred" onClick={() => handleView(item)}>
        {item?.subcourses?.length} Streams
      </button>}
      {checkButtonVisibility(permissions, "college", "edit") && (<button className="h-5 w-5 hover:text-bloodred" onClick={() => handleEditCourse(item)}>
        <FontAwesomeIcon icon={faEdit} />
      </button>)}
      {checkButtonVisibility(permissions, "college", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.push(`/college`)}
      >
        Back
      </button>
      <div className="flex items-center justify-between mt-6">
        <h1 className="lg:text-lg font-bold text-deepblue">{college?.name}</h1>
        {checkButtonVisibility(permissions, "college", "add") && (
          <button
          className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen text-white px-4 py-2 rounded-lg"
          onClick={handleAddCourse}
        >
          + Add Course
        </button>)}
      </div>
      <div className="my-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by course"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>
      <div className="my-6">
        {error && <div className="text-red-500">{error}</div>}
        <Table
          data={course}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
        />
      </div>
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default CollegePage;
