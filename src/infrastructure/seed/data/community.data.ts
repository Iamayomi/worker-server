export interface CommunitySeedData {
  name: string;
  description: string;
  isPublic: boolean;
  posts?: CommunityPostSeedData[];
}

export interface CommunityPostSeedData {
  title: string;
  content: string;
  comments?: CommunityCommentSeedData[];
}

export interface CommunityCommentSeedData {
  content: string;
}

export const communitySeedData: CommunitySeedData[] = [
  {
    name: "Tech Workers Ghana",
    description:
      "A community for tech professionals in Ghana to connect, share opportunities, and grow together.",
    isPublic: true,
    posts: [
      {
        title: "Welcome to Tech Workers Ghana!",
        content:
          "This is a space for all tech professionals across Ghana. Share your projects, ask questions, and connect with fellow developers, designers, and product managers.",
        comments: [
          {
            content:
              "Great to have this community! Looking forward to connecting with everyone.",
          },
          { content: "Hello from Accra! Excited to be part of this." },
        ],
      },
      {
        title: "Monthly Meetup: Building for the African Market",
        content:
          "Join us this month as we discuss best practices for building software products tailored to the African market. We'll cover offline-first architecture, mobile money integration, and localization strategies.",
        comments: [
          {
            content:
              "Can't wait for this! The offline-first topic is particularly relevant.",
          },
        ],
      },
    ],
  },
  {
    name: "Fintech Founders",
    description:
      "A private community for fintech founders and engineers building payment solutions across Africa.",
    isPublic: false,
    posts: [
      {
        title: "Navigating Mobile Money APIs in Ghana",
        content:
          "Let's share experiences integrating with MoMo, Airtel Money, and other mobile money providers. What are the pain points and best practices?",
        comments: [
          {
            content:
              "Great topic! The MoMo API documentation has been challenging.",
          },
          { content: "We built a unified API layer that might help others." },
        ],
      },
      {
        title: "Regulatory Compliance Q1 Roundup",
        content:
          "Key regulatory changes affecting fintech in Nigeria, Ghana, and Kenya this quarter. Let's discuss implications.",
        comments: [
          { content: "The new data protection requirements are significant." },
        ],
      },
    ],
  },
  {
    name: "Remote Work Africa",
    description:
      "Tips, job postings, and discussions about remote work opportunities for African tech talent.",
    isPublic: true,
    posts: [
      {
        title: "Remote Work Tools Stack — What's Your Setup?",
        content:
          "Share your remote work toolkit. We're curious about what communication, project management, and time tracking tools people are using.",
        comments: [
          {
            content:
              "We use Slack + Linear + Notion. Works great for our distributed team.",
          },
        ],
      },
      {
        title: "How to Negotiate USD Salaries as an African Remote Worker",
        content:
          "A guide to negotiating competitive international salaries while working remotely from Africa. Includes contract tips, payment platforms, and tax considerations.",
        comments: [
          {
            content:
              "This is incredibly useful. The payment platform comparison is gold.",
          },
          {
            content:
              "Would add that some countries have specific tax treaties to consider.",
          },
        ],
      },
    ],
  },
];
