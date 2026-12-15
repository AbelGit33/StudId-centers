export type AcademicProgram = {
  code: string;
  name: string;
  nameAm: string;
  durationYears: number;
};

export type AcademicDepartment = {
  code: string;
  name: string;
  nameAm: string;
  programs: readonly AcademicProgram[];
};

export type AcademicCollege = {
  code: string;
  name: string;
  nameAm: string;
  departments: readonly AcademicDepartment[];
};

function department(
  code: string,
  name: string,
  nameAm: string,
  durationYears = 4,
  programCode = `${code}-UG`,
): AcademicDepartment {
  return {
    code,
    name,
    nameAm,
    programs: [{ code: programCode, name, nameAm, durationYears }],
  };
}

/**
 * Official Injibara University academic structure used by registration,
 * dashboards and the public site. Each department currently maps to one
 * undergraduate program. Programs marked as 5 or 7 years in the university
 * catalogue carry that duration; every other program is 4 years.
 */
export const ACADEMIC_COLLEGES: readonly AcademicCollege[] = [
  {
    code: "AGR",
    name: "College of Agriculture",
    nameAm: "የግብርና ኮሌጅ",
    departments: [
      department("AGR-ABV", "Agri-business and Value Chain Management", "አግሪ-ቢዝነስ እና የእሴት ሰንሰለት አስተዳደር"),
      department("AGR-AEC", "Agricultural Economics", "የግብርና ኢኮኖሚክስ"),
      department("AGR-ANM", "Animal Science", "የእንስሳት ሳይንስ", 4, "AGR-ANM-UG"),
      department("AGR-FSP", "Food Science and Post-harvest Technology", "የምግብ ሳይንስ እና ከመከር በኋላ ቴክኖሎጂ"),
      department("AGR-FOR", "Forestry", "ደን ሳይንስ"),
      department("AGR-HOR", "Horticulture", "ሆርቲካልቸር"),
      department("AGR-NRM", "Natural Resource Management", "የተፈጥሮ ሀብት አስተዳደር"),
      department("AGR-PLS", "Plant Science", "የዕፅዋት ሳይንስ"),
      department("AGR-RDE", "Rural Development and Agricultural Extension", "የገጠር ልማት እና የግብርና ኤክስቴንሽን"),
      department("AGR-VLT", "Veterinary Laboratory Technology", "የእንስሳት ሕክምና ላቦራቶሪ ቴክኖሎጂ"),
    ],
  },
  {
    code: "BE",
    name: "College of Business and Economics",
    nameAm: "የንግድ እና ኢኮኖሚክስ ኮሌጅ",
    departments: [
      department("BE-ACF", "Accounting and Finance", "የሂሳብ እና ፋይናንስ"),
      department("BE-ECN", "Economics", "ኢኮኖሚክስ", 4, "BE-ECN-1"),
      department("BE-MGT", "Management", "ማኔጅመንት", 4, "BE-MGT-1"),
      department("BE-MKT", "Marketing Management", "የማርኬቲንግ አስተዳደር"),
      department("BE-PAD", "Public Administration and Development Management", "የህዝብ አስተዳደር እና የልማት አስተዳደር"),
      department("BE-THM", "Tourism and Hotel Management", "የቱሪዝም እና ሆቴል አስተዳደር"),
    ],
  },
  {
    code: "EBS",
    name: "College of Education and Behavioral Sciences",
    nameAm: "የትምህርት እና የባህሪ ሳይንስ ኮሌጅ",
    departments: [
      department("EBS-ECE", "Early Childhood Care and Education", "የቅድመ ልጅነት እንክብካቤ እና ትምህርት"),
      department("EBS-EPM", "Educational Planning and Management", "የትምህርት እቅድ እና አስተዳደር"),
      department("EBS-LLC", "Lifelong Learning and Community Development", "የዕድሜ ልክ ትምህርት እና የማህበረሰብ ልማት"),
      department("EBS-PSY", "Psychology", "ሳይኮሎጂ", 4, "EBS-PSY-1"),
      department("EBS-SNE", "Special Needs and Inclusive Education", "ልዩ ፍላጎት እና አካታች ትምህርት"),
      department("EBS-TEC", "Teacher Education and Curriculum Studies", "የመምህራን ትምህርት እና የስርዓተ ትምህርት ጥናት"),
    ],
  },
  {
    code: "ET",
    name: "College of Engineering and Technology",
    nameAm: "የምህንድስና እና ቴክኖሎጂ ኮሌጅ",
    departments: [
      department("ET-CIV", "Civil Engineering", "ሲቪል ምህንድስና", 5, "ET-CIV-1"),
      department("ET-CSC", "Computer Science", "ኮምፒውተር ሳይንስ"),
      department("ET-ECE", "Electrical and Computer Engineering", "የኤሌክትሪክ እና ኮምፒውተር ምህንድስና", 5),
      department("ET-HWR", "Hydraulic and Water Resource Engineering", "የሃይድሮሊክ እና የውሃ ሀብት ምህንድስና", 5),
      department("ET-INS", "Information System", "የኢንፎርሜሽን ሲስተም"),
      department("ET-ITE", "Information Technology", "የኢንፎርሜሽን ቴክኖሎጂ"),
      department("ET-SWE", "Software Engineering", "ሶፍትዌር ምህንድስና", 5),
      department("ET-LAS", "Land Administration and Surveying", "የመሬት አስተዳደር እና የመሬት መለኪያ"),
      department("ET-MIN", "Mining Engineering", "የማዕድን ምህንድስና", 5),
    ],
  },
  {
    code: "MHS",
    name: "College of Medicine and Health Sciences",
    nameAm: "የሕክምና እና ጤና ሳይንስ ኮሌጅ",
    departments: [
      department("MHS-ANE", "Anesthesia", "አንስቴዚያ"),
      department("MHS-ENH", "Environmental Health", "የአካባቢ ጤና"),
      department("MHS-MLS", "Medical Laboratory Science", "የሕክምና ላቦራቶሪ ሳይንስ"),
      department("MHS-MED", "Medicine", "ሕክምና", 7),
      department("MHS-MID", "Midwifery", "አዋላጅነት"),
      department("MHS-NUR", "Nursing", "ነርሲንግ", 4, "MHS-NUR-1"),
      department("MHS-PCN", "Pediatrics and Child Health Nursing", "የህጻናት ሕክምና እና የህጻናት ጤና ነርሲንግ"),
      department("MHS-PHA", "Pharmacy", "ፋርማሲ", 5),
      department("MHS-PSY", "Psychiatry", "ሳይካትሪ"),
      department("MHS-BMS", "Biomedical", "ባዮሜዲካል"),
      department("MHS-PUB", "Public Health", "የህዝብ ጤና", 4, "MHS-PUB-1"),
    ],
  },
  {
    code: "NCS",
    name: "College of Natural and Computational Sciences",
    nameAm: "የተፈጥሮ እና ስሌት ሳይንስ ኮሌጅ",
    departments: [
      department("NCS-BIO", "Biology", "ባዮሎጂ", 4, "NCS-BIO-1"),
      department("NCS-BIT", "Biotechnology", "ባዮቴክኖሎጂ"),
      department("NCS-CHM", "Chemistry", "ኬሚስትሪ"),
      department("NCS-GEO", "Geology", "ጂዮሎጂ"),
      department("NCS-MAT", "Mathematics", "ሒሳብ", 4, "NCS-MAT-1"),
      department("NCS-PHY", "Physics", "ፊዚክስ"),
      department("NCS-SPS", "Sport Science", "የስፖርት ሳይንስ"),
      department("NCS-STA", "Statistics", "ስታቲስቲክስ"),
    ],
  },
  {
    code: "SSH",
    name: "College of Social Sciences and Humanities",
    nameAm: "የማህበራዊ ሳይንስ እና ስነ-ሰብ ኮሌጅ",
    departments: [
      department("SSH-CES", "Civics and Ethical Studies", "ሲቪክስ እና የሥነ-ምግባር ጥናት"),
      department("SSH-ENG", "English Language and Literature", "የእንግሊዝኛ ቋንቋ እና ሥነ-ጽሁፍ"),
      department("SSH-AML", "Ethiopian Languages and Literature – Amharic", "የኢትዮጵያ ቋንቋዎች እና ሥነ-ጽሁፍ – አማርኛ"),
      department("SSH-AWG", "Ethiopian Languages and Literature – Awgni", "የኢትዮጵያ ቋንቋዎች እና ሥነ-ጽሁፍ – አውግኒ"),
      department("SSH-GES", "Geography and Environmental Studies", "ጂዮግራፊ እና የአካባቢ ጥናት"),
      department("SSH-HHM", "History and Heritage Management", "ታሪክ እና የቅርስ አስተዳደር"),
      department("SSH-JOC", "Journalism and Communications", "ጋዜጠኝነት እና ኮሙኒኬሽን"),
      department("SSH-PIR", "Political Science and International Relations", "የፖለቲካ ሳይንስ እና ዓለም አቀፍ ግንኙነት"),
      department("SSH-SAN", "Social Anthropology", "ማህበራዊ አንትሮፖሎጂ"),
      department("SSH-SOC", "Sociology", "ሶሺዮሎጂ", 4, "SSH-SOC-1"),
    ],
  },
  {
    code: "LAW",
    name: "School of Law",
    nameAm: "የሕግ ትምህርት ቤት",
    departments: [
      department("LAW-COM", "Law", "ሕግ", 5, "LAW-COM-1"),
    ],
  },
];

export const ACADEMIC_DEPARTMENT_COUNT = ACADEMIC_COLLEGES.reduce(
  (total, college) => total + college.departments.length,
  0,
);

export const ACADEMIC_PROGRAM_COUNT = ACADEMIC_COLLEGES.reduce(
  (total, college) =>
    total + college.departments.reduce((sum, dept) => sum + dept.programs.length, 0),
  0,
);
