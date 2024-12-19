import { NextResponse } from "next/server";

// City data
const cities = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati", "Others"],
  "Arunachal Pradesh": ["Itanagar", "Tawang", "Ziro", "Pasighat", "Others"],
  "Assam": ["Guwahati", "Dibrugarh", "Silchar", "Tezpur", "Others"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Others"],
  "Chhattisgarh": ["Raipur", "Bilaspur", "Bhilai", "Korba", "Others"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa", "Others"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Others"],
  "Haryana": ["Gurgaon", "Faridabad", "Panipat", "Ambala", "Others"],
  "Himachal Pradesh": ["Shimla", "Manali", "Dharamshala", "Solan", "Others"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro Steel City", "Others"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi-Dharwad", "Others"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Others"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Others"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Others"],
  "Manipur": ["Imphal", "Churachandpur", "Bishnupur", "Thoubal", "Others"],
  "Meghalaya": ["Shillong", "Tura", "Nongstoin", "Cherrapunji", "Others"],
  "Mizoram": ["Aizawl", "Lunglei", "Champhai", "Serchhip", "Others"],
  "Nagaland": ["Kohima", "Dimapur", "Mokokchung", "Tuensang", "Others"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Puri", "Others"],
  "Punjab": ["Chandigarh", "Ludhiana", "Amritsar", "Jalandhar", "Others"],
  "Rajasthan": ["Jaipur", "Udaipur", "Jodhpur", "Ajmer", "Others"],
  "Sikkim": ["Gangtok", "Namchi", "Gyalshing", "Mangan", "Others"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Others"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Others"],
  "Tripura": ["Agartala", "Udaipur", "Kailashahar", "Dharmanagar", "Others"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Varanasi", "Agra", "Others"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Nainital", "Rishikesh", "Others"],
  "West Bengal": ["Kolkata", "Darjeeling", "Siliguri", "Howrah", "Others"],
  "Andaman and Nicobar Islands": ["Port Blair", "Havelock Island", "Neil Island", "Diglipur", "Others"],
  "Chandigarh": ["Chandigarh", "Others"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Silvassa", "Daman", "Diu", "Others"],
  "Lakshadweep": ["Kavaratti", "Agatti", "Minicoy", "Amini", "Others"],
  "Delhi": ["Delhi", "Others"],
  "Puducherry": ["Puducherry", "Karaikal", "Yanam", "Mahe", "Others"],
};

// GET - Fetch cities by state
export async function GET(req:any) {
  try {
    // Extract state name from query parameters
    const url = new URL(req.url);
    const state = url.searchParams.get("state");

    if (!state) {
      return NextResponse.json(
        { error: "State parameter is required" },
        { status: 400 }
      );
    }

    // Check if the state exists in the data
    //@ts-ignore
    if (!cities[state]) {
      return NextResponse.json(
        { error: `No cities found for state: ${state}` },
        { status: 404 }
      );
    }

    // Return cities for the given state
    //@ts-ignore
    return NextResponse.json({ state, cities: cities[state] });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
