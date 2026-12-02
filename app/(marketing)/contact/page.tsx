"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    institution: "",
    message: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }
    setSubmitted(true);
    toast.success("Inquiry recorded. Thank you for reaching out!");
  }

  return (
    <div className="py-16 sm:py-20 bg-[#F8FAFC]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Contact StudyHub
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F172A]">
                Get in touch with our team
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                Have questions about onboarding your university, academic department structures, or platform security? Send us a message or reach us directly.
              </p>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-[#2563EB] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">Email</p>
                  <p className="text-sm text-[#64748B]">hello@studyhub.edu.pk</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-[#F97316] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">Phone</p>
                  <p className="text-sm text-[#64748B]">+92 51 800 4520</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#2563EB] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">Location</p>
                  <p className="text-sm text-[#64748B]">Islamabad, Pakistan</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Send us a message</CardTitle>
                <CardDescription>
                  Share your institution details and how we can assist your academic team.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {submitted ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      Message received
                    </h3>
                    <p className="text-sm text-[#475569]">
                      Thank you, {form.name}. You can also register your institution immediately using the Register Institution flow.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSubmitted(false);
                        setForm({ name: "", email: "", institution: "", message: "" });
                      }}
                    >
                      Send another message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Your name</Label>
                        <Input
                          id="name"
                          placeholder="Full name"
                          value={form.name}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, name: e.target.value }))
                          }
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="name@institution.edu.pk"
                          value={form.email}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, email: e.target.value }))
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="institution">Institution / Department (optional)</Label>
                      <Input
                        id="institution"
                        placeholder="University or College name"
                        value={form.institution}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, institution: e.target.value }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea
                        id="message"
                        placeholder="Tell us about your academic setup or questions..."
                        value={form.message}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, message: e.target.value }))
                        }
                        required
                      />
                    </div>

                    <Button type="submit" className="w-full sm:w-auto">
                      <Send className="h-4 w-4" />
                      Send Message
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
