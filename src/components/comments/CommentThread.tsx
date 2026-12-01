'use client';
import { useWorkspaceFormat } from '@/hooks/useWorkspaceFormat';

import { useState } from 'react';
import { useEntityComments, useCreateComment, useDeleteComment } from '@/hooks/useComments';
import { useAuthStore } from '@/stores/authStore';
import Button from '@/components/ui/Button';
import { MessageSquare, Reply, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface CommentThreadProps {
  entityType: string;
  entityId: string;
}

export default function CommentThread({ entityType, entityId }: CommentThreadProps) {
  const { formatDate } = useWorkspaceFormat();
  const { user } = useAuthStore();
  const { data: comments, isLoading } = useEntityComments(entityType, entityId);
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();

  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());



  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    createComment.mutate(
      {
        content: newComment.trim(),
        entityId,
        entityType,
      },
      {
        onSuccess: () => setNewComment(''),
      }
    );
  };

  const handleReply = (parentId: string) => {
    if (!replyContent.trim()) return;
    createComment.mutate(
      {
        content: replyContent.trim(),
        entityId,
        entityType,
        parentId,
      },
      {
        onSuccess: () => {
          setReplyContent('');
          setReplyTo(null);
          setExpandedReplies((prev) => new Set(prev).add(parentId));
        },
      }
    );
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this comment?')) return;
    deleteComment.mutate(id);
  };

  const toggleReplies = (id: string) => {
    setExpandedReplies((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const topLevelComments = comments?.items?.filter((c) => !c.parentId) || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* New Comment */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">Add a comment</label>
          <textarea
            rows={3}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Write your comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" isLoading={createComment.isPending} disabled={!newComment.trim()}>
            <MessageSquare className="mr-2 h-4 w-4" />
            Post Comment
          </Button>
        </div>
      </form>

      {/* Comments List */}
      <div className="space-y-4">
        {topLevelComments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No comments yet. Be the first to comment!</p>
          </div>
        ) : (
          topLevelComments.map((comment) => {
            const replies = comments?.items?.filter((c) => c.parentId === comment._id) || [];
            const isExpanded = expandedReplies.has(comment._id);

            return (
              <div key={comment._id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-brand text-sm font-medium">
                      {comment.createdByName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{comment.createdByName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(comment.createdAt, true)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {user?._id === comment.createdBy && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleDelete(comment._id)}
                      >
                        <Trash2 className="h-3 w-3 text-danger" />
                      </Button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm text-foreground whitespace-pre-wrap">{comment.content}</p>

                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={() => setReplyTo(replyTo === comment._id ? null : comment._id)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Reply className="h-3 w-3" />
                    Reply
                  </button>
                  {replies.length > 0 && (
                    <button
                      onClick={() => toggleReplies(comment._id)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                    </button>
                  )}
                </div>

                {/* Reply Form */}
                {replyTo === comment._id && (
                  <div className="mt-3 pl-4 border-l-2 border-border">
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        placeholder="Write a reply..."
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setReplyTo(null)}>
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          isLoading={createComment.isPending}
                          onClick={() => handleReply(comment._id)}
                          disabled={!replyContent.trim()}
                        >
                          Reply
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Replies */}
                {isExpanded && replies.length > 0 && (
                  <div className="mt-3 space-y-3 pl-4 border-l-2 border-border">
                    {replies.map((reply) => (
                      <div key={reply._id} className="rounded-md bg-muted/50 p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-brand text-xs font-medium">
                              {reply.createdByName?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">{reply.createdByName}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatDate(reply.createdAt, true)}
                              </p>
                            </div>
                          </div>
                          {user?._id === reply.createdBy && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => handleDelete(reply._id)}
                            >
                              <Trash2 className="h-3 w-3 text-danger" />
                            </Button>
                          )}
                        </div>
                        <p className="mt-2 text-sm text-foreground whitespace-pre-wrap">{reply.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}