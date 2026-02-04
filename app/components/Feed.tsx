"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { Comment, Pathway, PathwayId, Post } from "../../types";

const pathways: Pathway[] = [
  {
    id: "auto",
    name: "Auto Tech",
    description: "Diagnostics, repair, shop workflow"
  },
  {
    id: "it",
    name: "IT",
    description: "Support, networking, cybersecurity"
  },
  {
    id: "health",
    name: "Health",
    description: "Patient care, clinical practice"
  },
  {
    id: "construction",
    name: "Construction",
    description: "Trades, estimating, site safety"
  },
  {
    id: "culinary",
    name: "Culinary",
    description: "Kitchen operations, hospitality"
  }
];

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [body, setBody] = useState("");
  const [pathwayId, setPathwayId] = useState<PathwayId>("it");
  const [category, setCategory] = useState<
    "accomplishment" | "reminder" | "resource" | "general"
  >("general");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<PathwayId | "all">("all");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [deleteStatus, setDeleteStatus] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [editingCategory, setEditingCategory] = useState<
    "accomplishment" | "reminder" | "resource" | "general"
  >("general");
  const [commentsByPost, setCommentsByPost] = useState<Record<string, Comment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentEditing, setCommentEditing] = useState<Record<string, string>>({});
  const [commentEditingId, setCommentEditingId] = useState<string | null>(null);
  const [commentsCollapsed, setCommentsCollapsed] = useState<Record<string, boolean>>(
    {}
  );

  const loadPosts = async () => {
    const query = supabase
      .from("posts")
      .select(
        "id, author_id, author_name, pathway_id, secondary_pathway_id, body, created_at, category, image_url"
      )
      .order("created_at", { ascending: false })
      .limit(50);

    const { data, error } =
      filter === "all" ? await query : await query.eq("pathway_id", filter);

    if (error) {
      console.error("Failed to load posts", error);
      return;
    }

    setPosts((data ?? []) as Post[]);
    const postIds = (data ?? []).map((post) => post.id);
    if (postIds.length > 0) {
      await loadComments(postIds);
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? null);
    };
    loadUser();
    loadPosts();
  }, [filter]);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const submitPost = async () => {
    if (!body.trim()) return;

    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setLoading(false);
      return;
    }

    let imageUrl: string | null = null;
    let imagePath: string | null = null;
    if (imageFile) {
      setImageUploading(true);
      const formData = new FormData();
      formData.append("file", imageFile);
      const uploadResponse = await fetch("/api/posts/upload-image", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const uploadData = await uploadResponse.json();
      setImageUploading(false);
      if (!uploadResponse.ok) {
        console.error("Image upload failed", uploadData.error);
        setLoading(false);
        return;
      }
      imageUrl = uploadData.image_url ?? null;
      imagePath = uploadData.image_path ?? null;
    }

    const response = await fetch("/api/posts/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        body,
        pathway_id: pathwayId,
        category,
        image_url: imageUrl,
        image_path: imagePath
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Post failed", data.error);
      setLoading(false);
      return;
    }

    setLoading(false);

    setBody("");
    setImageFile(null);
    setImagePreview(null);
    loadPosts();
  };

  const deletePost = async (postId: string) => {
    setDeleteStatus("");
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/posts/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: postId })
    });
    const data = await response.json();
    if (!response.ok) {
      setDeleteStatus(data.error ?? "Delete failed.");
      return;
    }
    loadPosts();
  };

  const loadComments = async (postIds: string[]) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/comments/list", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ post_ids: postIds })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Load comments failed", data.error);
      return;
    }
    const grouped: Record<string, Comment[]> = {};
    (data.comments as Comment[]).forEach((comment) => {
      grouped[comment.post_id] = grouped[comment.post_id] || [];
      grouped[comment.post_id].push(comment);
    });
    setCommentsByPost(grouped);
  };

  const addComment = async (postId: string) => {
    const bodyText = commentDrafts[postId]?.trim();
    if (!bodyText) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/comments/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ post_id: postId, body: bodyText })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Create comment failed", data.error);
      return;
    }
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    loadComments([postId]);
  };

  const deleteComment = async (commentId: string, postId: string) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: commentId })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Delete comment failed", data.error);
      return;
    }
    loadComments([postId]);
  };

  const startEditComment = (comment: Comment) => {
    setCommentEditingId(comment.id);
    setCommentEditing((prev) => ({ ...prev, [comment.id]: comment.body }));
  };

  const cancelEditComment = () => {
    setCommentEditingId(null);
  };

  const saveEditComment = async (commentId: string, postId: string) => {
    const bodyText = commentEditing[commentId]?.trim();
    if (!bodyText) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/comments/edit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: commentId, body: bodyText })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Edit comment failed", data.error);
      return;
    }
    setCommentEditingId(null);
    loadComments([postId]);
  };

  const startEdit = (post: Post) => {
    setEditingId(post.id);
    setEditingBody(post.body);
    setEditingCategory((post.category ?? "general") as typeof editingCategory);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingBody("");
    setEditingCategory("general");
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/posts/edit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: editingId, body: editingBody, category: editingCategory })
    });
    const data = await response.json();
    if (!response.ok) {
      setDeleteStatus(data.error ?? "Edit failed.");
      return;
    }
    cancelEdit();
    loadPosts();
  };

  return (
    <div className="panel stack">
      <div className="stack">
        <div>
          <div className="tag">Feed</div>
          <h3>Teacher Community Feed</h3>
          <p className="note">
            Share pathway-specific resources, lessons, and updates.
          </p>
        </div>
        <div className="stack">
          <label className="note">Post to pathway</label>
          <select
            className="select"
            value={pathwayId}
            onChange={(event) => setPathwayId(event.target.value as PathwayId)}
          >
            {pathways.map((pathway) => (
              <option key={pathway.id} value={pathway.id}>
                {pathway.name}
              </option>
            ))}
          </select>
          <label className="note">Post type</label>
          <select
            className="select"
            value={category}
            onChange={(event) =>
              setCategory(
                event.target.value as "accomplishment" | "reminder" | "resource" | "general"
              )
            }
          >
            <option value="general">General update</option>
            <option value="accomplishment">Accomplishment</option>
            <option value="reminder">Reminder</option>
            <option value="resource">Resource</option>
          </select>
          <textarea
            className="textarea"
            placeholder="Share a lab, resource link, or classroom win..."
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <label className="note">Add an image</label>
          <input
            className="input"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setImageFile(file);
              if (file) {
                const url = URL.createObjectURL(file);
                setImagePreview(url);
              } else {
                setImagePreview(null);
              }
            }}
            disabled={imageUploading}
          />
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Image preview"
              style={{
                width: "100%",
                borderRadius: 12,
                marginTop: 8,
                border: "1px solid var(--border)"
              }}
            />
          ) : null}
          <div className="actions">
            <button className="button" onClick={submitPost} disabled={loading || imageUploading}>
              Post update
            </button>
            <button className="button secondary" onClick={loadPosts}>
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="stack">
        <label className="note">Filter feed</label>
        <select
          className="select"
          value={filter}
          onChange={(event) => setFilter(event.target.value as PathwayId | "all")}
        >
          <option value="all">All pathways</option>
          {pathways.map((pathway) => (
            <option key={pathway.id} value={pathway.id}>
              {pathway.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        {posts.length === 0 ? (
          <p className="note">No posts yet. Be the first to share.</p>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="feed-item">
              <div className="badge">
                {post.pathway_id.toUpperCase()}
                {post.secondary_pathway_id
                  ? ` + ${post.secondary_pathway_id.toUpperCase()}`
                  : ""}{" "}
                · {post.category ?? "general"}
              </div>
              {editingId === post.id ? (
                <div className="stack">
                  <select
                    className="select"
                    value={editingCategory}
                    onChange={(event) =>
                      setEditingCategory(
                        event.target.value as "accomplishment" | "reminder" | "resource" | "general"
                      )
                    }
                  >
                    <option value="general">General update</option>
                    <option value="accomplishment">Accomplishment</option>
                    <option value="reminder">Reminder</option>
                    <option value="resource">Resource</option>
                  </select>
                  <textarea
                    className="textarea"
                    value={editingBody}
                    onChange={(event) => setEditingBody(event.target.value)}
                  />
                  <div className="actions">
                    <button className="button" onClick={saveEdit}>
                      Save
                    </button>
                    <button className="button secondary" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p>{post.body}</p>
              )}
              {post.image_url ? (
                <img
                  src={post.image_url}
                  alt="Post attachment"
                  style={{
                    width: "100%",
                    borderRadius: 12,
                    marginTop: 8,
                    border: "1px solid var(--border)"
                  }}
                />
              ) : null}
              <div className="note">
                {post.author_name ?? "Teacher"} ·{" "}
                {new Date(post.created_at).toLocaleString()}
              </div>
              {userId && post.author_id === userId ? (
                <div className="actions">
                  {editingId === post.id ? null : (
                    <button
                      className="button secondary"
                      onClick={() => startEdit(post)}
                    >
                      Edit
                    </button>
                  )}
                  <button
                    className="button secondary"
                    onClick={() => deletePost(post.id)}
                  >
                    Delete
                  </button>
                </div>
              ) : null}
              <div className="panel" style={{ background: "#f9f7f2", marginTop: 10 }}>
                <div className="actions">
                  <div className="note">Comments</div>
                  <button
                    className="button secondary"
                    onClick={() =>
                      setCommentsCollapsed((prev) => ({
                        ...prev,
                        [post.id]: !prev[post.id]
                      }))
                    }
                  >
                    {commentsCollapsed[post.id] ? "Expand" : "Collapse"}
                  </button>
                </div>
                {commentsCollapsed[post.id] ? null : (
                  <>
                    {(commentsByPost[post.id] ?? []).length === 0 ? (
                      <div className="note">No comments yet.</div>
                    ) : (
                      (commentsByPost[post.id] ?? []).map((comment) => (
                        <div key={comment.id} className="feed-item">
                          {commentEditingId === comment.id ? (
                            <div className="stack">
                              <textarea
                                className="textarea"
                                value={commentEditing[comment.id] ?? ""}
                                onChange={(event) =>
                                  setCommentEditing((prev) => ({
                                    ...prev,
                                    [comment.id]: event.target.value
                                  }))
                                }
                              />
                              <div className="actions">
                                <button
                                  className="button secondary"
                                  onClick={() => saveEditComment(comment.id, post.id)}
                                >
                                  Save
                                </button>
                                <button
                                  className="button secondary"
                                  onClick={cancelEditComment}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>{comment.body}</div>
                          )}
                          <div className="note">
                            {comment.author_name ?? "Teacher"} ·{" "}
                            {new Date(comment.created_at).toLocaleString()}
                          </div>
                          {userId && comment.author_id === userId ? (
                            <div className="actions">
                              {commentEditingId === comment.id ? null : (
                                <button
                                  className="button secondary"
                                  onClick={() => startEditComment(comment)}
                                >
                                  Edit
                                </button>
                              )}
                              <button
                                className="button secondary"
                                onClick={() => deleteComment(comment.id, post.id)}
                              >
                                Delete
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))
                    )}
                    <div className="stack">
                      <textarea
                        className="textarea"
                        placeholder="Add a comment..."
                        value={commentDrafts[post.id] ?? ""}
                        onChange={(event) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: event.target.value
                          }))
                        }
                      />
                      <div className="actions">
                        <button
                          className="button secondary"
                          onClick={() => addComment(post.id)}
                        >
                          Post comment
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      {deleteStatus ? <div className="note">{deleteStatus}</div> : null}
    </div>
  );
}
