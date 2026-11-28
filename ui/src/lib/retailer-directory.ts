import type { City, Retailer, RetailerStatus, RetailerType } from "@/lib/data";

type ExtraRow = [
  shopName: string,
  owner: string,
  address: string,
  city: City,
  pincode: string,
  type: RetailerType,
  status: RetailerStatus,
  joinedOn: string,
  rejectReason?: string,
];

const extraRows: ExtraRow[] = [
  ["Joshi Kirana Store", "Ramesh Joshi", "12, Chhappan Dukan", "Indore", "452001", "General store", "APPROVED", "2026-08-03"],
  ["New Market Book House", "Sandeep Shukla", "18, New Market", "Bhopal", "462003", "Books", "APPROVED", "2026-08-04"],
  ["Civic Centre Book Depot", "Srinivas Tiwari", "4, Civic Centre", "Jabalpur", "482001", "Books", "APPROVED", "2026-08-05"],
  ["MP Nagar Kids World", "Ashwini Verma", "42, MP Nagar Zone 1", "Bhopal", "462011", "Toys & gifts", "APPROVED", "2026-08-06"],
  ["Palasia Book Centre", "Deepak Tiwari", "44, New Palasia", "Indore", "452001", "Books", "APPROVED", "2026-08-08"],
  ["Wright Town Stationery", "Lakshmi Patel", "8, Wright Town", "Jabalpur", "482002", "Stationery", "APPROVED", "2026-08-09"],
  ["10 Number Super Mart", "Nitin Deshmukh", "7, 10 Number Market", "Bhopal", "462016", "Supermarket", "APPROVED", "2026-08-11"],
  ["Bhawarkua Gift House", "Kavita Saxena", "8, Bhawarkua Main", "Indore", "452010", "Gift shop", "APPROVED", "2026-08-12"],
  ["Gorakhpur Toys", "Anitha Yadav", "27, Gorakhpur", "Jabalpur", "482001", "Toys & gifts", "APPROVED", "2026-08-14"],
  ["TT Nagar Stationery Mart", "Joseph D'Souza", "15, TT Nagar", "Bhopal", "462003", "Stationery", "APPROVED", "2026-08-16"],
  ["Sudama Super Bazaar", "Rajesh Yadav", "19, Sudama Nagar", "Indore", "452009", "Supermarket", "APPROVED", "2026-08-18"],
  ["Civil Lines Super Mart", "Karthik Goyal", "12, Civil Lines", "Jabalpur", "482001", "Supermarket", "APPROVED", "2026-08-19"],
  ["Arera Colony Gift Studio", "Priyanka Joshi", "6, Arera Colony E-3", "Bhopal", "462016", "Gift shop", "APPROVED", "2026-08-21"],
  ["Treasure Island Toys", "Pooja Khandelwal", "3, Treasure Island Mall", "Indore", "452001", "Toys & gifts", "APPROVED", "2026-08-22"],
  ["Napier Town Gift Gallery", "Divya Nair", "16, Napier Town", "Jabalpur", "482001", "Gift shop", "APPROVED", "2026-08-24"],
  ["Kolar Road Kirana", "Mahesh Pawar", "31, Kolar Road", "Bhopal", "462042", "General store", "APPROVED", "2026-08-25"],
  ["AB Road Stationery", "Mukesh Soni", "56, AB Road", "Indore", "452008", "Stationery", "APPROVED", "2026-08-26"],
  ["Adhartal Kirana", "Manjunath Hegde", "1, Adhartal", "Jabalpur", "482004", "General store", "SUSPENDED", "2026-08-27"],
  ["Habibganj Toys", "Ritu Shah", "9, Habibganj", "Bhopal", "462024", "Toys & gifts", "APPROVED", "2026-08-28"],
  ["Nipania Family Mart", "Anil Dubey", "21, Nipania Main", "Indore", "452010", "General store", "APPROVED", "2026-08-29"],
  ["Vijay Nagar Book World", "Priya Menon", "24, Vijay Nagar", "Jabalpur", "482002", "Books", "APPROVED", "2026-08-30"],
  ["Berasia Road Books", "Aditya Apte", "11, Berasia Road", "Bhopal", "462001", "Books", "APPROVED", "2026-08-31"],

  ["Scheme 54 Kids Planet", "Shalini Rathore", "7, PU Scheme 54", "Indore", "452010", "Toys & gifts", "APPROVED", "2026-09-01"],
  ["Indrapuri Family Store", "Swapnil Jadhav", "14, Indrapuri C Sector", "Bhopal", "462022", "General store", "APPROVED", "2026-09-03"],
  ["Madan Mahal Toys", "Imran Pasha", "5, Madan Mahal", "Jabalpur", "482001", "Toys & gifts", "APPROVED", "2026-09-04"],
  ["Rajwada Novelty", "Harish Agrawal", "33, Rajwada Chowk", "Indore", "452002", "Gift shop", "APPROVED", "2026-09-05"],
  ["Bittan Market Mini Mart", "Kavita More", "2, Bittan Market", "Bhopal", "462016", "Supermarket", "APPROVED", "2026-09-06"],
  ["Cantt Gift House", "Ayesha Khan", "8, Cantonment", "Jabalpur", "482001", "Gift shop", "APPROVED", "2026-09-08"],
  ["Vijay Nagar Book Hub", "Nidhi Jain", "90, Vijay Nagar", "Indore", "452010", "Books", "APPROVED", "2026-09-09"],
  ["DB Mall Gift Shoppe", "Neelam Bhandari", "Tower B, DB City Mall", "Bhopal", "462011", "Gift shop", "APPROVED", "2026-09-11"],
  ["Katanga Stationers", "Ramesh Bhat", "4, Katanga", "Jabalpur", "482001", "Stationery", "APPROVED", "2026-09-12"],
  ["Airport Road Mini Mart", "Sanjay Chouhan", "4, Airport Road", "Indore", "452005", "Supermarket", "APPROVED", "2026-09-13"],
  ["Shivaji Nagar Stationers", "Prakash Gokhale", "22, Shivaji Nagar", "Bhopal", "462016", "Stationery", "APPROVED", "2026-09-15"],
  ["Ranjhi Kids Hub", "Sneha Shetty", "100, Ranjhi", "Jabalpur", "482005", "Toys & gifts", "APPROVED", "2026-09-16"],
  ["Bengali Square Stationers", "Alok Mishra", "16, Bengali Square", "Indore", "452016", "Stationery", "APPROVED", "2026-09-17"],
  ["Shahpura Toys", "Rohan Naik", "8, Shahpura", "Bhopal", "462039", "Toys & gifts", "APPROVED", "2026-09-19"],
  ["Damoh Naka Book Nook", "Arjun Pillai", "80, Damoh Naka", "Jabalpur", "482002", "Books", "APPROVED", "2026-09-21"],
  ["Sarafa Gift Emporium", "Meena Maheshwari", "2, Sarafa Bazaar", "Indore", "452002", "Gift shop", "APPROVED", "2026-09-22"],
  ["Ayodhya Nagar Kirana", "Usha Chavan", "27, Ayodhya Nagar", "Bhopal", "462041", "General store", "APPROVED", "2026-09-23"],
  ["Gwarighat Novelty", "Feroz Ahmed", "19, Gwarighat Road", "Jabalpur", "482008", "Gift shop", "SUSPENDED", "2026-09-24"],
  ["Palasia General Stores", "Vinod Bansal", "71, Old Palasia", "Indore", "452001", "General store", "APPROVED", "2026-09-26"],
  ["Piplani Mart", "Amit Bhagat", "5, Piplani", "Bhopal", "462021", "Supermarket", "APPROVED", "2026-09-27"],
  ["Russel Chowk Gift Box", "Pooja Kamath", "3, Russel Chowk", "Jabalpur", "482002", "Gift shop", "APPROVED", "2026-09-28"],
  ["Kids Zone Indore", "Farhan Sheikh", "11, Sapna Sangeeta", "Indore", "452001", "Toys & gifts", "APPROVED", "2026-09-29"],
  ["Board Office Book Stop", "Medha Khedekar", "25, Board Office Square", "Bhopal", "462011", "Books", "APPROVED", "2026-09-30"],

  ["Balaganj Super Store", "Naveen Gowda", "Sector 2, Balaganj", "Jabalpur", "482002", "Supermarket", "APPROVED", "2026-10-02"],
  ["MG Road Book Plaza", "Smita Goyal", "28, MG Road", "Indore", "452001", "Books", "APPROVED", "2026-10-03"],
  ["New Market Novelty", "Sachin Inamdar", "14, New Market Lane", "Bhopal", "462003", "Gift shop", "APPROVED", "2026-10-04"],
  ["Jabalpur Toys", "Rekha Urs", "9, Lordganj", "Jabalpur", "482002", "Toys & gifts", "APPROVED", "2026-10-06"],
  ["LIG Colony Kirana", "Prakash Shukla", "54, LIG Colony", "Indore", "452008", "General store", "APPROVED", "2026-10-07"],
  ["Jawahar Chowk Gifts", "Lata Karmarkar", "6, Jawahar Chowk", "Bhopal", "462003", "Gift shop", "APPROVED", "2026-10-08"],
  ["Wright Town Books", "Suresh Bhat", "Sampige Marg, Wright Town", "Jabalpur", "482002", "Books", "APPROVED", "2026-10-09"],
  ["Ring Road Super Store", "Kiran Malviya", "9, MR 10 Road", "Indore", "452010", "Supermarket", "APPROVED", "2026-10-11"],
  ["Arera Hills Kids Carnival", "Nikhil Phadke", "3, Arera Hills", "Bhopal", "462011", "Toys & gifts", "APPROVED", "2026-10-13"],
  ["Medical College Mart", "Vinay Reddy", "Phase 1, Medical College Road", "Jabalpur", "482003", "Supermarket", "APPROVED", "2026-10-14"],
  ["Geeta Bhawan Stationery", "Omprakash Tripathi", "18, Geeta Bhawan", "Indore", "452001", "Stationery", "APPROVED", "2026-10-15"],
  ["Berasia Stationery Point", "Jyoti Garge", "11, Berasia Crossing", "Bhopal", "462001", "Stationery", "APPROVED", "2026-10-16"],
  ["Gohalpur Kirana", "Farooq Shariff", "4, Gohalpur", "Jabalpur", "482002", "General store", "APPROVED", "2026-10-17"],
  ["White Church Toys", "Anita Bhargava", "6, White Church Colony", "Indore", "452001", "Toys & gifts", "APPROVED", "2026-10-18"],
  ["Kolar Super Bazaar", "Rajiv Kadam", "8, Kolar Main", "Bhopal", "462042", "Supermarket", "APPROVED", "2026-10-19"],
  ["Cantt Stationers", "Meenakshi Murthy", "24, Cantonment Market", "Jabalpur", "482001", "Stationery", "APPROVED", "2026-10-21"],
  ["Palasia Gift Basket", "Rohit Kothari", "39, New Palasia", "Indore", "452001", "Gift shop", "APPROVED", "2026-10-22"],
  ["Ayodhya Bypass Stores", "Sunil Gaikwad", "17, Ayodhya Bypass", "Bhopal", "462041", "General store", "REJECTED", "2026-10-23", "Shop photos do not match the registered address. Please re-upload clear storefront pictures."],
  ["Marhatal Gifts", "Anand Rao", "12, Marhatal", "Jabalpur", "482002", "Gift shop", "APPROVED", "2026-10-24"],
  ["Bhanwarkuan Books", "Seema Trivedi", "22, Bhanwarkuan", "Indore", "452001", "Books", "APPROVED", "2026-10-25"],
  ["MP Nagar Toy Chest", "Farida Irani", "9, MP Nagar Zone 2", "Bhopal", "462011", "Toys & gifts", "APPROVED", "2026-10-26"],
  ["Tilwara Super Bazaar", "Ravi Prasad", "6, Tilwara Road", "Jabalpur", "482003", "Supermarket", "APPROVED", "2026-10-27"],
  ["Khajrana General Store", "Imtiaz Qureshi", "14, Khajrana Square", "Indore", "452016", "General store", "APPROVED", "2026-10-29"],
  ["Shyamla Hills Books", "Meera Oak", "4, Shyamla Hills", "Bhopal", "462013", "Books", "APPROVED", "2026-10-30"],
  ["Garha Kids Zone", "Tanya Fernandes", "5, Garha", "Jabalpur", "482003", "Toys & gifts", "REJECTED", "2026-10-31", "GST certificate is already registered to another shop. Contact support if this is a branch."],

  ["Super Corners Mart", "Yogesh Jain", "5, Scheme 78", "Indore", "452010", "Supermarket", "APPROVED", "2026-11-01"],
  ["Bairagarh Gift House", "Poonam Rane", "2, Bairagarh", "Bhopal", "462030", "Gift shop", "UNDER_REVIEW", "2026-11-01"],
  ["Napier Book Stop", "Gautam Sharma", "12, Napier Town", "Jabalpur", "482001", "Books", "APPROVED", "2026-11-02"],
  ["Navlakha Stationers", "Bhavna Sharma", "31, Navlakha", "Indore", "452001", "Stationery", "UNDER_REVIEW", "2026-11-03"],
  ["Jahangirabad Kirana", "Iqbal Shaikh", "21, Jahangirabad", "Bhopal", "462008", "General store", "APPROVED", "2026-11-03"],
  ["Lordganj General Stores", "Prakash Rao", "4, Lordganj", "Jabalpur", "482002", "General store", "PENDING", "2026-11-04"],
  ["Chhoti Gwaltoli Toys", "Arun Pal", "8, Chhoti Gwaltoli", "Indore", "452001", "Toys & gifts", "UNDER_REVIEW", "2026-11-05"],
  ["Govindpura Stationery", "Rakesh Salunkhe", "10, Govindpura", "Bhopal", "462023", "Stationery", "PENDING", "2026-11-06"],
  ["Civil Lines Gift Studio", "Nisha Bhatia", "27, Civil Lines", "Jabalpur", "482001", "Gift shop", "UNDER_REVIEW", "2026-11-07"],
  ["Rau Gift Point", "Manisha Verma", "12, Rau Main Road", "Indore", "453331", "Gift shop", "APPROVED", "2026-11-07"],
  ["Habibganj Book Nook", "Shruti Lele", "9, Habibganj Crossing", "Bhopal", "462024", "Books", "PENDING", "2026-11-08"],
  ["Adhartal Stationery", "Harish Rao", "14, Adhartal Market", "Jabalpur", "482004", "Stationery", "REJECTED", "2026-11-09", "GST certificate image is not readable. Please upload a clear copy."],
  ["Silicon City Book Nook", "Gaurav Sahu", "3, Silicon City", "Indore", "452012", "Books", "UNDER_REVIEW", "2026-11-10"],
  ["TT Nagar Super Store", "Vijay Bhosale", "5, TT Nagar Main", "Bhopal", "462003", "Supermarket", "PENDING", "2026-11-11"],
  ["Katanga Book Corner", "Sowmya Krishnan", "7, Katanga Main", "Jabalpur", "482001", "Books", "PENDING", "2026-11-12"],
  ["Bombay Bazaar Kirana", "Suresh Agrawal", "17, Bombay Hospital Road", "Indore", "452010", "General store", "APPROVED", "2026-11-12"],
  ["Arera Colony Gift Gallery", "Anjali Dixit", "16, Arera Colony", "Bhopal", "462016", "Gift shop", "PENDING", "2026-11-13"],
  ["Ranjhi Toys", "Deepa Shetty", "2, Ranjhi Chowk", "Jabalpur", "482005", "Toys & gifts", "UNDER_REVIEW", "2026-11-13"],
  ["MP Nagar Stationers", "Harshad Joshi", "4, MP Nagar Zone 1", "Bhopal", "462011", "Stationery", "APPROVED", "2026-11-14"],
  ["Madan Mahal Kirana", "Abdul Rahman", "8, Madan Mahal Bridge", "Jabalpur", "482001", "General store", "PENDING", "2026-11-14"],
  ["Chappan Dukan Mart", "Leela Sharma", "10, Chhappan Dukan", "Indore", "452001", "Supermarket", "APPROVED", "2026-11-15"],
];

