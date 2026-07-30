export interface ClientSeedData {
  email: string;
  companyName: string;
  industry: string;
  companySize: string;
}

export const clientSeedData: ClientSeedData[] = [
  {
    email: "client@worker.com",
    companyName: "TechCorp Ghana",
    industry: "Technology",
    companySize: "50-200",
  },
  {
    email: "company@worker.com",
    companyName: "Innovate Labs",
    industry: "Fintech",
    companySize: "10-50",
  },
  {
    email: "health@worker.com",
    companyName: "AfriHealth Technologies",
    industry: "Healthcare",
    companySize: "100-500",
  },
  {
    email: "agri@worker.com",
    companyName: "GreenField Agro",
    industry: "Agriculture",
    companySize: "10-50",
  },
  {
    email: "ecom@worker.com",
    companyName: "MarketLink Africa",
    industry: "E-commerce",
    companySize: "200-1000",
  },
  {
    email: "media@worker.com",
    companyName: "NexGen Media",
    industry: "Media & Entertainment",
    companySize: "20-100",
  },
];
