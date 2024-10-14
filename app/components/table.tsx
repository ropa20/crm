"use client";
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrash } from "@fortawesome/free-solid-svg-icons";

const TableComponent = () => {
  // Sample data for tables
  const [simpleTableData, setSimpleTableData] = useState([
    { city: "New York", totalOrders: 120 },
    { city: "Los Angeles", totalOrders: 85 },
    { city: "Chicago", totalOrders: 90 },
  ]);

  const [paginatedTableData, setPaginatedTableData] = useState([
    {
      name: "John Doe",
      role: "Admin",
      created: "2023-05-01",
      picture: "https://randomuser.me/api/portraits/men/1.jpg",
      status: "Active",
      statusColor: "green",
    },
    {
      name: "Jane Smith",
      role: "User",
      created: "2023-04-12",
      picture: "https://randomuser.me/api/portraits/women/1.jpg",
      status: "Inactive",
      statusColor: "red",
    },
    {
      name: "David Warner",
      role: "Editor",
      created: "2023-03-19",
      picture: "https://randomuser.me/api/portraits/men/2.jpg",
      status: "Active",
      statusColor: "green",
    },
  ]);

  const [wideTableData, setWideTableData] = useState([
    {
      name: "John Doe",
      email: "john@example.com",
      title: "Project Manager",
      title2: "Tech Lead",
      status: "Active",
      role: "Manager",
    },
    {
      name: "Jane Smith",
      email: "jane@example.com",
      title: "Designer",
      title2: "UX/UI",
      status: "Inactive",
      role: "Designer",
    },
    {
      name: "David Warner",
      email: "david@example.com",
      title: "Developer",
      title2: "Frontend",
      status: "Active",
      role: "Developer",
    },
  ]);

  return (
    <div>
      {/* Table with Pagination */}
      <div className="mt-2">
        <div className="mt-6">
          {/* Paginated table */}
          <div className="px-4 py-4 -mx-4 overflow-x-auto sm:-mx-8 sm:px-8">
            <div className="inline-block min-w-full overflow-hidden rounded-lg shadow">
              <table className="min-w-full leading-normal">
                <thead>
                  <tr>
                    <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">
                      User
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">
                      Role
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">
                      Created at
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">
                      Status
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold tracking-wider text-left text-gray-600 uppercase bg-gray-100 border-b-2 border-gray-200">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTableData.map((user, index) => (
                    <tr key={index}>
                      <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 w-10 h-10">
                            <img
                              className="w-full h-full rounded-full"
                              src={user.picture}
                              alt="profile"
                            />
                          </div>
                          <div className="ml-3">
                            <p className="text-gray-900 whitespace-nowrap">
                              {user.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                        {user.role}
                      </td>
                      <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                        {user.created}
                      </td>
                      <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                        <span
                          className={`relative inline-block px-3 py-1 font-semibold leading-tight text-${user.statusColor}-900`}
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute inset-0 bg-${user.statusColor}-200 opacity-50 rounded-full`}
                          ></span>
                          <span className="relative">{user.status}</span>
                        </span>
                      </td>
                      <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                        <FontAwesomeIcon icon={faEye} />
                        <FontAwesomeIcon icon={faTrash} className="pr-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex justify-between mt-4">
            <button className="px-3 py-1 text-sm text-gray-600 bg-gray-200 rounded-l-md hover:bg-gray-300">
              Previous
            </button>
            <button className="px-3 py-1 text-sm text-gray-600 bg-gray-200 rounded-r-md hover:bg-gray-300">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableComponent;