const reservedPhones = new Set([
  "9826012345",
  "9893045678",
  "9425078901",
  "9977023456",
  "9822067890",
  "9300112233",
  "9752044556",
  "9890556677",
  "9425399887",
]);

function fnv(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function tokenFor(id: string) {
  const a = fnv(`${id}:a`);
  const b = fnv(`${id}:b`);
  const c = fnv(`${id}:c`);
  return `${a}-${b.slice(0, 4)}-4${b.slice(4, 7)}-a${c.slice(0, 3)}-${c}${a.slice(0, 4)}`;
}

function phoneFor(index: number) {
  const prefixes = ["98112", "98765", "97631", "99224", "96857", "94533", "93456", "90987", "90112", "98814"];
  let phone = `${prefixes[index % prefixes.length]}${String(10000 + index * 73).slice(-5)}`;
  if (reservedPhones.has(phone)) phone = `97${phone.slice(2)}`;
  return phone;
}

function emailFor(shopName: string, index: number) {
  const slug = shopName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "")
    .slice(0, 28);
  return `${slug}.${index}@example.com`;
}

function gstFor(owner: string, index: number) {
  const letters = owner.replace(/[^A-Za-z]/g, "").toUpperCase().padEnd(5, "X").slice(0, 5);
  const pan = `${letters}${String(1000 + index).slice(-4)}F`;
  return `23${pan}${(index % 9) + 1}Z${"ABCDEFGHJK"[index % 10]}`;
}

