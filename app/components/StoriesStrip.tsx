"use client";

const stories = [
  { title: "Congrats to Auto Tech", subtitle: "ASE prep week highlights" },
  { title: "IT Pathway", subtitle: "New helpdesk lab launch" },
  { title: "Culinary", subtitle: "Student pop-up cafe" },
  { title: "Construction", subtitle: "Safety toolkit rollout" }
];

export default function StoriesStrip() {
  return (
    <div className="stories">
      {stories.map((story) => (
        <div className="story" key={story.title}>
          <div className="story-dot" />
          <div>
            <div className="story-title">{story.title}</div>
            <div className="note">{story.subtitle}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
