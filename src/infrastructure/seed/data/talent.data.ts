export interface TalentSeedData {
  email: string;
  firstName: string;
  lastName: string;
  professionalTitle: string;
  skills: string[];
}

export const talentSeedData: TalentSeedData[] = [
  {
    email: "talent@worker.com",
    firstName: "Jane",
    lastName: "Doe",
    professionalTitle: "Senior Engineer",
    skills: ["Node.js", "TypeScript", "PostgreSQL", "AWS"],
  },
  {
    email: "engineer@worker.com",
    firstName: "John",
    lastName: "Smith",
    professionalTitle: "Full-Stack Developer",
    skills: ["React", "Python", "Django", "Docker"],
  },
  {
    email: "designer@worker.com",
    firstName: "Alice",
    lastName: "Wanjiku",
    professionalTitle: "UI/UX Designer",
    skills: ["Figma", "Sketch", "User Research", "Prototyping"],
  },
  {
    email: "mobile@worker.com",
    firstName: "Kwame",
    lastName: "Asante",
    professionalTitle: "Mobile Developer",
    skills: ["Flutter", "Dart", "Firebase", "Kotlin"],
  },
  {
    email: "data@worker.com",
    firstName: "Fatima",
    lastName: "Mohammed",
    professionalTitle: "Data Scientist",
    skills: ["Python", "TensorFlow", "SQL", "Apache Spark"],
  },
  {
    email: "devops@worker.com",
    firstName: "Chidi",
    lastName: "Okonkwo",
    professionalTitle: "Site Reliability Engineer",
    skills: ["Kubernetes", "Terraform", "Go", "Prometheus"],
  },
  {
    email: "product@worker.com",
    firstName: "Nkechi",
    lastName: "Eze",
    professionalTitle: "Product Manager",
    skills: ["Product Strategy", "Agile", "User Research", "Data Analysis"],
  },
  {
    email: "security@worker.com",
    firstName: "Samuel",
    lastName: "Osei",
    professionalTitle: "Security Engineer",
    skills: [
      "Penetration Testing",
      "Python",
      "Network Security",
      "AWS Security",
    ],
  },
  {
    email: "blockchain@worker.com",
    firstName: "Zainab",
    lastName: "Bello",
    professionalTitle: "Blockchain Developer",
    skills: ["Solidity", "Ethereum", "Web3.js", "Rust"],
  },
  {
    email: "ml@worker.com",
    firstName: "Tunde",
    lastName: "Balogun",
    professionalTitle: "Machine Learning Engineer",
    skills: ["PyTorch", "NLP", "Computer Vision", "MLOps"],
  },
];
