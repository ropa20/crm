"use client";
import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import View from "./view"; // Import the new Details component

// Define the type for the item data structure
interface Item {
  id: number;
  name: string;
  mobile: string;
  email: string;
  office: string;
  time: string;
  action: string;
}

// Define the props for the Table component
interface TableProps {
  handleView: (item: Item) => void; // Function to handle the view button click
  data: Item[]; // Array of data to display in the table
}

const Table: React.FC<TableProps> = ({ handleView, data }) => {
  const [items] = useState<Item[]>(data);

  return (
    <div className="mx-auto p-4">
      <table className="min-w-full bg-white border-collapse">
        <thead>
          <tr className="text-left border-b text-deepblue">
            <th className="py-2 px-4">Name</th>
            <th className="py-2 px-4">Mobile</th>
            <th className="py-2 px-4">Email</th>
            <th className="py-2 px-4">Office</th>
            <th className="py-2 px-4">Time</th>
            <th className="py-2 px-4">Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b">
              <td className="py-2 px-4">{item.name}</td>
              <td className="py-2 px-4">{item.mobile}</td>
              <td className="py-2 px-4">{item.email}</td>
              <td className="py-2 px-4">{item.office}</td>
              <td className="py-2 px-4">{item.time}</td>
              <td className="py-2 px-4 flex space-x-4">
                <button className="h-5 w-5" onClick={() => handleView(item)}>
                  <FontAwesomeIcon icon={faEye} />
                </button>
                <button className="h-4 w-4">
                  <FontAwesomeIcon icon={faTrashCan} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
