"use client";

import { useState, useCallback } from "react";
import {
  MessageSquareText,
  BarChart3,
  Shield,
  Heart,
  Zap,
  Activity,
} from "lucide-react";
import { FileUpload } from "@/components/file-upload";
import { AnalysisDashboard } from "@/components/analysis-dashboard";
import { parseWhatsAppChat } from "@/lib/whatsapp-parser";
import { analyzeChat } from "@/lib/chat-analyzer";
import type { AnalysisResult } from "@/lib/whatsapp-parser";

const FEATURES = [
  {
    icon: BarChart3,
    title: "Activity Insights",
    description:
      "Track message frequency, peak hours, and daily patterns across your group.",
  },
  {
    icon: Heart,
    title: "Emotion Analysis",
    description:
      "Understand the emotional tone with joy, anger, sadness, and love detection.",
  },
  {
    icon: Shield,
    title: "Toxicity Detection",
    description:
      "Identify harmful content and toxic behavior patterns per member.",
  },
  {
    icon: Zap,
    title: "Spam Scanning",
    description:
      "Detect spam messages, forwarded content, and suspicious link sharing.",
  },
  {
    icon: Activity,
    title: "Health Score",
    description:
      "Get a comprehensive group health score based on all key metrics combined.",
  },
  {
    icon: MessageSquareText,
    title: "Member Stats",
    description:
      "Detailed per-member breakdown of messages, words, media, and engagement.",
  },
];

export default function HomePage() {
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const handleFileLoaded = useCallback(async (content: string, name: string) => {
    setIsLoading(true);
    setFileName(name);

    setTimeout(() => {
      (async () => {
        try {
          const messages = parseWhatsAppChat(content);

          // 🔥 AI CALL AFTER UPLOAD
          const aiRes = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages }),
          });

          const aiData = await aiRes.json();

          // Existing local analysis
          const result = analyzeChat(messages);

          // Merge AI result into analysis result
          setAnalysisResult({
            ...result,
            ai: aiData,
          });
        } catch (err) {
          console.error("Analysis failed:", err);
          setAnalysisResult(null);
        } finally {
          setIsLoading(false);
        }
      })();
    }, 100);
  }, []);

  const handleReset = useCallback(() => {
    setAnalysisResult(null);
    setFileName("");
  }, []);

  if (analysisResult) {
    return (
      <AnalysisDashboard
        result={analysisResult}
        fileName={fileName}
        onReset={handleReset}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">
              WhatsApp Analyzer
            </span>
          </div>
          <span className="text-xs text-muted-foreground font-mono">v1.1 (AI)</span>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-16 pb-12 lg:px-8 lg:pt-24 lg:pb-16">
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            100% private, processed in your browser
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Analyze Your WhatsApp{" "}
            <span className="text-primary">Group Chats (AI)</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base text-muted-foreground leading-relaxed lg:text-lg">
            Upload your exported WhatsApp chat and get instant analytics +
            AI-powered insights like sentiment, toxicity, and summaries.
          </p>

          <div className="mt-10 w-full max-w-xl">
            <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-6 lg:px-8">
          <p className="text-center text-xs text-muted-foreground">
            Your data never leaves your browser. AI analysis runs locally / via
            API.
          </p>
        </div>
      </footer>
    </div>
  );
}
