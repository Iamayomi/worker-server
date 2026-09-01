import { ApplicationStatus, EmploymentType, WorkPreference } from "@/common";

export interface DemoClientSeed {
  email: string;
  companyName: string;
  industry: string;
  companySize: string;
  country: string;
  companyDescription: string;
  website: string;
  contactFirstName: string;
  contactLastName: string;
  jobs: DemoJobSeed[];
}

export interface DemoJobSeed {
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

export interface DemoTalentSeed {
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

export interface DemoApplicationSeed {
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

export const demoClients: DemoClientSeed[] = [
  {
    email: "client@novatech.com",
    companyName: "NovaTech Solutions",
    industry: "Fintech",
    companySize: "51-200",
    country: "United States",
    companyDescription:
      "NovaTech builds modern payment infrastructure used by thousands of businesses across the globe. We value craftsmanship, ownership and remote collaboration.",
    website: "https://novatech.example.com",
    contactFirstName: "Sarah",
    contactLastName: "Chen",
    jobs: [
      {
        title: "Senior Full-Stack Engineer",
        description:
          "We are looking for a senior full-stack engineer to own core features across our payments platform. You will work closely with product and design to ship reliable, well-tested software that processes millions of dollars every day. You should be comfortable moving across the stack, mentoring teammates and driving technical decisions.",
        category: "Engineering",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "United States",
        salaryMin: 120000,
        salaryMax: 160000,
        currency: "USD",
        skillsRequired: ["TypeScript", "Node.js", "React", "PostgreSQL", "AWS"],
        experienceRequired: "5+ years",
        expiresInDays: 45,
      },
      {
        title: "Product Designer",
        description:
          "Join our design team to craft intuitive experiences for merchants and developers. You will own design problems end-to-end, from research and wireframes to polished, developer-ready specs. A strong portfolio of shipped products is essential.",
        category: "Design",
        employmentType: EmploymentType.CONTRACT,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "United States",
        salaryMin: 80,
        salaryMax: 110,
        currency: "USD",
        skillsRequired: ["Figma", "UI Design", "UX Research", "Prototyping"],
        experienceRequired: "4+ years",
        expiresInDays: 30,
      },
      {
        title: "Developer Relations Engineer",
        description:
          "Own our developer experience. Write documentation, build sample apps, produce content and engage with the community to help developers succeed with our APIs. You are equally comfortable writing TypeScript and explaining complex topics simply.",
        category: "Engineering",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.HYBRID,
        location: "New York, NY",
        country: "United States",
        salaryMin: 110000,
        salaryMax: 140000,
        currency: "USD",
        skillsRequired: [
          "TypeScript",
          "Node.js",
          "Technical Writing",
          "Public Speaking",
        ],
        experienceRequired: "3+ years",
        expiresInDays: 40,
      },
    ],
  },
  {
    email: "client@greenroots.com",
    companyName: "GreenRoots Organics",
    industry: "E-commerce",
    companySize: "11-50",
    country: "United States",
    companyDescription:
      "GreenRoots delivers organic groceries to thousands of households. We are a mission-driven team working to make healthy food accessible and sustainable.",
    website: "https://greenroots.example.com",
    contactFirstName: "Marcus",
    contactLastName: "Davis",
    jobs: [
      {
        title: "Growth Marketing Manager",
        description:
          "Own the growth roadmap for our e-commerce business. You will lead paid acquisition, lifecycle email and conversion rate optimization, partnering with data and content teams to scale sustainably while keeping CAC in check.",
        category: "Marketing",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "United States",
        salaryMin: 70000,
        salaryMax: 95000,
        currency: "USD",
        skillsRequired: [
          "Growth Marketing",
          "SEO",
          "CRO",
          "Email Marketing",
          "Analytics",
        ],
        experienceRequired: "4+ years",
        expiresInDays: 35,
      },
      {
        title: "Data Analyst",
        description:
          "Transform raw data into decisions. You will build dashboards, run experiments and partner with growth and operations to identify opportunities across the business. SQL fluency and strong communication are must-haves.",
        category: "Data",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "United States",
        salaryMin: 65000,
        salaryMax: 90000,
        currency: "USD",
        skillsRequired: ["SQL", "Python", "Tableau", "A/B Testing", "Excel"],
        experienceRequired: "3+ years",
        expiresInDays: 30,
      },
    ],
  },
  {
    email: "client@orbitlabs.com",
    companyName: "Orbit Labs",
    industry: "SaaS",
    companySize: "51-200",
    country: "Germany",
    companyDescription:
      "Orbit Labs builds collaboration software used by distributed teams in more than 40 countries. We care deeply about craft, inclusivity and shipping fast.",
    website: "https://orbitlabs.example.com",
    contactFirstName: "Lena",
    contactLastName: "Fischer",
    jobs: [
      {
        title: "DevOps Engineer",
        description:
          "Build and operate our Kubernetes infrastructure, CI/CD pipelines and observability stack. You will make the platform more reliable, faster and cheaper while enabling product teams to ship with confidence.",
        category: "Engineering",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.HYBRID,
        location: "Berlin, Germany",
        country: "Germany",
        salaryMin: 90000,
        salaryMax: 120000,
        currency: "EUR",
        skillsRequired: [
          "Kubernetes",
          "AWS",
          "Terraform",
          "CI/CD",
          "Observability",
        ],
        experienceRequired: "4+ years",
        expiresInDays: 50,
      },
      {
        title: "Frontend Engineer (React)",
        description:
          "Shape the user experience of our flagship product. You will work in a small, senior team building accessible, performant interfaces with React and TypeScript. A sharp eye for detail and a test-driven mindset go a long way.",
        category: "Engineering",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "Germany",
        salaryMin: 80000,
        salaryMax: 110000,
        currency: "EUR",
        skillsRequired: [
          "React",
          "TypeScript",
          "CSS",
          "Testing",
          "Accessibility",
        ],
        experienceRequired: "3+ years",
        expiresInDays: 30,
      },
      {
        title: "Customer Success Manager",
        description:
          "Own the relationship with our biggest customers. You will drive onboarding, adoption and renewals, and partner with product to turn customer feedback into roadmap wins. Empathy and process-orientation matter more than a specific background.",
        category: "Customer Success",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.ON_SITE,
        location: "Berlin, Germany",
        country: "Germany",
        salaryMin: 55000,
        salaryMax: 75000,
        currency: "EUR",
        skillsRequired: [
          "Customer Success",
          "SaaS",
          "Communication",
          "Project Management",
        ],
        experienceRequired: "3+ years",
        expiresInDays: 25,
      },
    ],
  },
  {
    email: "client@bluepeak.com",
    companyName: "BluePeak Logistics",
    industry: "Logistics",
    companySize: "201-500",
    country: "Netherlands",
    companyDescription:
      "BluePeak runs an international freight and last-mile delivery network across Europe. We blend operations discipline with modern tech to move goods reliably and transparently.",
    website: "https://bluepeak.example.com",
    contactFirstName: "Pieter",
    contactLastName: "van Dijk",
    jobs: [
      {
        title: "Logistics Operations Manager",
        description:
          "Own end-to-end delivery operations across our European hubs. You will optimise routes, manage carrier relationships and drive on-time delivery performance with a data-led mindset.",
        category: "Operations",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.HYBRID,
        location: "Rotterdam, Netherlands",
        country: "Netherlands",
        salaryMin: 60000,
        salaryMax: 80000,
        currency: "EUR",
        skillsRequired: [
          "Logistics",
          "Vendor Management",
          "Analytics",
          "Process Improvement",
          "Project Management",
        ],
        experienceRequired: "5+ years",
        expiresInDays: 40,
      },
      {
        title: "Backend Engineer (Logistics Platform)",
        description:
          "Build the platform that powers our freight network. You will work on routing, tracking and integration systems processing thousands of live shipments every day.",
        category: "Engineering",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "Netherlands",
        salaryMin: 75000,
        salaryMax: 100000,
        currency: "EUR",
        skillsRequired: ["Node.js", "TypeScript", "PostgreSQL", "Redis", "AWS"],
        experienceRequired: "4+ years",
        expiresInDays: 35,
      },
    ],
  },
  {
    email: "client@vertexanalytics.com",
    companyName: "Vertex Analytics",
    industry: "Data",
    companySize: "11-50",
    country: "United Kingdom",
    companyDescription:
      "Vertex Analytics helps retailers make sense of their data. We build dashboards, running models and decision tools that turn raw numbers into profitable action.",
    website: "https://vertexanalytics.example.com",
    contactFirstName: "Olivia",
    contactLastName: "Williams",
    jobs: [
      {
        title: "Data Scientist",
        description:
          "Build predictive models for our retail clients. You will work on demand forecasting, churn prediction and recommendation systems, partnering with data engineers to ship models to production.",
        category: "Data",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.REMOTE,
        location: "Remote",
        country: "United Kingdom",
        salaryMin: 65000,
        salaryMax: 90000,
        currency: "GBP",
        skillsRequired: [
          "Python",
          "Machine Learning",
          "SQL",
          "Pandas",
          "Statistics",
        ],
        experienceRequired: "4+ years",
        expiresInDays: 45,
      },
      {
        title: "Data Engineer",
        description:
          "Design and maintain our data pipelines and warehouse. You will build reliable ETLs and empower analysts and scientists with fast, trusted data.",
        category: "Data",
        employmentType: EmploymentType.FULL_TIME,
        workPreference: WorkPreference.HYBRID,
        location: "London, United Kingdom",
        country: "United Kingdom",
        salaryMin: 60000,
        salaryMax: 85000,
        currency: "GBP",
        skillsRequired: ["Python", "SQL", "Airflow", "Snowflake", "Spark"],
        experienceRequired: "3+ years",
        expiresInDays: 30,
      },
    ],
  },
];

export const demoTalents: DemoTalentSeed[] = [
  {
    email: "talent.amina@example.com",
    firstName: "Amina",
    lastName: "Yusuf",
    country: "Nigeria",
    stateOfResidence: "Lagos",
    professionalTitle: "Senior Full-Stack Developer",
    bio: "Full-stack engineer with six years building fintech products. Comfortable owning features end-to-end and mentoring junior engineers.",
    yearsOfExperience: 6,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    skills: ["TypeScript", "Node.js", "React", "PostgreSQL", "AWS"],
  },
  {
    email: "talent.david@example.com",
    firstName: "David",
    lastName: "Okafor",
    country: "United Kingdom",
    stateOfResidence: "London",
    professionalTitle: "DevOps Engineer",
    bio: "Platform engineer focused on Kubernetes, cloud infrastructure and developer experience. I enjoy automating the boring parts of running software.",
    yearsOfExperience: 5,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.HYBRID,
    skills: ["Kubernetes", "AWS", "Terraform", "CI/CD", "Docker"],
  },
  {
    email: "talent.grace@example.com",
    firstName: "Grace",
    lastName: "Osei",
    country: "Ghana",
    stateOfResidence: "Accra",
    professionalTitle: "Product Designer",
    bio: "Product designer with a focus on clean, accessible interfaces and design systems. I turn fuzzy problems into shipped experiences.",
    yearsOfExperience: 4,
    employmentType: EmploymentType.CONTRACT,
    workPreference: WorkPreference.REMOTE,
    skills: [
      "Figma",
      "UI Design",
      "UX Research",
      "Prototyping",
      "Design Systems",
    ],
  },
  {
    email: "talent.michael@example.com",
    firstName: "Michael",
    lastName: "Adeyemi",
    country: "Kenya",
    stateOfResidence: "Nairobi",
    professionalTitle: "Data Analyst",
    bio: "Data analyst turning messy data into clear dashboards and experiments. SQL, Python and a lot of curiosity.",
    yearsOfExperience: 3,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    skills: ["SQL", "Python", "Tableau", "A/B Testing", "Excel"],
  },
  {
    email: "talent.fatima@example.com",
    firstName: "Fatima",
    lastName: "Bello",
    country: "South Africa",
    stateOfResidence: "Cape Town",
    professionalTitle: "Growth Marketing Manager",
    bio: "Growth marketer focused on scaling acquisition and retention for consumer brands. Data-led, channel-agnostic.",
    yearsOfExperience: 5,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    skills: ["Growth Marketing", "SEO", "CRO", "Email Marketing", "Analytics"],
  },
  {
    email: "talent.lucas@example.com",
    firstName: "Lucas",
    lastName: "Meyer",
    country: "Germany",
    stateOfResidence: "Munich",
    professionalTitle: "Frontend Engineer",
    bio: "Frontend engineer passionate about accessible, testable React interfaces. Previously shipped products at two startups.",
    yearsOfExperience: 3,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.HYBRID,
    skills: ["React", "TypeScript", "CSS", "Testing", "Accessibility"],
  },
  {
    email: "talent.chioma@example.com",
    firstName: "Chioma",
    lastName: "Umeh",
    country: "Nigeria",
    stateOfResidence: "Abuja",
    professionalTitle: "Backend Engineer",
    bio: "Backend engineer specialising in high-throughput Node.js services and PostgreSQL. I care about reliability, clean architecture and observability.",
    yearsOfExperience: 5,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    skills: ["Node.js", "TypeScript", "PostgreSQL", "Redis", "AWS"],
  },
  {
    email: "talent.samuel@example.com",
    firstName: "Samuel",
    lastName: "Oluwaseun",
    country: "Nigeria",
    stateOfResidence: "Lagos",
    professionalTitle: "Data Scientist",
    bio: "Data scientist focused on demand forecasting and recommendation systems. I enjoy turning business questions into measurable model outcomes.",
    yearsOfExperience: 4,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    skills: ["Python", "Machine Learning", "SQL", "Pandas", "Statistics"],
  },
  {
    email: "talent.nomsa@example.com",
    firstName: "Nomsa",
    lastName: "Dlamini",
    country: "South Africa",
    stateOfResidence: "Johannesburg",
    professionalTitle: "Operations Manager",
    bio: "Operations leader with a background in logistics and vendor management. I build the processes and metrics that keep complex operations running smoothly.",
    yearsOfExperience: 8,
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.HYBRID,
    skills: [
      "Logistics",
      "Vendor Management",
      "Analytics",
      "Process Improvement",
      "Project Management",
    ],
  },
  {
    email: "talent.diego@example.com",
    firstName: "Diego",
    lastName: "Fernandez",
    country: "Spain",
    stateOfResidence: "Madrid",
    professionalTitle: "Data Engineer",
    bio: "Data engineer building reliable pipelines and warehouses. I focus on data quality, reproducibility and fast time-to-insight for analysts and scientists.",
    yearsOfExperience: 4,
    employmentType: EmploymentType.CONTRACT,
    workPreference: WorkPreference.REMOTE,
    skills: ["Python", "SQL", "Airflow", "Snowflake", "Spark"],
  },
];

export const demoApplications: DemoApplicationSeed[] = [
  {
    talentEmail: "talent.amina@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Senior Full-Stack Engineer",
    status: ApplicationStatus.UNDER_REVIEW,
    coverLetter:
      "I have spent the last six years building fintech platforms in TypeScript and Node.js. Your mission around reliable payments resonates with me, and I would love to help NovaTech ship the next generation of features.",
    proposedRate: 150000,
    currency: "USD",
  },
  {
    talentEmail: "talent.amina@example.com",
    companyEmail: "client@orbitlabs.com",
    jobTitle: "Frontend Engineer (React)",
    status: ApplicationStatus.SHORTLISTED,
    coverLetter:
      "Your product is used by teams I admire. I bring deep React and TypeScript experience and a test-first mindset that fits a small, senior team.",
    proposedRate: 95000,
    currency: "EUR",
  },
  {
    talentEmail: "talent.david@example.com",
    companyEmail: "client@orbitlabs.com",
    jobTitle: "DevOps Engineer",
    status: ApplicationStatus.INTERVIEW,
    coverLetter:
      "Kubernetes at scale is my happy place. I have migrated two platforms to a GitOps workflow and would love to bring that experience to Orbit Labs.",
    proposedRate: 105000,
    currency: "EUR",
    clientNote: "Strong candidate, scheduling second round.",
  },
  {
    talentEmail: "talent.david@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Senior Full-Stack Engineer",
    status: ApplicationStatus.APPLIED,
    coverLetter:
      "I am a platform engineer who writes product code when needed. Your stack is a great fit for my background.",
  },
  {
    talentEmail: "talent.grace@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Product Designer",
    status: ApplicationStatus.SHORTLISTED,
    coverLetter:
      "I have shipped design systems for fintech products and love the craft-first culture at NovaTech. My portfolio is attached on request.",
    proposedRate: 90,
    currency: "USD",
  },
  {
    talentEmail: "talent.grace@example.com",
    companyEmail: "client@orbitlabs.com",
    jobTitle: "Frontend Engineer (React)",
    status: ApplicationStatus.APPLIED,
    coverLetter:
      "While primarily a designer, I build accessible components in React and would bring a unique design-engineering perspective.",
  },
  {
    talentEmail: "talent.michael@example.com",
    companyEmail: "client@greenroots.com",
    jobTitle: "Data Analyst",
    status: ApplicationStatus.UNDER_REVIEW,
    coverLetter:
      "I built the experiment reporting pipeline at my last job. I would love to help GreenRoots turn its data into growth decisions.",
    proposedRate: 80000,
    currency: "USD",
  },
  {
    talentEmail: "talent.fatima@example.com",
    companyEmail: "client@greenroots.com",
    jobTitle: "Growth Marketing Manager",
    status: ApplicationStatus.OFFERED,
    coverLetter:
      "I have scaled two consumer brands from zero to six figures in monthly revenue. Your mission to make healthy food accessible is exactly the kind of challenge I want.",
    proposedRate: 90000,
    currency: "USD",
    clientNote: "Top choice, offer extended.",
  },
  {
    talentEmail: "talent.lucas@example.com",
    companyEmail: "client@orbitlabs.com",
    jobTitle: "Frontend Engineer (React)",
    status: ApplicationStatus.ACCEPTED,
    coverLetter:
      "I am a React engineer who tests everything and cares about accessibility. Excited to join the Orbit Labs team.",
    proposedRate: 90000,
    currency: "EUR",
    clientNote: "Offer accepted.",
  },
  {
    talentEmail: "talent.lucas@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Product Designer",
    status: ApplicationStatus.WITHDRAWN,
    coverLetter:
      "Apologies, I accepted another role. Thank you for the consideration.",
  },
  {
    talentEmail: "talent.chioma@example.com",
    companyEmail: "client@bluepeak.com",
    jobTitle: "Backend Engineer (Logistics Platform)",
    status: ApplicationStatus.UNDER_REVIEW,
    coverLetter:
      "I have built high-throughput services on Node.js and PostgreSQL for five years. BluePeak's live shipment platform is exactly the kind of scale problem I enjoy.",
    proposedRate: 90000,
    currency: "EUR",
  },
  {
    talentEmail: "talent.chioma@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Senior Full-Stack Engineer",
    status: ApplicationStatus.SHORTLISTED,
    coverLetter:
      "Fintech reliability is my specialty. I would love to help NovaTech keep its payments platform fast and dependable.",
    proposedRate: 140000,
    currency: "USD",
    clientNote: "Very strong technical screen.",
  },
  {
    talentEmail: "talent.samuel@example.com",
    companyEmail: "client@vertexanalytics.com",
    jobTitle: "Data Scientist",
    status: ApplicationStatus.INTERVIEW,
    coverLetter:
      "Demand forecasting and recommendation systems are my core focus. I would love to bring a measurement-first approach to Vertex Analytics.",
    proposedRate: 85000,
    currency: "GBP",
    clientNote: "Great fit, scheduling technical round.",
  },
  {
    talentEmail: "talent.samuel@example.com",
    companyEmail: "client@greenroots.com",
    jobTitle: "Data Analyst",
    status: ApplicationStatus.APPLIED,
    coverLetter:
      "Data-driven growth is what I do. My forecasting background would add a new capability to the GreenRoots team.",
  },
  {
    talentEmail: "talent.nomsa@example.com",
    companyEmail: "client@bluepeak.com",
    jobTitle: "Logistics Operations Manager",
    status: ApplicationStatus.OFFERED,
    coverLetter:
      "I have led logistics operations across two European hubs and built the metrics that keep deliveries on time. I would love to bring that to BluePeak.",
    proposedRate: 75000,
    currency: "EUR",
    clientNote: "Preferred candidate, offer extended.",
  },
  {
    talentEmail: "talent.diego@example.com",
    companyEmail: "client@vertexanalytics.com",
    jobTitle: "Data Engineer",
    status: ApplicationStatus.UNDER_REVIEW,
    coverLetter:
      "I have built pipelines and warehouses that give analysts fast, trusted data. Vertex Analytics' mission aligns perfectly with my experience.",
    proposedRate: 75000,
    currency: "GBP",
  },
  {
    talentEmail: "talent.diego@example.com",
    companyEmail: "client@novatech.com",
    jobTitle: "Senior Full-Stack Engineer",
    status: ApplicationStatus.REJECTED,
    coverLetter:
      "While primarily a data engineer, I bring full-stack experience and would contribute across the platform.",
    rejectionReason:
      "We moved forward with candidates who had deeper full-stack product experience.",
  },
];
