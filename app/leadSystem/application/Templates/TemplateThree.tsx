"use client";
import Image from "next/image";
import React from "react";
import { FaEnvelope, FaGlobe, FaLinkedin, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";

interface Address {
  type?: string;
  line1?: string;
  line2?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

interface Education {
  degree: string;
  institution: string;
  startYear: string;
  endYear: string;
}

interface WorkExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface Project {
  title: string;
  description: string;
}

interface FormData {
  linkedin?: string;
  website?: string;
  firstName?: string;
  lastName?: string;
  about?: string;
  email?: string;
  phone?: string;
  profession?: string;
  address?: Address;
  avatar?: string | null;
  education?: Education[];
  workExperience?: WorkExperience[];
  skills?: string[];
  projects?: Project[];
}

interface TemplateThreeProps {
  formData: FormData;
  selectedColor: string;
}

export default function TemplateThree({ formData, selectedColor }: TemplateThreeProps) {
  if (!formData) {
    return <p className="text-center text-gray-500 mt-10">No data available for this CV.</p>;
  }

  return (
    <div className="flex w-full min-h-screen bg-white border border-gray-300">
      {/* LEFT SIDEBAR */}
      <div className="w-2/4 p-6 flex flex-col items-center" style={{ backgroundColor: "#FDC500" }}>
        {/* Avatar */}
        <div className="w-32 h-32 rounded-full bg-gray-300 flex items-center justify-center text-5xl overflow-hidden">
          {formData.avatar ? (
            <Image
              src={formData.avatar}
              alt="Profile"
              width={128}
              height={128}
              className="w-full h-full object-cover rounded-full"
              unoptimized
            />
          ) : (
            "👤"
          )}
        </div>

        {/* Profile/About */}
        {formData.about && (
          <div className="w-full mt-6">
            <h2
              className="font-bold text-lg border-b-2 border-black mb-2 pb-1"
              style={{ color: selectedColor }}
            >
              Profile
            </h2>
            <p className="text-sm">{formData.about}</p>
          </div>
        )}

        {/* Contact */}
        <div className="w-full mt-6 text-left text-sm space-y-2 break-words">
          <h2
            className="font-bold text-lg border-b-2 border-black mb-2 pb-1"
            style={{ color: selectedColor }}
          >
            Contact
          </h2>
          {formData.address && (
            <p className="flex items-center gap-2">
              <FaMapMarkerAlt />
              {formData.address.city}, {formData.address.country}
            </p>
          )}
          {formData.phone && (
            <p className="flex items-center gap-2">
              <FaPhoneAlt />
              <a href={`tel:${formData.phone}`} className="hover:underline">
                {formData.phone}
              </a>
            </p>
          )}
          {formData.website && (
            <p className="flex items-center gap-2">
              <FaGlobe />
              <a
                href={`https://${formData.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {formData.website}
              </a>
            </p>
          )}
          {formData.linkedin && (
            <p className="flex items-center gap-2">
              <FaLinkedin />
              <a
                href={formData.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline break-all"
              >
                {formData.linkedin}
              </a>
            </p>
          )}
          {formData.email && (
            <p className="flex items-center gap-2">
              <FaEnvelope />
              <a href={`mailto:${formData.email}`} className="hover:underline break-all">
                {formData.email}
              </a>
            </p>
          )}
        </div>

        {/* Skills */}
        {formData.skills && formData.skills.length > 0 && (
          <div className="w-full mt-6 mb-6">
            <h2
              className="font-bold text-lg border-b-2 border-black mb-2 pb-1"
              style={{ color: selectedColor }}
            >
              Skills
            </h2>
            <ul className="list-disc list-inside text-sm space-y-1">
              {formData.skills.map((skill, idx) => (
                <li key={idx}>{skill}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* RIGHT MAIN CONTENT */}
      <div className="w-2/3 flex flex-col">
        {/* Header */}
        <div className="p-6" style={{ backgroundColor: selectedColor }}>
          <h1 className="text-3xl font-bold uppercase text-white">
            {formData.firstName || "First"} {formData.lastName || "Last"}
          </h1>
          {formData.profession && <p className="text-white">{formData.profession}</p>}
        </div>

        {/* Sections */}
        <div className="p-8 space-y-8">
          {/* Work Experience */}
          {formData.workExperience && formData.workExperience.length > 0 && (
            <div>
              <h2
                className="text-lg font-bold uppercase border-b-2 border-black mb-4 pb-1"
                style={{ color: selectedColor }}
              >
                Experience
              </h2>
              {formData.workExperience.map((work, idx) => (
                <div key={idx} className="mb-4">
                  <p className="font-semibold text-gray-900">{work.position}</p>
                  <p className="text-sm text-gray-900">{work.company}</p>
                  <p className="text-xs text-gray-500 mb-2">
                    {work.startDate} – {work.endDate}
                  </p>
                  {work.description && (
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      {work.description
                        .split("•")
                        .filter((d) => d.trim())
                        .map((point, i) => (
                          <li key={i}>{point.trim()}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Education */}
          {formData.education && formData.education.length > 0 && (
            <div>
              <h2
                className="text-lg font-bold uppercase border-b-2 border-black mb-4 pb-1"
                style={{ color: selectedColor }}
              >
                Education
              </h2>
              {formData.education.map((edu, idx) => (
                <div key={idx} className="mb-4">
                  <p className="font-semibold text-gray-900 text-sm">{edu.degree}</p>
                  <p className="text-sm text-gray-700">{edu.institution}</p>
                  <p className="text-xs text-gray-500">
                    {edu.startYear} – {edu.endYear}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Projects */}
          {formData.projects && formData.projects.length > 0 && (
            <div>
              <h2
                className="text-lg font-bold uppercase border-b-2 border-black mb-4 pb-1"
                style={{ color: selectedColor }}
              >
                Projects
              </h2>
              {formData.projects.map((proj, idx) => (
                <div key={idx} className="mb-4">
                  <p className="font-semibold text-gray-900 text-sm mb-1">{proj.title}</p>
                  {proj.description && (
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      {proj.description
                        .split("•")
                        .filter((d) => d.trim())
                        .map((point, i) => (
                          <li key={i}>{point.trim()}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
