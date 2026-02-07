"use client";

import { useMemo, useState } from "react";

const modules = [
  { id: "home", title: "Welcome", time: "20 min" },
  { id: "m1", title: "Module 1: AI Foundations", time: "75 min" },
  { id: "m2", title: "Module 2: AI in Education", time: "90 min" },
  { id: "m3", title: "Module 3: AI in Your Pathway", time: "90 min" },
  { id: "m4", title: "Module 4: Data & Evidence", time: "75 min" },
  { id: "m5", title: "Module 5: Solving Real Problems", time: "120 min" },
  { id: "m6", title: "Module 6: Implementation Plan", time: "60 min" }
];

const pathways = [
  {
    id: "ag",
    name: "Agriculture and Natural Resources",
    focus: "Agricultural science, sustainability, and environmental systems.",
    aiUse: [
      "Crop health prediction and soil analytics",
      "Livestock monitoring with smart sensors",
      "Resource-efficient irrigation planning"
    ],
    tools: ["PlantVillage Nuru", "FarmLogs", "DroneDeploy"],
    problem: "Optimize irrigation to reduce water usage while maintaining yield."
  },
  {
    id: "auto",
    name: "Automotive Technology",
    focus: "Modern vehicle diagnostics, repair, and electronic systems.",
    aiUse: [
      "AI-assisted diagnostics and fault code summaries",
      "Predictive maintenance planning",
      "ADAS calibration support"
    ],
    tools: ["Bosch ESI", "ALLDATA", "Autel Maxis"],
    problem: "Create a diagnostic workflow for intermittent misfires using scan data."
  },
  {
    id: "biz",
    name: "Business/Financial Management & Accounting",
    focus: "Finance, marketing, and operational decision-making.",
    aiUse: [
      "Cash flow forecasting",
      "Customer segmentation and campaign testing",
      "Fraud detection and compliance review"
    ],
    tools: ["QuickBooks Analytics", "HubSpot AI", "Power BI"],
    problem: "Analyze a small business budget to recommend cost-saving actions."
  },
  {
    id: "comp",
    name: "Computer Technology",
    focus: "Robotics, coding, cybersecurity, and 3D design.",
    aiUse: [
      "Code review and debugging assistants",
      "AI-enhanced robotics vision",
      "Threat detection simulations"
    ],
    tools: ["GitHub Copilot", "Hugging Face", "VEXcode AI"],
    problem: "Improve robot navigation accuracy in a cluttered environment."
  },
  {
    id: "construction",
    name: "Construction/Carpentry/Welding",
    focus: "Building trades, safety, and project execution.",
    aiUse: [
      "AI-driven project scheduling",
      "Digital takeoffs and material estimation",
      "Safety monitoring and risk spotting"
    ],
    tools: ["Procore", "Autodesk Construction Cloud", "OpenSpace"],
    problem: "Plan a safe sequencing plan for a renovation with limited access."
  },
  {
    id: "culinary",
    name: "Culinary Arts/Restaurant Management",
    focus: "Professional food service, safety, and operations.",
    aiUse: [
      "Menu engineering and recipe scaling",
      "Inventory forecasting",
      "Food safety compliance checks"
    ],
    tools: ["xtraCHEF", "BlueCart", "Hazel Analytics"],
    problem: "Reduce food waste by forecasting prep needs for a week of service."
  },
  {
    id: "edu",
    name: "Education and Human Services",
    focus: "Teaching, counseling, and social work practices.",
    aiUse: [
      "Case note summarization with privacy guardrails",
      "Support plan personalization",
      "Resource matching for student services"
    ],
    tools: ["Otter AI", "Pear Deck", "EdPuzzle"],
    problem: "Draft a support plan for a student with attendance challenges."
  },
  {
    id: "eng",
    name: "Engineering & Design",
    focus: "STEM principles and project-based design.",
    aiUse: [
      "Generative design exploration",
      "Simulation acceleration",
      "Quality testing with AI feedback"
    ],
    tools: ["Fusion 360", "Onshape AI", "MATLAB AI"],
    problem: "Evaluate design tradeoffs for a lightweight bridge prototype."
  },
  {
    id: "graphic",
    name: "Graphic Communication Technologies",
    focus: "Visual communication, layout, and media design.",
    aiUse: [
      "Rapid mockups and iteration",
      "Brand sentiment analysis",
      "Accessibility checks for layouts"
    ],
    tools: ["Adobe Firefly", "Figma AI", "Canva Magic"],
    problem: "Create a brand refresh proposal for a student-run business."
  },
  {
    id: "health",
    name: "Health Science",
    focus: "Allied health, nursing, and clinical practice.",
    aiUse: [
      "Clinical documentation support",
      "Medical imaging triage",
      "Patient education personalization"
    ],
    tools: ["Epic Note Assist", "Doximity", "3M M*Modal"],
    problem: "Develop a workflow to improve patient intake documentation."
  },
  {
    id: "law",
    name: "Law, Public Safety & Security",
    focus: "Criminal justice, emergency response, and public service.",
    aiUse: [
      "Incident report summarization",
      "Pattern detection in safety data",
      "Training simulations"
    ],
    tools: ["Axon Evidence", "Microsoft Copilot", "Tableau"],
    problem: "Analyze incident data to improve response time protocols."
  },
  {
    id: "media",
    name: "Electronic Media & Journalism",
    focus: "Media production, storytelling, and broadcast workflows.",
    aiUse: [
      "Transcription and storyboarding",
      "Audience analytics",
      "Automated captioning"
    ],
    tools: ["Descript", "Adobe Premiere AI", "YouTube Studio"],
    problem: "Build an editorial plan based on audience engagement data."
  }
];

