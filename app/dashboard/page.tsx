"use client";
import React, { useEffect, useState } from "react";
import ListComponent from "../components/listComponent";
import CircularProgressBar from "../components/circularProgressBar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan, faHome } from "@fortawesome/free-solid-svg-icons";
interface IUserDetails {
  email: string;
  name: string;
}

const Dashboard = () => {
  // State
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]); // Replace `any` with the actual data type
  const dummyData = [
    { label: "Employees", value: "15" },
    { label: "Enqueries", value: "3" },
    { label: "Clients", value: "10" },
    { label: "Databases", value: "5" },
  ];
  const dummyData2 = [
    { label: "Total Employees", value: "15" },
    { label: "Total Enqueries", value: "3" },
    { label: "Total Clients", value: "10" },
  ];
  const dummyData3 = [
    { label: "Total Employees", value: "15" },
    { label: "Total Enqueries", value: "3" },
    { label: "Total Clients", value: "10" },
    { label: "Total Employees", value: "15" },
    // { label: "Total Enqueries", value: "3" },
    // { label: "Total Clients", value: "10" },
  ];
  useEffect(() => {
    dashboard();
  }, []);

  const dashboard = async () => {
    // setLoading(true);
    // try {
    //   // Replace with your actual API endpoint
    //   const response = await fetch("/api/dashboard-data");
    //   const fetchedData = await response.json();
    //   setData(fetchedData); // Assuming the API returns an array
    // } catch (error) {
    //   console.error("Error fetching dashboard data:", error);
    // } finally {
    //   setLoading(false);
    // }
  };

  return (
    <div className="container">
      <div className="flex items-center px-4 mt-5 text-2xl text-deepblue">
        Today’s achivements
      </div>
      <div className="">
        <ListComponent items={dummyData} />
      </div>
      <div className="flex items-center px-4 mt-5 text-2xl text-deepblue">
        Current status
      </div>
      <div className="flex px-4 w-full justify-start gap-5 mt-5">
        {dummyData2.map((item, index) => (
          <div
            key={index}
            className="flex items-center bg-white p-5 rounded-xl"
          >
            <div className="flex flex-col pr-5">
              <div className="text-lg text-gray-400">{item.label}</div>
              <div className="text-3xl">{item.value}</div>
            </div>
            <CircularProgressBar size={60} strokeWidth={5} percentage={75} />
          </div>
        ))}
      </div>
      <div className="flex items-center px-4 my-5 text-2xl text-deepblue">
        Overall info
      </div>
      <div className="flex flex-row justify-start gap-10">
        <div className="flex flex-col w-2/5">
          {dummyData2.map((item, index) => (
            <div
              key={index}
              className="flex items-center bg-white p-5 rounded-xl gap-10 mb-5 w-full justify-start"
            >
              <CircularProgressBar size={60} strokeWidth={5} percentage={75} />

              <div className="flex flex-col pr-5">
                <div className="text-lg text-gray-400">{item.label}</div>
                <div className="text-3xl">{item.value}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col w-2/5">
          {dummyData2.map((item, index) => (
            <div
              key={index}
              className="flex items-center bg-white p-5 rounded-xl gap-10 mb-5 w-full justify-start"
            >
              <CircularProgressBar size={60} strokeWidth={5} percentage={75} />

              <div className="flex flex-col pr-5">
                <div className="text-lg text-gray-400">{item.label}</div>
                <div className="text-3xl">{item.value}</div>
              </div>
              <div className="">
                <FontAwesomeIcon icon={faHome} className="text-deepblue" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
