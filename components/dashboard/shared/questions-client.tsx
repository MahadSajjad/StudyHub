"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageSquare, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

export interface QuestionThreadItem {
  id: string;
  subject_id: string;
  class_id: string;
  student_id: string;
  title: string;
  body: string;
  is_resolved: boolean;
  created_at: string;
  studentName: string;
  subjectLabel: string;
  classLabel: string;
  replies: {
    id: string;
    author_id: string;
    authorName: string;
    authorRole: string;
    body: string;
    created_at: string;
  }[];
}

interface SubjectClassOption {
  key: string;
  subjectId: string;
  classId: string;
  label: string;
}

export function QuestionsClient({
  questions,
  role,
  options = [],
  showHeader = true,
}: {
  questions: QuestionThreadItem[];
  role: "teacher" | "student";
  options?: SubjectClassOption[];
  showHeader?: boolean;
}) {
  const router = useRouter();
  const [selectedPair, setSelectedPair] = useState(options[0]?.key || "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const optionMap = useMemo(
    () => new Map(options.map((o) => [o.key, o])),
    [options]
  );

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const opt = optionMap.get(selectedPair);
    if (!opt) {
      toast.error("Select a subject first");
      return;
    }
    setPosting(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "question",
          payload: {
            subjectId: opt.subjectId,
            classId: opt.classId,
            title,
            body,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to post question");
        return;
      }
      setTitle("");
      setBody("");
      toast.success("Question posted");
      router.refresh();
    } catch {
      toast.error("Failed to post question");
    } finally {
      setPosting(false);
    }
  }

  async function handleReply(questionId: string) {
    const text = (replyDrafts[questionId] || "").trim();
    if (!text) return;
    setPosting(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          payload: { questionId, body: text },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to post reply");
        return;
      }
      setReplyDrafts((p) => ({ ...p, [questionId]: "" }));
      toast.success("Reply posted");
      router.refresh();
    } catch {
      toast.error("Failed to reply");
    } finally {
      setPosting(false);
    }
  }

  async function handleToggleResolved(q: QuestionThreadItem) {
    const res = await fetch("/api/questions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        isResolved: !q.is_resolved,
      }),
    });
    if (res.ok) {
      toast.success(!q.is_resolved ? "Marked resolved" : "Reopened question");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {showHeader ? (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Subject Q&amp;A Threads
          </h1>
          <p className="text-sm text-[#64748B]">
            {role === "teacher"
              ? "Respond to student questions across your assigned subjects."
              : "Ask subject-specific questions and read responses from your assigned faculty."}
          </p>
        </div>
      ) : null}

      {role === "student" && options.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ask a Subject Question</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAsk} className="space-y-3">
              {options.length > 1 ? (
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Select value={selectedPair} onValueChange={setSelectedPair}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((o) => (
                        <SelectItem key={o.key} value={o.key}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label>Question Title</Label>
                <Input
                  placeholder="Clarification on topic or assignment..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Details</Label>
                <Textarea
                  placeholder="Describe your question clearly..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" size="sm" disabled={posting}>
                <Plus className="h-4 w-4" />
                {posting ? "Posting..." : "Post Question"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {questions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No questions yet"
          description="Subject discussions and answers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <Card key={q.id}>
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{q.subjectLabel}</Badge>
                      <Badge variant="outline">{q.classLabel}</Badge>
                      <Badge variant={q.is_resolved ? "success" : "warning"}>
                        {q.is_resolved ? "Resolved" : "Open"}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A] pt-1">
                      {q.title}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Asked by {q.studentName} · {formatDateTime(q.created_at)}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleResolved(q)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {q.is_resolved ? "Reopen" : "Mark Resolved"}
                  </Button>
                </div>

                <p className="text-sm text-[#475569] whitespace-pre-line">{q.body}</p>

                {q.replies.length > 0 ? (
                  <div className="space-y-2 border-l-2 border-[#E2E8F0] pl-4">
                    {q.replies.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0F172A]">
                            {rep.authorName}{" "}
                            {rep.authorRole === "teacher" ? (
                              <Badge variant="default" className="ml-1 text-[10px]">
                                Faculty
                              </Badge>
                            ) : null}
                          </span>
                          <span className="text-[#64748B]">
                            {formatDateTime(rep.created_at)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-[#475569]">{rep.body}</p>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex gap-2 pt-1">
                  <Input
                    placeholder="Write a reply..."
                    value={replyDrafts[q.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={posting || !(replyDrafts[q.id] || "").trim()}
                    onClick={() => handleReply(q.id)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Reply
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