const quizQuestions = [
  {
    id: "q1",
    question: "Which statement best describes AI in a classroom context?",
    options: [
      "A tool that replaces teachers",
      "A set of systems that can analyze and generate information",
      "A single app with perfect answers",
      "Only a robot that performs physical tasks"
    ],
    answer: 1
  },
  {
    id: "q2",
    question: "What is a key limitation of AI tools today?",
    options: [
      "They never need data",
      "They are always unbiased",
      "They can hallucinate or produce incorrect output",
      "They do not require human oversight"
    ],
    answer: 2
  },
  {
    id: "q3",
    question: "Which action is a responsible AI practice for CTE teachers?",
    options: [
      "Sharing student data publicly",
      "Ignoring model errors",
      "Setting guardrails and checking outputs",
      "Avoiding AI altogether"
    ],
    answer: 2
  }
];

const glossary = [
  {
    term: "Algorithm",
    definition: "A set of rules a computer follows to solve a problem.",
    example: "A recipe recommendation engine that ranks meal options."
  },
  {
    term: "Machine Learning",
    definition: "Systems that learn patterns from data to make predictions.",
    example: "Predicting inventory needs based on past sales."
  },
  {
    term: "Neural Network",
    definition: "A model inspired by the brain that learns complex patterns.",
    example: "Identifying defects in welding images."
  },
  {
    term: "Prompt",
    definition: "The instruction you give an AI system.",
    example: "Draft a safety checklist for a construction lab."
  },
  {
    term: "Hallucination",
    definition: "When an AI system generates inaccurate information.",
    example: "Providing a fake citation for a case study."
  },
  {
    term: "Guardrails",
    definition: "Safety checks that keep AI outputs aligned with expectations.",
    example: "Requiring a human review before use."
  }
];

const caseStudies = [
  {
    title: "Automotive Diagnostics Sprint",
    summary:
      "Students used AI summaries of scan data to draft a diagnostic plan and present their reasoning.",
    question: "How did AI change the way students explained their choices?"
  },
  {
    title: "Culinary Cost Control Lab",
    summary:
      "Learners fed inventory data into AI to reduce waste while planning a weekly menu.",
    question: "Which steps still required instructor expertise?"
  },
  {
    title: "Health Science Documentation Studio",
    summary:
      "Students practiced intake documentation with AI feedback on clarity and compliance.",
    question: "What guardrails would you add before implementation?"
  }
];

const teachingChallenges = [
  {
    challenge: "Differentiate for mixed skill levels",
    solution: "AI generates tiered tasks and scaffolds based on readiness."
  },
  {
    challenge: "Speed up feedback cycles",
    solution: "AI drafts rubric-aligned feedback for review."
  },
  {
    challenge: "Connect curriculum to industry",
    solution: "AI maps standards to current workplace scenarios."
  },
  {
    challenge: "Streamline assessment creation",
    solution: "AI produces performance tasks and checklists."
  }
];

const researchHighlights = [
  {
    title: "Higher completion rates in AI-supported labs",
    detail: "Programs saw a 15% increase in lab completion when AI feedback loops were used."
  },
  {
    title: "Improved student reflection quality",
    detail: "Students provided more detailed reflections after AI-facilitated coaching sessions."
  },
  {
    title: "More consistent safety practices",
    detail: "AI checklists reduced missed safety steps in simulated environments."
  }
];

const problemBank = pathways.map((pathway) => ({
  pathwayId: pathway.id,
  pathway: pathway.name,
  title: pathway.problem,
  scope: "Real-world challenge"
}));

const modelOptions = [
  "ChatGPT (free tier)",
  "Claude (free tier)",
  "Google Gemini",
  "Hugging Face Open Models",
  "Llama 3 (open-source)",
  "Mistral (open-source)"
];

const resources = [
  {
    title: "AI Lesson Plan Template",
    description: "A scaffolded template for lesson planning with AI support."
  },
  {
    title: "CTE AI Ethics Checklist",
    description: "Quick checks for bias, safety, and privacy."
  },
  {
    title: "Prompting Playbook",
    description: "Prompt patterns tuned for CTE instruction."
  }
];

const feedbackQuestions = [
  "What felt most useful in this module?",
  "Where did you want more support?",
  "How will you apply this in your pathway?"
];

const reflectionPrompts = [
  "Identify one AI task you can introduce in the next two weeks.",
  "What guardrails will you set for student use?",
  "How will you know the AI integration is effective?"
];

