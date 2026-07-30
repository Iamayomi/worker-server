import { EmploymentType, WorkPreference } from "../../../common";

export interface JobSeedData {
  title: string;
  description: string;
  skills: string[];
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  salaryMin: number;
  salaryMax: number;
}

export const jobSeedData: JobSeedData[] = [
  {
    title: "Senior Backend Engineer",
    description: "Build and maintain APIs using Node.js and TypeScript. 5+ years experience required.",
    skills: ["Node.js", "TypeScript", "PostgreSQL"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 60000,
    salaryMax: 90000,
  },
  {
    title: "Frontend Developer",
    description: "Create beautiful UI components with React and Tailwind CSS.",
    skills: ["React", "CSS", "TypeScript"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.HYBRID,
    salaryMin: 40000,
    salaryMax: 70000,
  },
  {
    title: "DevOps Engineer",
    description: "Manage CI/CD pipelines and cloud infrastructure on AWS.",
    skills: ["AWS", "Docker", "Kubernetes", "Terraform"],
    employmentType: EmploymentType.CONTRACT,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 70000,
    salaryMax: 110000,
  },
  {
    title: "Flutter Mobile Developer",
    description: "Build cross-platform mobile apps for fintech products serving the African market.",
    skills: ["Flutter", "Dart", "Firebase", "REST APIs"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 35000,
    salaryMax: 60000,
  },
  {
    title: "Data Engineer",
    description: "Design and maintain data pipelines for analytics and machine learning workloads.",
    skills: ["Python", "Apache Spark", "Airflow", "SQL"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 50000,
    salaryMax: 85000,
  },
  {
    title: "Technical Product Manager",
    description: "Drive product roadmap and work with engineering teams to deliver customer value.",
    skills: ["Product Strategy", "Agile", "User Research", "Analytics"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.HYBRID,
    salaryMin: 55000,
    salaryMax: 90000,
  },
  {
    title: "Security Analyst",
    description: "Conduct security assessments, penetration testing, and incident response.",
    skills: ["Penetration Testing", "Python", "SIEM", "Cloud Security"],
    employmentType: EmploymentType.CONTRACT,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 45000,
    salaryMax: 75000,
  },
  {
    title: "UI/UX Designer",
    description: "Design intuitive interfaces for mobile and web applications targeting African users.",
    skills: ["Figma", "User Research", "Prototyping", "Design Systems"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 30000,
    salaryMax: 55000,
  },
  {
    title: "Blockchain Smart Contract Developer",
    description: "Develop and audit smart contracts for DeFi applications on Ethereum and Solana.",
    skills: ["Solidity", "Ethereum", "Rust", "Web3.js"],
    employmentType: EmploymentType.FREELANCE,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 80000,
    salaryMax: 140000,
  },
  {
    title: "MLOps Engineer",
    description: "Build infrastructure for training, deploying, and monitoring ML models at scale.",
    skills: ["Python", "Docker", "Kubernetes", "MLflow", "AWS SageMaker"],
    employmentType: EmploymentType.FULL_TIME,
    workPreference: WorkPreference.REMOTE,
    salaryMin: 65000,
    salaryMax: 110000,
  },
];
