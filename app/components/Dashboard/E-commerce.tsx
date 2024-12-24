"use client";
import dynamic from "next/dynamic";
import React from "react";
import ChartOne from "../Charts/ChartOne";
import ChartTwo from "../Charts/ChartTwo";

const MapOne = dynamic(() => import("../Maps/MapOne"), {
  ssr: false,
});

const ChartThree = dynamic(() => import("../Charts/ChartThree"), {
  ssr: false,
});

const ECommerce: React.FC = () => {
  return (
    <>
      {/* <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-7.5 2xl:gap-7.5"> */}
      <div className="container grid grid-cols-1 md:grid-cols-2 gap-4 p-4 w-[80vw]">
        <div className="border p-2 bg-gradient-to-r from-blue-900 to-deepblue">
          <ChartOne />
        </div>
       {/*  <div className="border p-2 bg-gradient-to-r from-blue-900 to-deepblue">
          <ChartTwo />
        </div> */}
       {/*  <div className="border p-2 bg-gradient-to-r from-blue-900 to-deepblue">
          <ChartThree />
        </div> */}
        <div className="border p-2 bg-gradient-to-r from-blue-900 to-deepblue">
          <MapOne />
        </div>
      </div>
      {/* <ChatCard /> */}
      {/* </div> */}
    </>
  );
};

export default ECommerce;
