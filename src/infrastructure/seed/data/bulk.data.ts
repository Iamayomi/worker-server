import { ApplicationStatus, EmploymentType, WorkPreference } from "@/common";

export interface BulkClientSeed {
  email: string;
  companyName: string;
  industry: string;
  companySize: string;
  country: string;
  companyDescription: string;
  website: string;
  contactFirstName: string;
  contactLastName: string;
  jobs: BulkJobSeed[];
}

export interface BulkJobSeed {
  title: string;
  description: string;
  category: string;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  country: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  skillsRequired: string[];
  experienceRequired: string;
  expiresInDays: number;
}

export interface BulkTalentSeed {
  email: string;
  firstName: string;
  lastName: string;
  country: string;
  stateOfResidence: string;
  professionalTitle: string;
  bio: string;
  yearsOfExperience: number;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  skills: string[];
}

export interface BulkApplicationSeed {
  talentEmail: string;
  companyEmail: string;
  jobTitle: string;
  status: ApplicationStatus;
  coverLetter: string;
  proposedRate?: number;
  currency?: string;
  clientNote?: string;
  rejectionReason?: string;
}

const COMPANY_SUFFIXES = [
  "Labs",
  "Systems",
  "Digital",
  "Dynamics",
  "Works",
  "Global",
  "Technologies",
  "Partners",
  "Collective",
  "Ventures",
  "Group",
  "Media",
  "Software",
  "Analytics",
  "Studio",
];

const INDUSTRIES = [
  "Fintech",
  "Healthcare",
  "SaaS",
  "E-commerce",
  "EdTech",
  "Logistics",
  "Real Estate",
  "Travel",
  "Cybersecurity",
  "AdTech",
  "Food & Beverage",
  "Manufacturing",
  "Energy",
  "Retail",
  "Gaming",
  "Media",
  "Automotive",
  "Consulting",
  "Agritech",
  "Climate Tech",
];

const JOB_TITLES = [
  {
    title: "Backend Engineer",
    category: "Engineering",
    skills: ["Node.js", "TypeScript", "PostgreSQL", "Docker", "Redis"],
  },
  {
    title: "Frontend Engineer",
    category: "Engineering",
    skills: ["React", "TypeScript", "CSS", "Testing", "Next.js"],
  },
  {
    title: "Full-Stack Engineer",
    category: "Engineering",
    skills: ["TypeScript", "Node.js", "React", "PostgreSQL", "AWS"],
  },
  {
    title: "DevOps Engineer",
    category: "Engineering",
    skills: ["Kubernetes", "AWS", "Terraform", "CI/CD", "Observability"],
  },
  {
    title: "Data Scientist",
    category: "Data",
    skills: ["Python", "Machine Learning", "SQL", "Pandas", "Statistics"],
  },
  {
    title: "Data Engineer",
    category: "Data",
    skills: ["Python", "SQL", "Airflow", "Snowflake", "Spark"],
  },
  {
    title: "Product Manager",
    category: "Product",
    skills: [
      "Product Strategy",
      "Roadmapping",
      "User Research",
      "Agile",
      "Analytics",
    ],
  },
  {
    title: "Product Designer",
    category: "Design",
    skills: [
      "Figma",
      "UI Design",
      "UX Research",
      "Prototyping",
      "Design Systems",
    ],
  },
  {
    title: "Growth Marketing Manager",
    category: "Marketing",
    skills: ["Growth Marketing", "SEO", "CRO", "Email Marketing", "Analytics"],
  },
  {
    title: "Content Strategist",
    category: "Marketing",
    skills: [
      "Content Strategy",
      "SEO",
      "Copywriting",
      "Editorial",
      "Analytics",
    ],
  },
  {
    title: "Customer Success Manager",
    category: "Customer Success",
    skills: [
      "Customer Success",
      "SaaS",
      "Communication",
      "Project Management",
      "Onboarding",
    ],
  },
  {
    title: "Account Executive",
    category: "Sales",
    skills: ["Sales", "Negotiation", "CRM", "Pipeline Management", "Outbound"],
  },
  {
    title: "Mobile Engineer (iOS)",
    category: "Engineering",
    skills: ["Swift", "iOS", "UIKit", "SwiftUI", "Testing"],
  },
  {
    title: "Mobile Engineer (Android)",
    category: "Engineering",
    skills: ["Kotlin", "Android", "Jetpack Compose", "Testing", "Gradle"],
  },
  {
    title: "QA Automation Engineer",
    category: "Engineering",
    skills: ["Playwright", "Cypress", "TypeScript", "CI/CD", "Testing"],
  },
  {
    title: "Site Reliability Engineer",
    category: "Engineering",
    skills: ["Kubernetes", "Go", "AWS", "Terraform", "SLO"],
  },
  {
    title: "Security Engineer",
    category: "Security",
    skills: [
      "Penetration Testing",
      "AWS",
      "Zero Trust",
      "SIEM",
      "Incident Response",
    ],
  },
  {
    title: "Financial Analyst",
    category: "Finance",
    skills: ["Excel", "Financial Modeling", "SQL", "Forecasting", "Budgeting"],
  },
  {
    title: "HR Business Partner",
    category: "People",
    skills: [
      "Talent Management",
      "Employee Relations",
      "Compensation",
      "Onboarding",
      "Policy",
    ],
  },
  {
    title: "Operations Manager",
    category: "Operations",
    skills: [
      "Process Improvement",
      "Vendor Management",
      "Analytics",
      "Project Management",
      "Logistics",
    ],
  },
];

