import React from "react";
import CircularProgressBar from "./circularProgressBar";

interface IItem {
  label: string;
  value: string;
}

const ListComponent: React.FC<{ items: IItem[] }> = ({ items }) => {
  return (
    <div className="flex items-center w-full gap-5 justify-between mx-5 bg-white p-5 my-10 rounded-lg">
      {items.map((item, index) => (
        <div key={index} className="list_item">
          <div className="text-3xl">{item.value}</div>
          <div className="text-lg text-gray-400">{item.label}</div>
        </div>
      ))}
      <CircularProgressBar size={80} strokeWidth={10} percentage={75} />
    </div>
  );
};
export default ListComponent;
