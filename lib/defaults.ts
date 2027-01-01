import { sections, type Portfolio } from "./model"
const cert = (title: string, place: string, url: string) => ({
  title,
  place,
  period: "",
  description: "",
  url,
})
const credential = (id: string) =>
  "https://www.linkedin.com/in/sonaraniket/overlay/Certifications/" +
  id +
  "/treasury/?profileId=ACoAAEEalToBsxHaZwHZnIojJMWFcC3Y5ysZ1N4"
export const initial: Portfolio = {
  profile: {
    name: "Aniket Sonar",
    initials: "AS",
    greeting: "Hello, I’m",
    role: "Full Stack Developer",
    location: "Pune, India",
    intro:
      "I build web applications with React, Node.js and Python, from live train trackers to delivery dashboards.",
    bio: "I’m Aniket Chandrakant Sonar, an MCA student at Trinity Academy of Engineering in Pune. I completed my bachelor’s degree in computer applications in Dhule.\n\nI like projects that start with a practical question. How late will my train be? Which parcels need another delivery attempt? Working on these problems has taken me from building React interfaces to designing APIs and training prediction models.",
    email: "aniketsonar7083@gmail.com",
    phone: "+91 88620 16664",
    photo: "",
    hero: "",
    github: "https://github.com/AniketSonar",
    linkedin: "https://www.linkedin.com/in/sonaraniket/",
    availability: "Open to software development roles",
    contactHeading: "Let’s talk.",
    contactIntro:
      "Have a role in mind or a question about my work? Send me a message and I’ll get back to you by email.",
  },
  resume: "/api/original-resume",
  settings: {
    title: "Aniket Sonar | Full Stack Developer",
    description:
      "Aniket Sonar is a Full Stack Developer and MCA student based in Pune, India. Explore his professional experience, software projects, technical skills and resume.",
    theme: "light",
    accent: "teal",
    visible: [...sections],
    workTitle: "Selected projects",
  },
  projects: [
    {
      title: "Railway Delay Prediction",
      slug: "railway-delay-prediction",
      image: "",
      summary:
        "A live train tracker that uses past journeys and current train data to estimate delays at upcoming stations.",
      stack: "React, Node.js, Express, XGBoost",
      featured: true,
      github: "https://github.com/AniketSonar/Railway-Delay-Prediction-System",
      live: "",
      details:
        "A train can leave on time and still arrive late. I wanted to show where a delay was building up and give passengers an estimate for the rest of their journey.\n\nI connected live railway APIs to an Express backend and combined the status updates with historical train data. The React dashboard shows the route, a station timeline and delay trends.\n\nThe XGBoost model achieved a mean absolute error of 5.3 minutes and an R² score of 0.76 in my evaluation.",
    },
    {
      title: "Delivery Management System",
      slug: "delivery-management",
      image: "",
      summary:
        "A Flask dashboard for delivery teams to record parcel outcomes and see which orders need another attempt.",
      stack: "Python, Flask, MySQL, JavaScript",
      featured: true,
      github: "https://github.com/AniketSonar/DELIVERY-MANAGEMENT-SYSTEM",
      live: "",
      details:
        "A delivery attempt has several possible outcomes. A driver may deliver the parcel, find nobody home or have the parcel refused. I built a workflow that keeps those cases separate.\n\nDelivery staff sign in with a role-based account and update package status. A Flask backend stores the changes in MySQL and feeds the visual dashboard.\n\nI also worked on making status queries faster so staff could look up and update parcels during a delivery round.",
    },
  ],
  skills: [
    { title: "Languages", items: "Java, Python, JavaScript, C, C++" },
    { title: "Frontend", items: "React, HTML5, CSS3, Tailwind CSS, Bootstrap" },
    { title: "Backend", items: "Node.js, Express, Flask, REST APIs" },
    { title: "Data", items: "PostgreSQL, MySQL, XGBoost" },
    { title: "Tools", items: "Git, GitHub, Postman, VS Code, Vercel, Render" },
  ],
  experience: [
    {
      title: "Web Developer Intern",
      place: "UptoSkills · Remote",
      period: "Nov 2025 – Feb 2026",
      description:
        "Built responsive React components with Tailwind CSS, tested changes and reviewed code with the team on GitHub.",
      url: "",
    },
    {
      title: "Machine Learning Intern",
      place: "GTT Data Solutions Ltd.",
      period: "",
      description: "",
      url: "",
    },
  ],
  education: [
    {
      title: "Master of Computer Applications",
      place: "KJEI’s Trinity Academy of Engineering, Pune · SPPU",
      period: "2025 – Present",
      description: "Semester 1 SGPA 9.05/10 · Semester 2 SGPA 9.32/10",
      url: "",
    },
    {
      title: "Bachelor of Computer Applications",
      place: "Zulal Bhilajirao Patil College, Dhule",
      period: "2022 – 2025",
      description: "CGPA 8.29/10",
      url: "",
    },
  ],
  certifications: [
    cert("Python", "HackerRank", "https://www.hackerrank.com/certificates/6709722d4489"),
    cert("SQL", "HackerRank", "https://www.hackerrank.com/certificates/01c6fa3e8d2a"),
    cert("AI Fundamentals and Vision AI", "Arenesha AI Labs", credential("1881541671")),
    cert("Quadrant · BUG2BUILD", "Unstop", credential("764755192")),
    cert("UI-HACKATHON TECHNOCAVE 2025", "SVKM’s Institute of Technology", credential("1614772489")),
    cert("Graphs Camp", "AlgoUniversity", credential("1742950908")),
  ],
  achievements: [],
}
