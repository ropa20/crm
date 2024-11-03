import * as yup from "yup";
/* export const test = yup.object({
  name: yup.string().required("Please enter name"),
}); */

export const contacts = yup.object({
  name: yup
    .string()
    .required("Please enter name")
    .matches(/^[aA-zZ\s]+$/, "Only alphabets are allowed for this field "),
  email: yup
    .string()
    .email("Please enter a valid email")
    .required("Email is required"),
  phoneNumber: yup
    .string()
    .matches(/^[0-9]+$/, "Only numbers are allowed for this field")
    .required("Please enter a mobile number"),
  action: yup.string().required("Please select an action"),
  course: yup.string().required("please select course"),
  date: yup
    .date()
    .required("Please select a date")
    .min(new Date(), "The date cannot be in the past"),
  startDate: yup
    .date()
    .required("Please select a start date")
    .max(new Date(), "Start date cannot be in the future"),
  endDate: yup
    .date()
    .required("Please select an end date")
    .min(yup.ref("startDate"), "End date cannot be earlier than start date"),
  time: yup
    .string()
    .oneOf(
      [
        "10:00 AM",
        "11:00 AM",
        "12:00 PM",
        "1:00 PM",
        "2:00 PM",
        "3:00 PM",
        "4:00 PM",
        "5:00 PM",
        "6:00 PM",
      ],
      "Please select a valid time slot"
    )
    .required("Please select a time slot"),
  address: yup
    .string()
    .oneOf(["BIHAR", "DEHRADUN", "GUJARAT"], "Please select a valid address")
    .required("Please select an address"),
  title: yup.string().required("Please enter the blog title"),
  picture: yup.string().required("Please upload a picture"),
  metaDesc: yup.string().required("Please provide a meta description for SEO"),
  category: yup
    .string()
    .oneOf(
      ["Test Prep & Visa", "Latest News", "Admission", "Loan & Scholarships"],
      "Please select a valid category"
    )
    .required("Please select a category"),
  desc: yup.string().required("Please provide a brief description or excerpt"),
  content: yup.string().required("Please provide the blog content"),
  author: yup.string().required("Please enter the author's name"),
  jobRole: yup.string().required("Job Role is required"),
  ctc: yup.number().typeError("CTC must be a number").required("CTC is required"),
  pan: yup.string().matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN Card Number").required("PAN Card Number is required"),
  aadhar: yup.string().matches(/^[2-9]{1}[0-9]{11}$/, "Invalid Aadhar Card Number").required("Aadhar Card Number is required"),  
  address: yup.string().required("Address is required"),
  gender: yup.string().oneOf(["male", "female", "other"], "Please select a valid gender").required("Gender is required"),
  status: yup.string().oneOf(["ACTIVE", "INACTIVE"], "Please select a valid status").required("Status is required"),  
  doj: yup.date().required("Joining Date is required"),  
  lwd: yup.date()
  .nullable()
  .when("status", {
    is: "INACTIVE",
    then: yup.date().required("Last Working Date is required when status is inactive"),
  }),
  username: yup.string().required("Username is required"),
  password: yup.string().min(8, "Password must be at least 8 characters long").required("Password is required"), 
  role: yup.string().oneOf(["ADMIN", "EMPLOYEE"], "Please select a valid role").required("Role is required"),
  profilePic: yup.mixed()
    .test("fileType", "Only PDF, JPG, or PNG files are allowed", (value) => {
      if (!value) return false;
      const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
      return allowedTypes.includes(value.type);
    }).test("fileSize", "File size must be less than 1 MB", (value) => {
      return value && value.size <= 1048576; // 1 MB
    })
    .required("Profile picture is required"),
  
    bankName: yup.string().required("Bank Account Name is required"),
    bankAccountNumber: yup.string().matches(/^\d+$/, "Bank Account Number must be numeric").required("Bank Account Number is required"),
    
    ifscCode: yup.string().matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC Code").required("IFSC Code is required"),
  
  
  });