const FIRST_NAMES = [
  "Aisha",
  "Daniel",
  "Maya",
  "Kofi",
  "Sofia",
  "Liam",
  "Zainab",
  "Noah",
  "Amara",
  "Ethan",
  "Layla",
  "Kwame",
  "Nadia",
  "Mateo",
  "Ines",
  "Yusuf",
  "Priya",
  "Felix",
  "Hana",
  "Omar",
  "Lena",
  "Ivan",
  "Chidi",
  "Rosa",
  "Tariq",
  "Elena",
  "Kwesi",
  "Amina",
  "Diego",
  "Fatou",
  "Adam",
  "Sara",
  "Javier",
  "Nia",
  "Ravi",
  "Ingrid",
  "Moses",
  "Yuki",
  "Carlos",
  "Adeola",
  "Hassan",
  "Marta",
  "Kwabena",
  "Leila",
  "Mateusz",
  "Zola",
  "Rafael",
  "Nina",
  "Theo",
  "Imani",
];

const LAST_NAMES = [
  "Okafor",
  "Mensah",
  "Alvarez",
  "Nakamura",
  "Silva",
  "Kone",
  "Ibrahim",
  "Garcia",
  "Osei",
  "Khan",
  "Diallo",
  "Mbeki",
  "Rossi",
  "Adjei",
  "Tanaka",
  "Muller",
  "Cisse",
  "Nwosu",
  "Silva",
  "Fofana",
  "Chen",
  "Obama",
  "Martin",
  "Adeyemi",
  "Peters",
  "Traore",
  "Bello",
  "Costa",
  "Yeboah",
  "Marin",
  "Haddad",
  "Nowak",
  "Achebe",
  "Lopez",
  "Osei",
  "Duarte",
  "Sane",
  "Vargas",
  "Agyeman",
  "Reyes",
  "Diallo",
  "Moreau",
  "Ndiaye",
  "Bravo",
  "Onyeka",
  "Santos",
  "Kouassi",
  "Park",
  "Nguyen",
  "Abara",
];

const COUNTRIES: [string, string][] = [
  ["Nigeria", "Lagos"],
  ["Ghana", "Accra"],
  ["Kenya", "Nairobi"],
  ["South Africa", "Cape Town"],
  ["United Kingdom", "London"],
  ["Germany", "Berlin"],
  ["Canada", "Toronto"],
  ["United States", "Austin, TX"],
  ["India", "Bengaluru"],
  ["Brazil", "São Paulo"],
  ["Egypt", "Cairo"],
  ["Morocco", "Casablanca"],
  ["France", "Paris"],
  ["Netherlands", "Amsterdam"],
  ["Spain", "Madrid"],
  ["Portugal", "Lisbon"],
  ["Poland", "Warsaw"],
  ["Sweden", "Stockholm"],
  ["Singapore", "Singapore"],
  ["United Arab Emirates", "Dubai"],
];

const EMPLOYMENT_TYPES = [
  EmploymentType.FULL_TIME,
  EmploymentType.FULL_TIME,
  EmploymentType.CONTRACT,
  EmploymentType.PART_TIME,
  EmploymentType.FREELANCE,
];

const WORK_PREFERENCES = [
  WorkPreference.REMOTE,
  WorkPreference.REMOTE,
  WorkPreference.HYBRID,
  WorkPreference.ON_SITE,
];

const APPLICATION_STATUSES = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.APPLIED,
  ApplicationStatus.UNDER_REVIEW,
  ApplicationStatus.UNDER_REVIEW,
  ApplicationStatus.SHORTLISTED,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.OFFERED,
  ApplicationStatus.REJECTED,
  ApplicationStatus.WITHDRAWN,
];

const CLIENT_COUNT = 80;
const TALENT_COUNT = 80;

const JOBS_PER_CLIENT = 3;

function currencyFor(index: number): string {
  return index % 3 === 0 ? "EUR" : index % 3 === 1 ? "GBP" : "USD";
}

function salaryFor(index: number): [number, number] {
  const base = [45000, 55000, 65000, 75000, 85000, 95000, 105000][index % 7];
  return [base, base + 30000];
}