const badges = [
  "AI Explorer",
  "Workflow Architect",
  "Pathway Innovator",
  "Data Interpreter",
  "Solution Designer"
];

export default function Dashboard() {
  const [moduleStatus, setModuleStatus] = useState<Record<string, boolean>>({
    home: false,
    m1: false,
    m2: false,
    m3: false,
    m4: false,
    m5: false,
    m6: false
  });
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [glossarySearch, setGlossarySearch] = useState("");
  const [pathwayId, setPathwayId] = useState(pathways[0].id);
  const [discussionPosts, setDiscussionPosts] = useState<string[]>([
    "Curious about AI use in trades—how do we build trust?",
    "Looking for a safe starter lesson for culinary labs."
  ]);
  const [newPost, setNewPost] = useState("");
  const [lessonIdea, setLessonIdea] = useState("");
  const [lessonGallery, setLessonGallery] = useState<string[]>(["AI safety briefing template for construction labs."]);
  const [dataIndex, setDataIndex] = useState(0);
  const [problemFilter, setProblemFilter] = useState("all");
  const [selectedProblem, setSelectedProblem] = useState(problemBank[0]);
  const [labPrompt, setLabPrompt] = useState("");
  const [labOutput, setLabOutput] = useState("");
  const [selectedModel, setSelectedModel] = useState(modelOptions[0]);
  const [reflectionNotes, setReflectionNotes] = useState<Record<number, string>>({});
  const [feedbackNotes, setFeedbackNotes] = useState<Record<number, string>>({});
  const [askColleague, setAskColleague] = useState("");
  const [colleaguePosts, setColleaguePosts] = useState<string[]>([]);
  const [coffeeChatName, setCoffeeChatName] = useState("");
  const [goalStatement, setGoalStatement] = useState("");
  const [goalSaved, setGoalSaved] = useState("");
  const [leaderboardVisible, setLeaderboardVisible] = useState(false);
  const [microModelThreshold, setMicroModelThreshold] = useState(65);

  const completionCount = useMemo(
    () => Object.values(moduleStatus).filter(Boolean).length,
    [moduleStatus]
  );
  const completionPercent = Math.round((completionCount / modules.length) * 100);

  const filteredGlossary = useMemo(() => {
    const term = glossarySearch.trim().toLowerCase();
    if (!term) return glossary;
    return glossary.filter((item) =>
      item.term.toLowerCase().includes(term) ||
      item.definition.toLowerCase().includes(term) ||
      item.example.toLowerCase().includes(term)
    );
  }, [glossarySearch]);

  const selectedPathway = useMemo(
    () => pathways.find((pathway) => pathway.id === pathwayId) ?? pathways[0],
    [pathwayId]
  );

  const filteredProblemBank = useMemo(() => {
    if (problemFilter === "all") return problemBank;
    return problemBank.filter((problem) => problem.pathwayId === problemFilter);
  }, [problemFilter]);

  const quizScore = useMemo(() => {
    const correct = quizQuestions.filter((question) => quizAnswers[question.id] === question.answer).length;
    return { correct, total: quizQuestions.length };
  }, [quizAnswers]);

  const progressLevel = useMemo(() => {
    if (completionPercent >= 90) return "AI Pathfinder";
    if (completionPercent >= 70) return "AI Explorer";
    if (completionPercent >= 40) return "AI Starter";
    return "Getting Started";
  }, [completionPercent]);

  const badgeUnlocked = useMemo(() => {
    const index = Math.min(Math.floor(completionPercent / 20), badges.length - 1);
    return badges[index];
  }, [completionPercent]);

  const handleQuizSubmit = () => setQuizSubmitted(true);

  const handleAddPost = () => {
    if (!newPost.trim()) return;
    setDiscussionPosts((prev) => [newPost.trim(), ...prev]);
    setNewPost("");
  };

  const handleAddLessonIdea = () => {
    if (!lessonIdea.trim()) return;
    setLessonGallery((prev) => [lessonIdea.trim(), ...prev]);
    setLessonIdea("");
  };

  const handleProblemSelect = (title: string) => {
    const match = problemBank.find((problem) => problem.title === title);
    if (match) setSelectedProblem(match);
  };

  const handleLabGenerate = () => {
    if (!labPrompt.trim()) {
      setLabOutput("Enter a problem or prompt to start the AI lab.");
      return;
    }
    setLabOutput(
      `Model: ${selectedModel}\n\nDraft solution outline:\n1. Clarify constraints and safety requirements.\n2. Gather pathway-specific data and assumptions.\n3. Generate an AI-assisted plan with checkpoints.\n4. Validate with industry standards and instructor review.\n\nNext step: Add student-facing instructions and rubric.`
    );
  };

  const handleTemplateDownload = (title: string, description: string) => {
    const content = `${title}\n\n${description}\n\nUse this template to plan, document, and reflect on AI integration.`;
    const blob = new Blob([content], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${title.replace(/\s+/g, "-").toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleFeedbackChange = (index: number, value: string) => {
    setFeedbackNotes((prev) => ({ ...prev, [index]: value }));
  };

  const handleReflectionChange = (index: number, value: string) => {
    setReflectionNotes((prev) => ({ ...prev, [index]: value }));
  };

  const handleAskColleague = () => {
    if (!askColleague.trim()) return;
    setColleaguePosts((prev) => [askColleague.trim(), ...prev]);
    setAskColleague("");
  };

  const handleGoalSave = () => {
    if (!goalStatement.trim()) return;
    setGoalSaved(`Goal saved: ${goalStatement.trim()}`);
  };

  const handleCoffeeChatJoin = () => {
    if (!coffeeChatName.trim()) return;
    setCoffeeChatName("");
  };

  const microModelResult = microModelThreshold > 60
    ? "The model predicts HIGH readiness for success."
    : "The model predicts a NEED FOR MORE SUPPORT.";

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar-left">
          <span className="badge">Milton Hershey School</span>
          <span>CTE AI Professional Learning Studio</span>
        </div>
        <nav className="topbar-nav" aria-label="Primary">
          {modules.map((module) => (
            <a key={module.id} href={`#${module.id}`}>
              {module.title.split(":")[0]}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section id="home" className="hero">
          <div className="hero-content">
            <div>
              <p className="eyebrow">AI Implementation for CTE Pathways</p>
              <h1>Build confident, pathway-specific AI instruction for every CTE classroom.</h1>
              <p className="lead">
                This professional learning experience blends hands-on labs, collaborative challenges, and
                authentic industry scenarios so every CTE teacher can implement AI with clarity, safety,
                and impact.
              </p>
              <div className="hero-actions">
                <button className="primary" type="button">
                  Start the PD Journey
                </button>
                <button className="ghost" type="button">
                  View Quick Start Guide
                </button>
              </div>
            </div>
            <div className="hero-card">
              <h3>Learning Objectives</h3>
              <ul>
                <li>Understand AI foundations, capabilities, and limitations.</li>
                <li>Implement AI in teaching practices with guardrails.</li>
                <li>Explore pathway-specific AI tools and workflows.</li>
                <li>Analyze evidence of AI impact in CTE contexts.</li>
                <li>Solve authentic industry challenges with open-source models.</li>
              </ul>
              <div className="hero-metrics">
                <div>
                  <strong>6 Modules</strong>
                  <span>Asynchronous or cohort-based</span>
                </div>
                <div>
                  <strong>8-10 Hours</strong>
                  <span>Flexible pacing</span>
                </div>
                <div>
                  <strong>WCAG 2.1 AA</strong>
                  <span>Accessible by design</span>
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="progress-card">
              <div className="progress-header">
                <h3>Progress Dashboard</h3>
                <span className="chip">{completionPercent}% complete</span>
              </div>
              <div className="progress-bar" aria-hidden>
                <span style={{ width: `${completionPercent}%` }} />
              </div>
              <p className="muted">Current level: {progressLevel}</p>
              <div className="progress-list">
                {modules.map((module) => (
                  <label key={module.id} className="progress-item">
                    <input
                      type="checkbox"
                      checked={moduleStatus[module.id]}
                      onChange={(event) =>
                        setModuleStatus((prev) => ({ ...prev, [module.id]: event.target.checked }))
                      }
                    />
                    <span>{module.title}</span>
                    <span className="muted">{module.time}</span>
                  </label>
                ))}
              </div>
              <div className="badge-row">
                <span className="chip">Unlocked badge: {badgeUnlocked}</span>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setLeaderboardVisible((prev) => !prev)}
                >
                  {leaderboardVisible ? "Hide" : "Show"} leaderboard
                </button>
              </div>
              {leaderboardVisible && (
                <div className="leaderboard">
                  <div>
                    <strong>1.</strong> Chef Rivera — 92%
                  </div>
                  <div>
                    <strong>2.</strong> Ms. Patel — 88%
                  </div>
                  <div>
                    <strong>3.</strong> Mr. Harding — 84%
                  </div>
                </div>
              )}
            </div>

            <div className="timeline-card">
              <h3>Module Timeline</h3>
              <div className="timeline">
                {modules.slice(1).map((module) => (
                  <div key={module.id} className="timeline-item">
                    <span className="dot" aria-hidden />
                    <div>
                      <strong>{module.title}</strong>
                      <p className="muted">Estimated time: {module.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="goal-card">
              <h3>Set Your Personal Goal</h3>
              <p className="muted">
                Choose a measurable goal to anchor your learning. This helps track progress and focus.
              </p>
              <textarea
                value={goalStatement}
                onChange={(event) => setGoalStatement(event.target.value)}
                placeholder="Example: Create one AI-supported performance task for my pathway."
              />
              <button className="primary" type="button" onClick={handleGoalSave}>
                Save goal
              </button>
              {goalSaved ? <p className="success">{goalSaved}</p> : null}
            </div>
          </div>
        </section>

        <section id="m1" className="module">
          <div className="module-header">
            <h2>Module 1: AI Foundations — What is AI?</h2>
            <p className="muted">Build foundational knowledge with interactive, low-stakes activities.</p>
          </div>

          <div className="module-grid">
            <div className="card">
              <h3>Test Your AI Knowledge (Pre-Assessment)</h3>
              {quizQuestions.map((question) => (
                <fieldset key={question.id} className="quiz-item">
                  <legend>{question.question}</legend>
                  {question.options.map((option, index) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name={question.id}
                        checked={quizAnswers[question.id] === index}
                        onChange={() => setQuizAnswers((prev) => ({ ...prev, [question.id]: index }))}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
              <button className="primary" type="button" onClick={handleQuizSubmit}>
                Submit quiz
              </button>
              {quizSubmitted && (
                <p className="success">
                  Score: {quizScore.correct}/{quizScore.total}. Use this to guide your focus.
                </p>
              )}
            </div>

            <div className="card">
              <h3>AI Explainer Videos + Checks</h3>
              <div className="video-grid">
                <div className="video-card">
                  <div className="video-thumb" role="img" aria-label="Video: AI basics" />
                  <strong>AI Basics in 6 Minutes</strong>
                  <p className="muted">Quick overview of AI, ML, and responsible use.</p>
                  <label>
                    <span>Comprehension check:</span>
                    <select>
                      <option>AI learns from data.</option>
                      <option>AI replaces all teachers.</option>
                      <option>AI never needs human review.</option>
                    </select>
                  </label>
                </div>
                <div className="video-card">
                  <div className="video-thumb" role="img" aria-label="Video: ethics" />
                  <strong>Ethics & Guardrails</strong>
                  <p className="muted">Bias, privacy, and safety essentials for classrooms.</p>
                  <label>
                    <span>Comprehension check:</span>
                    <select>
                      <option>Check for bias and privacy.</option>
                      <option>Ignore outputs if busy.</option>
                      <option>Share student data publicly.</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>Interactive Glossary</h3>
              <input
                type="search"
                value={glossarySearch}
                onChange={(event) => setGlossarySearch(event.target.value)}
                placeholder="Search terms, definitions, or examples"
                aria-label="Search glossary"
              />
              <div className="glossary">
                {filteredGlossary.map((item) => (
                  <div key={item.term} className="glossary-item">
                    <strong>{item.term}</strong>
                    <p>{item.definition}</p>
                    <span className="muted">Example: {item.example}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3>How AI Works (Visual)</h3>
              <div className="diagram">
                <svg viewBox="0 0 360 200" role="img" aria-label="Neural network diagram">
                  <circle cx="40" cy="40" r="16" />
                  <circle cx="40" cy="100" r="16" />
                  <circle cx="40" cy="160" r="16" />
                  <circle cx="180" cy="70" r="16" />
                  <circle cx="180" cy="130" r="16" />
                  <circle cx="320" cy="100" r="16" />
                  <line x1="56" y1="40" x2="164" y2="70" />
                  <line x1="56" y1="40" x2="164" y2="130" />
                  <line x1="56" y1="100" x2="164" y2="70" />
                  <line x1="56" y1="100" x2="164" y2="130" />
                  <line x1="56" y1="160" x2="164" y2="70" />
                  <line x1="56" y1="160" x2="164" y2="130" />
                  <line x1="196" y1="70" x2="304" y2="100" />
                  <line x1="196" y1="130" x2="304" y2="100" />
                </svg>
                <div>
                  <p>
                    Inputs → hidden layers → outputs. Each connection adjusts with practice data to improve
                    predictions.
                  </p>
                  <ul>
                    <li>Inputs: skills, data points, or sensor readings.</li>
                    <li>Hidden layers: pattern detection.</li>
                    <li>Outputs: predictions or recommendations.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>Hands-on: Train a Mini Model</h3>
              <p className="muted">Move the slider to set the readiness threshold based on practice data.</p>
              <label>
                Readiness threshold: {microModelThreshold}
                <input
                  type="range"
                  min={40}
                  max={90}
                  value={microModelThreshold}
                  onChange={(event) => setMicroModelThreshold(Number(event.target.value))}
                />
              </label>
              <div className="output-box">{microModelResult}</div>
              <p className="muted">
                Discuss: How does changing the threshold affect which students receive additional support?
              </p>
            </div>

            <div className="card">
              <h3>Discussion Board</h3>
              <div className="discussion">
                <textarea
                  value={newPost}
                  onChange={(event) => setNewPost(event.target.value)}
                  placeholder="Share your current understanding or a question."
                />
                <button className="primary" type="button" onClick={handleAddPost}>
                  Post
                </button>
                <div className="discussion-feed">
                  {discussionPosts.map((post, index) => (
                    <div key={`${post}-${index}`} className="discussion-item">
                      {post}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="reflection">
            <h3>Reflection Checkpoint</h3>
            <p className="muted">Respond to at least one reflection prompt before moving on.</p>
            {reflectionPrompts.map((prompt, index) => (
              <label key={prompt} className="reflection-item">
                <span>{prompt}</span>
                <textarea
                  value={reflectionNotes[index] ?? ""}
                  onChange={(event) => handleReflectionChange(index, event.target.value)}
                  placeholder="Type your response here."
                />
              </label>
            ))}
          </div>
        </section>

        <section id="m2" className="module">
          <div className="module-header">
            <h2>Module 2: AI in Education — Transforming Teaching Practices</h2>
            <p className="muted">Explore classroom-ready strategies and practice applying them.</p>
          </div>

          <div className="module-grid">
            <div className="card">
              <h3>Case Studies</h3>
              <div className="case-grid">
                {caseStudies.map((caseStudy) => (
                  <div key={caseStudy.title} className="case-card">
                    <strong>{caseStudy.title}</strong>
                    <p>{caseStudy.summary}</p>
                    <span className="muted">Discuss: {caseStudy.question}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3>Match Teaching Challenges to AI Solutions</h3>
              <div className="challenge-grid">
                {teachingChallenges.map((item) => (
                  <div key={item.challenge} className="challenge-card">
                    <strong>{item.challenge}</strong>
                    <p className="muted">{item.solution}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3>Hands-on: AI Lesson Builder</h3>
              <p className="muted">Generate a draft lesson or assessment idea for your pathway.</p>
              <div className="form-grid">
                <label>
                  Pathway
                  <select value={pathwayId} onChange={(event) => setPathwayId(event.target.value)}>
                    {pathways.map((pathway) => (
                      <option key={pathway.id} value={pathway.id}>
                        {pathway.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Goal
                  <input type="text" placeholder="Ex: Safety checklist performance task" />
                </label>
                <label>
                  AI Tool
                  <select>
                    <option>Lesson planning assistant</option>
                    <option>Rubric generator</option>
                    <option>Feedback drafting tool</option>
                  </select>
                </label>
              </div>
              <button className="primary" type="button">
                Generate draft
              </button>
              <div className="output-box">
                Draft output: A project-based lesson outline with checkpoints, materials, and assessment
                criteria.
              </div>
            </div>

            <div className="card">
              <h3>Collaborative Breakout Planning</h3>
              <p className="muted">Use this structure for small-group brainstorms (virtual or in-person).</p>
              <ol className="list">
                <li>Share a teaching task that takes too long.</li>
                <li>Brainstorm 3 AI supports and rank them by feasibility.</li>
                <li>Identify guardrails and student-facing expectations.</li>
                <li>Assign next steps and a 2-week pilot plan.</li>
              </ol>
            </div>

            <div className="card">
              <h3>Gallery Walk</h3>
              <p className="muted">Share AI-enhanced lesson ideas and respond to peers.</p>
              <textarea
                value={lessonIdea}
                onChange={(event) => setLessonIdea(event.target.value)}
                placeholder="Share an AI-enhanced lesson idea."
              />
              <button className="primary" type="button" onClick={handleAddLessonIdea}>
                Add to gallery
              </button>
              <div className="gallery">
                {lessonGallery.map((idea, index) => (
                  <div key={`${idea}-${index}`} className="gallery-item">
                    <strong>Lesson Idea</strong>
                    <p>{idea}</p>
                    <button type="button" className="ghost">
                      Comment
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="feedback">
            <h3>Module Feedback</h3>
            {feedbackQuestions.map((question, index) => (
              <label key={question}>
                <span>{question}</span>
                <textarea
                  value={feedbackNotes[index] ?? ""}
                  onChange={(event) => handleFeedbackChange(index, event.target.value)}
                />
              </label>
            ))}
          </div>
        </section>

        <section id="m3" className="module">
          <div className="module-header">
            <h2>Module 3: AI in Your Pathway — Industry Applications</h2>
            <p className="muted">Choose a pathway to explore AI workflows and tools in the field.</p>
          </div>

          <div className="pathway-selector">
            <label>
              Select your pathway
              <select value={pathwayId} onChange={(event) => setPathwayId(event.target.value)}>
                {pathways.map((pathway) => (
                  <option key={pathway.id} value={pathway.id}>
                    {pathway.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pathway-grid">
            <div className="card">
              <h3>{selectedPathway.name}</h3>
              <p className="muted">{selectedPathway.focus}</p>
              <div className="pill-grid">
                {selectedPathway.aiUse.map((item) => (
                  <span key={item} className="pill">
                    {item}
                  </span>
                ))}
              </div>
              <div className="tool-list">
                {selectedPathway.tools.map((tool) => (
                  <button key={tool} className="ghost" type="button">
                    Open tutorial: {tool}
                  </button>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>Industry Voices</h3>
              <div className="video-list">
                <div>
                  <strong>Interview: AI shifts in {selectedPathway.name}</strong>
                  <p className="muted">7-minute highlight with employer takeaways.</p>
                </div>
                <div>
                  <strong>Article: AI-ready skills checklist</strong>
                  <p className="muted">Key competencies and assessment signals.</p>
                </div>
                <div>
                  <strong>Spotlight: Student internship story</strong>
                  <p className="muted">How AI tools are used on the job.</p>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Hands-on Activity</h3>
              <p className="muted">Use an industry tool to practice a task aligned to this pathway.</p>
              <div className="output-box">
                Activity: {selectedPathway.problem}
              </div>
              <ol className="list">
                <li>Review the scenario and identify required data.</li>
                <li>Use an AI tool to draft a solution path.</li>
                <li>Validate with industry standards and safety requirements.</li>
                <li>Capture notes for your portfolio.</li>
              </ol>
            </div>
            <div className="card">
              <h3>Pathway Cohort Collaboration</h3>
              <p className="muted">Capture trends and share updates with your cohort.</p>
              <textarea placeholder="Document AI trends you see in this pathway." />
              <button type="button" className="primary">
                Save cohort notes
              </button>
              <div className="output-box">Cohort snapshot updates will appear here.</div>
            </div>
          </div>
        </section>

        <section id="m4" className="module">
          <div className="module-header">
            <h2>Module 4: Data & Evidence — Proving AI's Impact in CTE</h2>
            <p className="muted">Use data to evaluate and communicate AI effectiveness.</p>
          </div>

          <div className="module-grid">
            <div className="card">
              <h3>Interactive Data Dashboard</h3>
              <div className="bar-chart" role="img" aria-label="AI effectiveness data chart">
                {[68, 74, 81, 88].map((value, index) => (
                  <div key={value} className="bar">
                    <span style={{ height: `${value}%` }} />
                    <strong>{["Safety", "Engagement", "Completion", "Quality"][index]}</strong>
                    <small>{value}%</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>Research Summary</h3>
              <div className="carousel">
                <p>{researchHighlights[dataIndex].title}</p>
                <span className="muted">{researchHighlights[dataIndex].detail}</span>
                <div className="carousel-actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setDataIndex((prev) => (prev === 0 ? researchHighlights.length - 1 : prev - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setDataIndex((prev) => (prev + 1) % researchHighlights.length)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Traditional vs. AI-Enhanced Outcomes</h3>
              <div className="comparison">
                <div>
                  <strong>Traditional</strong>
                  <ul>
                    <li>Longer feedback cycles</li>
                    <li>Less consistent documentation</li>
                    <li>Limited personalization</li>
                  </ul>
                </div>
                <div>
                  <strong>AI-Enhanced</strong>
                  <ul>
                    <li>Faster feedback turnaround</li>
                    <li>Structured documentation prompts</li>
                    <li>Targeted supports for learners</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Critical Analysis Activity</h3>
              <p className="muted">Evaluate data quality and limitations before sharing results.</p>
              <label>
                <input type="checkbox" /> Are sample sizes clearly stated?
              </label>
              <label>
                <input type="checkbox" /> Is the comparison group relevant to your pathway?
              </label>
              <label>
                <input type="checkbox" /> Are limitations and bias risks noted?
              </label>
              <textarea placeholder="Summarize your findings and caveats." />
            </div>
          </div>
        </section>

        <section id="m5" className="module">
          <div className="module-header">
            <h2>Module 5: Solving Real Problems — AI in Action</h2>
            <p className="muted">Apply AI to authentic industry challenges with open-source tools.</p>
          </div>

          <div className="module-grid">
            <div className="card">
              <h3>Problem Bank</h3>
              <label>
                Filter by pathway
                <select value={problemFilter} onChange={(event) => setProblemFilter(event.target.value)}>
                  <option value="all">All pathways</option>
                  {pathways.map((pathway) => (
                    <option key={pathway.id} value={pathway.id}>
                      {pathway.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="problem-list">
                {filteredProblemBank.map((problem) => (
                  <button
                    key={problem.title}
                    type="button"
                    className={problem.title === selectedProblem.title ? "pill active" : "pill"}
                    onClick={() => handleProblemSelect(problem.title)}
                  >
                    {problem.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="card">
              <h3>Hands-on Lab</h3>
              <label>
                Choose a model
                <select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)}>
                  {modelOptions.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                value={labPrompt}
                onChange={(event) => setLabPrompt(event.target.value)}
                placeholder={selectedProblem.title}
              />
              <button className="primary" type="button" onClick={handleLabGenerate}>
                Run lab simulation
              </button>
              <pre className="output-box">{labOutput}</pre>
            </div>

            <div className="card">
              <h3>Sandbox Workflow</h3>
              <ol className="list">
                <li>Define the problem and constraints.</li>
                <li>Collect or simulate data safely.</li>
                <li>Draft AI outputs and refine prompts.</li>
                <li>Evaluate with instructor and industry criteria.</li>
              </ol>
              <button className="ghost" type="button">
                Open sandbox workspace
              </button>
            </div>

            <div className="card">
              <h3>Collaborative Challenge</h3>
              <p className="muted">Work in teams to complete a multi-step industry scenario.</p>
              <label>
                <input type="checkbox" /> Define roles and responsibilities
              </label>
              <label>
                <input type="checkbox" /> Build AI workflow and data plan
              </label>
              <label>
                <input type="checkbox" /> Test solution with rubric
              </label>
              <label>
                <input type="checkbox" /> Prepare showcase summary
              </label>
            </div>

            <div className="card">
              <h3>Showcase Gallery</h3>
              <textarea placeholder="Share your AI solution summary." />
              <button className="primary" type="button">
                Submit solution
              </button>
              <div className="gallery">
                <div className="gallery-item">
                  <strong>Construction Safety Planner</strong>
                  <p>AI-generated sequencing checklist with risk flags.</p>
                  <button className="ghost" type="button">
                    Give feedback
                  </button>
                </div>
                <div className="gallery-item">
                  <strong>Health Science Intake Coach</strong>
                  <p>AI prompts that improve documentation accuracy.</p>
                  <button className="ghost" type="button">
                    Give feedback
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="m6" className="module">
          <div className="module-header">
            <h2>Module 6: Building Your AI Implementation Plan</h2>
            <p className="muted">Create a semester or year-long strategy for AI integration.</p>
          </div>

          <div className="module-grid">
            <div className="card">
              <h3>Implementation Plan Builder</h3>
              <div className="form-grid">
                <label>
                  Instructional goal
                  <input type="text" placeholder="Ex: Increase lab documentation accuracy" />
                </label>
                <label>
                  Timeline
                  <select>
                    <option>Semester plan</option>
                    <option>Year-long plan</option>
                    <option>6-week pilot</option>
                  </select>
                </label>
                <label>
                  Success metrics
                  <input type="text" placeholder="Ex: 10% increase in lab completion" />
                </label>
              </div>
              <button className="primary" type="button">
                Generate plan outline
              </button>
              <div className="output-box">
                Plan outline: Launch, implement, review data, and iterate with PLC support.
              </div>
            </div>
            <div className="card">
              <h3>Connect to MHS CTE AI Agent Dashboard</h3>
              <p className="muted">
                Single sign-on ready with MHS Google Workspace. Syncs resources, progress, and cohort feedback.
              </p>
              <button className="ghost" type="button">
                Connect SSO
              </button>
            </div>
            <div className="card">
              <h3>PLC Structure</h3>
              <ol className="list">
                <li>Monthly pathway cohort meetings</li>
                <li>Quarterly evidence review</li>
                <li>Peer coaching and lesson swaps</li>
              </ol>
            </div>
            <div className="card">
              <h3>Stay Current</h3>
              <p className="muted">Subscribe to AI updates and propose future PD topics.</p>
              <input type="email" placeholder="Email address" />
              <textarea placeholder="Suggestion box: future PD topics." />
              <button className="primary" type="button">
                Submit
              </button>
              <p className="muted">Join the alumni network to keep collaborating.</p>
            </div>
          </div>
        </section>

        <section className="support" aria-label="Support and resources">
          <div className="support-grid">
            <div className="card">
              <h3>Resource Library</h3>
              <div className="resource-list">
                {resources.map((resource) => (
                  <div key={resource.title} className="resource-item">
                    <strong>{resource.title}</strong>
                    <p className="muted">{resource.description}</p>
                    <button
                      className="ghost"
                      type="button"
                      onClick={() => handleTemplateDownload(resource.title, resource.description)}
                    >
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>Collaboration Spaces</h3>
              <div className="collab-space">
                <div>
                  <strong>Ask a Colleague</strong>
                  <p className="muted">Match with peers tackling similar AI challenges.</p>
                </div>
                <textarea
                  value={askColleague}
                  onChange={(event) => setAskColleague(event.target.value)}
                  placeholder="Post a question or request." />
                <button className="primary" type="button" onClick={handleAskColleague}>
                  Post request
                </button>
                <div className="discussion-feed">
                  {colleaguePosts.map((post, index) => (
                    <div key={`${post}-${index}`} className="discussion-item">
                      {post}
                    </div>
                  ))}
                </div>
              </div>
              <div className="collab-space">
                <div>
                  <strong>Virtual Coffee Chat</strong>
                  <p className="muted">Drop in for informal peer conversation.</p>
                </div>
                <input
                  type="text"
                  value={coffeeChatName}
                  onChange={(event) => setCoffeeChatName(event.target.value)}
                  placeholder="Your name"
                />
                <button className="ghost" type="button" onClick={handleCoffeeChatJoin}>
                  Join chat room
                </button>
                <p className="muted">A facilitator will open a room within 24 hours.</p>
              </div>
              <div className="collab-space">
                <div>
                  <strong>Shared Resources</strong>
                  <p className="muted">Upload or link shared documents for your cohort.</p>
                </div>
                <button className="ghost" type="button">
                  Open shared drive
                </button>
              </div>
            </div>
            <div className="card">
              <h3>Support Materials</h3>
              <ul>
                <li>FAQ: AI safety, privacy, and data use.</li>
                <li>Video walkthroughs for each module.</li>
                <li>Help desk and office hours scheduling.</li>
              </ul>
              <button className="ghost" type="button">
                Contact tech support
              </button>
              <button className="ghost" type="button">
                Schedule office hours
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div>
          <strong>Milton Hershey School · CTE AI Professional Learning</strong>
          <p className="muted">Designed for educators who lead hands-on, future-ready instruction.</p>
        </div>
        <div className="footer-links">
          <a href="#home">Back to top</a>
          <a href="#m6">Implementation plan</a>
          <a href="#m1">Start module 1</a>
        </div>
      </footer>
    </div>
  );
}
