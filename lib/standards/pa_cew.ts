export type CEWTag = {
  code: "13.1" | "13.2" | "13.3" | "13.4";
  label: string;
  keywords: string[];
};

export const PA_CEW_TAGS: CEWTag[] = [
  {
    code: "13.1",
    label: "Career Awareness and Exploration",
    keywords: [
      "career awareness",
      "career exploration",
      "industry overview",
      "career cluster",
      "career pathway",
      "job shadow",
      "guest speaker",
      "workplace tour",
      "occupations"
    ]
  },
  {
    code: "13.2",
    label: "Employability Skills",
    keywords: [
      "employability",
      "resume",
      "cover letter",
      "interview",
      "professionalism",
      "communication",
      "teamwork",
      "soft skills",
      "work ethic"
    ]
  },
  {
    code: "13.3",
    label: "Growth and Advancement",
    keywords: [
      "advancement",
      "promotion",
      "certification",
      "credential",
      "continuing education",
      "career ladder",
      "training"
    ]
  },
  {
    code: "13.4",
    label: "Personal Interests and Career Planning",
    keywords: [
      "career planning",
      "personal interests",
      "strengths",
      "goals",
      "portfolio",
      "plan of study",
      "course plan",
      "goal setting"
    ]
  }
];

export const mapCEWTags = (text: string) => {
  const lower = text.toLowerCase();
  const matches = PA_CEW_TAGS.filter((tag) =>
    tag.keywords.some((keyword) => lower.includes(keyword))
  );
  return matches.map((tag) => ({ code: tag.code, label: tag.label }));
};
