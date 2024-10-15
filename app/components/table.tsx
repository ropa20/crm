"use client";
import React from "react";

// Define the type for the item data structure
interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor: string; // Key of the data item
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode; // To allow custom action buttons
}

const Table: React.FC<TableProps> = ({ data, columns, actions }) => {
  return (
    <div className="mx-auto p-4">
      <table className="min-w-full bg-white border-collapse">
        <thead>
          <tr className="text-left border-b text-deepblue">
            {columns.map((col) => (
              <th key={col.accessor} className="py-2 px-4">
                {col.header}
              </th>
            ))}
            {actions && <th className="py-2 px-4">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.id} className="border-b">
              {columns.map((col) => (
                <td key={col.accessor} className="py-2 px-4">
                  {item[col.accessor]}
                </td>
              ))}
              {actions && (
                <td className="py-2 px-4 flex space-x-4">{actions(item)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