function buildClients(): BulkClientSeed[] {
  const clients: BulkClientSeed[] = [];
  for (let i = 0; i < CLIENT_COUNT; i++) {
    const job = JOB_TITLES[i % JOB_TITLES.length];
    const [country, location] = COUNTRIES[i % COUNTRIES.length];
    const companyName = `${job.title.split(" ")[0]}${
      COMPANY_SUFFIXES[i % COMPANY_SUFFIXES.length]
    }`;
    const first = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 5) % LAST_NAMES.length];

    const jobs: BulkJobSeed[] = [];
    for (let j = 0; j < JOBS_PER_CLIENT; j++) {
      const index = i + j;
      const jJob = JOB_TITLES[(index * 3) % JOB_TITLES.length];
      const jSalary = salaryFor(index);
      jobs.push({
        title: `${jJob.title} (Bulk ${i + 1})`,
        description: `${jJob.title} role at ${companyName}. We are looking for someone who thrives in a fast-paced environment, cares about quality and enjoys solving hard problems with a great team.`,
        category: jJob.category,
        employmentType: EMPLOYMENT_TYPES[index % EMPLOYMENT_TYPES.length],
        workPreference: WORK_PREFERENCES[(index + j) % WORK_PREFERENCES.length],
        location:
          j % 2 === 0
            ? location
            : country === "United States"
              ? "Remote"
              : ["Remote", location][j % 2],
        country,
        salaryMin: jSalary[0],
        salaryMax: jSalary[1],
        currency: currencyFor(index),
        skillsRequired: jJob.skills,
        experienceRequired: ["1+ years", "2+ years", "3+ years", "5+ years"][
          index % 4
        ],
        expiresInDays: 15 + (index % 40),
      });
    }

    clients.push({
      email: `client.bulk${i + 1}@example.com`,
      companyName,
      industry: INDUSTRIES[i % INDUSTRIES.length],
      companySize: ["11-50", "51-200", "201-500", "1000+"][i % 4],
      country,
      companyDescription: `${companyName} is a growing company looking for world-class talent to help us scale. We value ownership, collaboration and craft.`,
      website: `https://${companyName.toLowerCase()}.example.com`,
      contactFirstName: first,
      contactLastName: last,
      jobs,
    });
  }
  return clients;
}

function buildTalents(): BulkTalentSeed[] {
  const talents: BulkTalentSeed[] = [];
  for (let i = 0; i < TALENT_COUNT; i++) {
    const job = JOB_TITLES[i % JOB_TITLES.length];
    const [country, stateOfResidence] = COUNTRIES[i % COUNTRIES.length];
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    talents.push({
      email: `talent.bulk${i + 1}@example.com`,
      firstName: first,
      lastName: last,
      country,
      stateOfResidence,
      professionalTitle: job.title,
      bio: `${job.title} with experience shipping products for clients across multiple industries. Strong communicator, quick learner and excited to take on the next challenge.`,
      yearsOfExperience: 1 + (i % 8),
      employmentType: EMPLOYMENT_TYPES[i % EMPLOYMENT_TYPES.length],
      workPreference: WORK_PREFERENCES[(i + 1) % WORK_PREFERENCES.length],
      skills: job.skills,
    });
  }
  return talents;
}

function buildApplications(
  talents: BulkTalentSeed[],
  clients: BulkClientSeed[],
): BulkApplicationSeed[] {
  const applications: BulkApplicationSeed[] = [];
  for (let i = 0; i < talents.length; i++) {
    const talent = talents[i];
    const jobCount = 3 + (i % 4);
    for (let j = 0; j < jobCount; j++) {
      const client = clients[(i + j * 3) % clients.length];
      const job = client.jobs[j % client.jobs.length];
      const status =
        APPLICATION_STATUSES[(i + j) % APPLICATION_STATUSES.length];
      const baseRate = 40000 + ((i * 10000 + j * 7000) % 90000);
      const proposedRate =
        job.currency === "USD" ? baseRate : Math.round(baseRate * 0.9);
      applications.push({
        talentEmail: talent.email,
        companyEmail: client.email,
        jobTitle: job.title,
        status,
        coverLetter: `I am a ${talent.professionalTitle.toLowerCase()} with ${talent.yearsOfExperience} years of experience. I would love to bring my skills in ${talent.skills
          .slice(0, 3)
          .join(", ")} to ${client.companyName}.`,
        proposedRate,
        currency: job.currency,
        clientNote:
          status === ApplicationStatus.INTERVIEW ||
          status === ApplicationStatus.OFFERED
            ? "Strong candidate, moving forward."
            : undefined,
        rejectionReason:
          status === ApplicationStatus.REJECTED
            ? "We decided to move forward with another candidate."
            : undefined,
      });
    }
  }
  return applications;
}

export const bulkClients = buildClients();
export const bulkTalents = buildTalents();
export const bulkApplications = buildApplications(bulkTalents, bulkClients);
