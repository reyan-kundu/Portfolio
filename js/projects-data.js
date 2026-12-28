// {
//     id: "",         // Unique ID (e.g., "sde-01")
//     code: "",       // Display code (e.g., "SDE-01", "ML-01", "PRD-01")
//     year: "",       // Year (e.g., "2026")
//     domain: "",     // Options: "sde" | "webdev" | "ml" | "quant" | "ds" | "product"
//     status: "",     // Options: "shipped" (green) | "active" (blue) | "deployed" (amber) | "prototype" (purple) | "" (default grey)
//     statusText: "", // Display label for status (e.g., "Shipped", "Active", "In Progress", "Spec / Draft")
//     team: "",       // Options: "solo" | "duo" | "team" (or e.g. "team of 4")
//     teamSize: "",   // Optional: number like 2, 4, 6 (only needed if team is "duo" or "team")
//     role: "",       // Optional: your role on group builds (e.g., "Backend", "Lead", "ML Pipeline")
//     title: "",      // Project name
//     desc: "",       // Short 1-2 line description
//     image: "",      // Image path (e.g., "assets/projects/name.png")
//     tags: [],       // Stack/domain chips (e.g., ["C", "Python", "PyTorch"])
//     linkText: "",   // Link label (e.g., "GitHub Repository ↗", "Live Demo ↗", "View Spec ↗")
//     linkUrl: ""     // Destination URL or "#"
// }

// {
//     id: "",        
//     code: "",      
//     year: "",      
//     domain: "",    
//     status: "",     
//     statusText: "", 
//     team: "",
//     teamSize: "",
//     role: "",
//     title: "",     
//     desc: "",      
//     image: "",     
//     tags: [],      
//     linkText: "",   
//     linkUrl: ""     
// }


window.PROJECTS_DATA = [
    {
        id: "sde-01",
        code: "SDE-01",
        year: "2026",
        domain: "sde",
        status: "shipped",
        statusText: "Shipped",
        title: "TypeSpeed",
        desc: "Terminal-based typing speed monitor with real-time WPM calculation, accuracy logging.",
        image: "assets/projects/typespeed.png",
        tags: ["C", "Terminal UI", "Algorithms"],
        linkText: "GitHub Repository ↗",
        linkUrl: "https://github.com/yourusername/typespeed"
    },
    {
        id: "sde-02",
        code: "SDE-02",
        year: "2026",
        domain: "sde",
        status: "shipped",
        statusText: "Shipped",
        title: "Multi-Mode Calculator",
        desc: "CLI scientific calculator featuring multi-base arithmetic, operator precedence parsing, and internal memory registers.",
        image: "assets/projects/calculator.png",
        tags: ["C", "Math Parser", "CLI", "Systems"],
        linkText: "GitHub Repository ↗",
        linkUrl: "https://github.com/yourusername/multi-calc"
    },

    {
        id: "web-01",
        code: "WEB-01",
        year: "2026",
        domain: "webdev",
        status: "active",
        statusText: "Active",
        title: "Meta Hub",
        desc: "A centralised digital platform for IIT Madras MME students, bringing together academic schedules, assignment deadlines, announcements, notes and essential resources. Designed to simplify everyday academic coordination and keep the branch connected.",
        image: "",
        tags: ["HTML", "CSS", "JavaScript", "Supabase Auth", "PostgreSQL", "Git", "GitHub", "Vercel"],
        linkText: "",
        linkUrl: ""
    },
    {
        id: "web-02",
        code: "WEB-02",
        year: "2026",
        domain: "webdev",
        status: "active",
        statusText: "Active",
        team: "duo",
        title: "IITM Hostel",
        desc: "A digital complaint management platform for IIT Madras hostel residents to report maintenance issues, track complaint status and monitor resolutions. Aims to improve transparency, accountability and communication between students and hostel administration.",
        image: "",
        tags: ["HTML", "CSS", "JavaScript", "Supabase", "PostgreSQL", "Vercel"],
        linkText: "Live Site ↗",
        linkUrl: "https://hostel-iitm.co.in"
    },
    {
        id: "web-03",
        code: "WEB-03",
        year: "2026",
        domain: "webdev",
        status: "active",
        statusText: "Active",
        team: "duo",
        title: "Campus Compass",
        desc: "A student-focused platform designed to help IIT Madras students navigate campus life by bringing together useful links, academic resources, hostel information, campus facilities, club details and essential student guides. Especially useful for freshers discovering the institute.",
        image: "",
        tags: ["HTML", "CSS", "JavaScript", "Git", "GitHub", "Vercel"],
        linkText: "",
        linkUrl: ""
    },
    {
        id: "prd-01",
        code: "PRD-01",
        year: "2026",
        domain: "product",
        status: "active",
        statusText: "Active",
        team: "team",
        teamSize: "6",
        title: "AquaRoot",
        desc: "AquaRoot is an intelligent garden irrigation system that combines low-cost hardware with machine learning to monitor soil conditions and optimize water usage. It aims to automate irrigation based on plant requirements, reducing water wastage and manual intervention.",
        image: "assets/projects/solarcare.png",
        tags: ["ESP32", "C++", "Python", "React", "FastAPI", "PostgreSQL", "ML", "IoT"],
        linkText: "View Spec Document ↗",
        linkUrl: "#"
    }
];