function metrics(status: RetailerStatus, joinedOn: string, index: number) {
  if (status === "PENDING" || status === "UNDER_REVIEW" || status === "REJECTED") {
    return { scans: 0, claims: 0, howToPlayViews: 0 };
  }
  const days = Math.max(1, Math.round((Date.parse("2026-11-24") - Date.parse(joinedOn)) / 86_400_000));
  const scans = days * (9 + (index % 16)) + (index % 37);
  const claims = Math.round(scans * (0.41 + (index % 9) / 100));
  const howToPlayViews = Math.round(scans * (0.15 + (index % 7) / 100));
  return { scans, claims, howToPlayViews };
}

export const extraRetailers: Retailer[] = extraRows.map((row, i) => {
  const index = i + 10;
  const [shopName, owner, address, city, pincode, type, status, joinedOn, rejectReason] = row;
  const id = `r${index}`;
  const skipGst = status === "PENDING" && index % 3 === 0;
  return {
    id,
    qrToken: tokenFor(id),
    shopName,
    owner,
    phone: phoneFor(index),
    email: emailFor(shopName, index),
    address,
    city,
    pincode,
    gst: skipGst ? "" : gstFor(owner, index),
    type,
    status,
    joinedOn,
    ...metrics(status, joinedOn, index),
    ...(rejectReason ? { rejectReason } : {}),
  };
});
