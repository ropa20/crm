import * as yup from "yup";
/* export const test = yup.object({
  name: yup.string().required("Please enter name"),
}); */

export const contacts = yup.object({
  name: yup
    .string()
    .required("Please enter name")
    .matches(/^[aA-zZ\s]+$/, "Only alphabets are allowed for this field "),
  email: yup.string().email("Please enter a valid email").required("Email is required"),
  phoneNumber: yup
    .string()
    .matches(/^[0-9]+$/, "Only numbers are allowed for this field")
    .required("Please enter a mobile number"),
  action: yup.string().required("Please select an action"),
  course: yup.string().required("please select course"),
  date: yup.date().required("Please select a date").min(new Date(), "The date cannot be in the past"),
  startDate: yup.date().required("Please select a start date").max(new Date(), "Start date cannot be in the future"),
  endDate: yup.date().required("Please select an end date").min(yup.ref('startDate'), "End date cannot be earlier than start date"),
  time: yup.string().oneOf(
      [
        "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM",
        "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM",
      ],
      "Please select a valid time slot"
    )
    .required("Please select a time slot"),
    address: yup.string().oneOf(["BIHAR", "DEHRADUN", "GUJARAT"], "Please select a valid address").required("Please select an address"),
    title: yup.string().required("Please enter the blog title"),
    picture: yup.mixed().test("fileRequired", "Please upload a picture", (value) => {
      return value && value.length > 0;
    })
    .test("fileType", "Unsupported file format. Upload JPG or PNG", (value) => {
        return value && ["image/jpeg", "image/png"].includes(value[0]?.type);
      })
      .test("fileSize", "File size is too large, max size is 2MB", (value) => {
        return value && value[0]?.size <= 2 * 1024 * 1024;
      })
      .required("Picture is required"),
    metaDesc: yup.string().required("Please provide a meta description for SEO"),
    category: yup.string().oneOf(
      ["Test Prep & Visa", "Latest News", "Admission", "Loan & Scholarships"],
      "Please select a valid category"
    )
    .required("Please select a category"),
    desc: yup.string().required("Please provide a brief description or excerpt"),
    content: yup.string().required("Please provide the blog content"),
    author: yup.string().required("Please enter the author's name"),
});
