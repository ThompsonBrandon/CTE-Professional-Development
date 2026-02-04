export type PathwayId =
  | "auto"
  | "it"
  | "health"
  | "construction"
  | "culinary";

export type Pathway = {
  id: PathwayId;
  name: string;
  description: string;
};

export type UserProfile = {
  id: string;
  full_name: string | null;
  pathway_ids: PathwayId[];
  title: string | null;
};

export type Post = {
  id: string;
  author_id: string;
  author_name: string | null;
  pathway_id: PathwayId;
  secondary_pathway_id?: PathwayId | null;
  body: string;
  created_at: string;
  category?: "accomplishment" | "reminder" | "resource" | "general";
  image_url?: string | null;
  image_path?: string | null;
};

export type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string | null;
  body: string;
  created_at: string;
};

export type Scenario = {
  id: string;
  pathway_id: PathwayId;
  title: string;
  summary: string;
  created_at: string;
};
