"use client";
import Image from "next/image";
import { ReactElement, JSXElementConstructor, ReactNode, ReactPortal, AwaitedReactNode, Key } from "react";
import { FaEnvelope, FaGlobe, FaLinkedin, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";

export default function TemplateOne({ formData, selectedColor }: any) {
  return (
    <div className="max-w-4xl min-h-screen  bg-white shadow-lg rounded-lg overflow-hidden flex border">
      {/* Left Column */}
      <div
        className="w-2/4 bg-gray-900 text-white p-6 flex flex-col items-center"
        
      >
        {/* Avatar */}
        <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white mb-6">
          {formData.avatar ? (
            <Image
              src={formData.avatar}
              alt="Profile"
              width={112}
              height={112}
              className="w-full h-full object-cover rounded-full"
              unoptimized
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl bg-gray-700">
              👤
            </div>
          )}
        </div>

        {/* Contact */}
           <div className="w-full text-left text-sm space-y-2 break-words">
            <h2
              className="text-lg font-bold text-white px-4 py-2 mb-4 uppercase"
             style={{ backgroundColor: selectedColor || "#ADD8E6" }}
            >
              Contacts
            </h2>
          {/* Address */}
          <p className="flex items-center gap-2">
            <FaMapMarkerAlt className="text-white" />
            {formData.address?.city}, {formData.address?.country}
          </p>
        
          {/* Phone */}
          <p className="flex items-center gap-2">
            <FaPhoneAlt className="text-white" />
            <a href={`tel:${formData.phone}`} className="text-white hover:underline">
              {formData.phone}
            </a>
          </p>
        
          {/* Website */}
          <p className="flex items-center gap-2">
            <FaGlobe className="text-white" />
            <a
              href={`https://${formData.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:underline"
            >
              {formData.website}
            </a>
          </p>
        
          {/* LinkedIn */}
          <p className="flex items-center gap-2">
            <FaLinkedin className="text-white" />
            <a
              href={formData.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:underline break-all"
            >
              {formData.linkedin}
            </a>
          </p>
        
          {/* Email */}
          <p className="flex items-center gap-2">
            <FaEnvelope className="text-white" />
            <a
              href={`mailto:${formData.email}`}
              className="text-white hover:underline break-all"
            >
              {formData.email}
            </a>
          </p>
                </div>
        {/* Skills */}
        {formData.skills?.length > 0 && (
          <div className="mt-8 w-full text-left">
            <h2
              className="text-lg font-bold text-white px-4 py-2 mb-4 uppercase"
             style={{ backgroundColor: selectedColor || "#ADD8E6" }}
            >
              Skills
            </h2>
           
            <ul className="mt-3 text-sm space-y-2 text-gray-100 list-disc list-inside">
              {formData.skills.map((skill: string, idx: number) => (
                <li key={idx}>{skill}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div className="w-2/3 bg-white p-8">
        {/* Name + Profession */}
        <h1 className="text-3xl font-extrabold text-gray-900 uppercase tracking-wide">
          {formData.firstName || "First"}{" "}
          <span className="text-sky-700">
            {formData.lastName || "Last"}
          </span>
        </h1>
       {/* About / Summary */}
        {formData.about && (
          <p className="text-sm text-gray-700 mb-8 leading-relaxed">
            {formData.about}
          </p>
        )}

        {/* Work Experience */}
        {formData.workExperience?.length > 0 && (
          <div className="mb-8">
            <h2
              className="text-lg font-bold text-white px-4 py-2 mb-4 uppercase"
            style={{ backgroundColor: selectedColor || "#B0E0E6" }}
            >
              Work Experience
            </h2>
           {formData.workExperience.map((work: { position: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; company: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; startDate: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; endDate: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; description: string; }, idx: Key | null | undefined) => (
      <div key={idx} className="mb-4">
        {/* Position */}
        <p className="font-semibold text-gray-900">{work.position}</p>

        {/* Company */}
        <p className="text-semibold text-gray-900">{work.company}</p>

        {/* Dates */}
        <p className="text-sm text-gray-500 mb-2">
          {work.startDate} – {work.endDate}
        </p>

        {/* Description as bullet points */}
        <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
          {work.description
            ?.split("•")
            .filter((item) => item.trim() !== "")
            .map((point, i) => (
              <li key={i}>{point.trim()}</li>
            ))}
        </ul>
      </div>
    ))}
          </div>
        )}

        {/* Education */}
        {formData.education?.length > 0 && (
          <div>
            <h2
              className="text-lg font-bold text-white px-4 py-2 mb-4 uppercase"
             style={{ backgroundColor: selectedColor || "#ADD8E6" }}
            >
              Education
            </h2>
             {formData.education.map((edu: { degree: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; institution: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; startYear: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; endYear: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined; }, idx: Key | null | undefined) => (
      <div key={idx} className="mb-4">
        {/* Degree */}
        <p className="font-semibold text-gray-900 text-md">{edu.degree}</p>

        {/* Institution */}
        <p className="text-sm text-gray-700">{edu.institution}</p>

        {/* Dates */}
        <p className="text-sm text-gray-500">
          {edu.startYear} – {edu.endYear}
        </p>
      </div>
    ))}
          </div>
        )}

         {/* Projects */}
        {/* Projects */}
{Array.isArray(formData?.projects) && formData.projects.length > 0 && (
  <div>
    <h2
      className="text-lg font-bold text-white px-4 py-2 mb-4 uppercase"
      style={{ backgroundColor: selectedColor || "#00B7EB" }}
    >
      Projects
    </h2>
    {formData.projects.map(
      (
        proj: {
          title: string;
          description?: string | { toString: () => string };
        },
        idx: React.Key
      ) => (
        <div key={idx} className="mb-3">
          {/* Project Title */}
          <p className="font-semibold text-sm text-gray-900">{proj.title}</p>

          {/* Description as bullet points */}
          {proj.description && (
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
              {proj.description
                .toString()
                .split("•")
                .filter((item: string) => item.trim() !== "")
                .map((point: string, i: React.Key) => (
                  <li key={i}>{point.trim()}</li>
                ))}
            </ul>
          )}
        </div>
      )
    )}
  </div>
)}


      </div>
    </div>
  );
}