"use client";
import React, { useState, useEffect, useRef } from "react";

interface Option {
  label: string;
  value: string;
}

interface SearchableSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = "Select...",
  className = "",
}) => {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const handleClickOutside = (e: MouseEvent) => {
    if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={`relative w-full ${className}`} ref={wrapperRef}>
      <input
        type="text"
        className="w-full border border-gray-300 rounded-lg px-2 py-1 mt-1 text-xs md:text-sm focus:ring focus:ring-deepblue focus:outline-none"
        placeholder={placeholder}
        value={
          isOpen || !value
            ? search
            : options.find((opt) => opt.value === value)?.label || ""
        }
        onChange={(e) => {
          setSearch(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
      />
      {isOpen && (
        <ul className="absolute z-10 w-full bg-white shadow-md mt-1 max-h-48 overflow-y-auto rounded-md border border-gray-200 text-sm">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <li
                key={option.value}
                className="px-3 py-2 hover:bg-deepblue hover:text-white cursor-pointer text-xs md:text-sm"
                onClick={() => {
                  onChange(option.value);
                  setSearch("");
                  setIsOpen(false);
                }}
              >
                {option.label}
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-gray-500 text-xs md:text-sm">No results found</li>
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
