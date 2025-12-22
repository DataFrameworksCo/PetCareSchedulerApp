import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Sparkles, 
  Send, 
  Plus, 
  Trash2, 
  MessageSquare, 
  Loader2,
  AlertTriangle,
  Dog,
  Bot
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SparkyConversation, SparkyMessage } from "@shared/schema";

interface ConversationWithMessages extends SparkyConversation {
  messages: SparkyMessage[];
}

export default function SparkyAI() {
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading: isLoadingConversations } = useQuery<SparkyConversation[]>({
    queryKey: ["/api/sparky/conversations"],
  });

  const { data: activeConversation, isLoading: isLoadingMessages } = useQuery<ConversationWithMessages>({
    queryKey: ["/api/sparky/conversations", selectedConversationId],
    queryFn: async () => {
      const res = await fetch(`/api/sparky/conversations/${selectedConversationId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return res.json();
    },
    enabled: !!selectedConversationId,
  });

  const createConversationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/sparky/conversations", { title: "New Chat" });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sparky/conversations"] });
      setSelectedConversationId(data.id);
    },
  });

  const deleteConversationMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/sparky/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sparky/conversations"] });
      if (selectedConversationId === deleteConversationMutation.variables) {
        setSelectedConversationId(null);
      }
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages, streamingContent]);

  const handleSendMessage = async () => {
    if (!input.trim() || !selectedConversationId || isStreaming) return;

    const userMessage = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");
    setPendingUserMessage(userMessage);

    try {
      const response = await fetch(`/api/sparky/conversations/${selectedConversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
        credentials: "include",
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let content = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.content) {
                  content += data.content;
                  setStreamingContent(content);
                }
                if (data.done) {
                  await queryClient.invalidateQueries({ 
                    queryKey: ["/api/sparky/conversations", selectedConversationId] 
                  });
                  setPendingUserMessage(null);
                  setStreamingContent("");
                }
              } catch (e) {
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setPendingUserMessage(null);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date | string | null) => {
    if (!date) return "";
    return new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex h-[calc(100vh-120px)] gap-4" data-testid="sparky-ai-page">
      <Card className="w-80 shrink-0 flex flex-col">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-amber-500" />
              Sparky
            </CardTitle>
            <Button
              size="sm"
              onClick={() => createConversationMutation.mutate()}
              disabled={createConversationMutation.isPending}
              data-testid="button-new-chat"
            >
              <Plus className="h-4 w-4 mr-1" />
              New
            </Button>
          </div>
          <Alert className="mt-3 border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-xs text-amber-700">
              <strong>Sparky is an experimental AI</strong> - This may not be a permanent feature in future updates.
            </AlertDescription>
          </Alert>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full">
            <div className="px-4 pb-4 space-y-2">
              {isLoadingConversations ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  No conversations yet
                </div>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors group",
                      selectedConversationId === conv.id
                        ? "bg-primary/10 border border-primary/20"
                        : "hover:bg-slate-100"
                    )}
                    onClick={() => setSelectedConversationId(conv.id)}
                    data-testid={`conversation-item-${conv.id}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageSquare className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate text-sm">{conv.title}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversationMutation.mutate(conv.id);
                      }}
                      data-testid={`button-delete-conversation-${conv.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card className="flex-1 flex flex-col">
        {!selectedConversationId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-100 to-orange-100 rounded-full flex items-center justify-center mb-4">
              <Dog className="h-10 w-10 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Meet Sparky!</h2>
            <p className="text-muted-foreground max-w-md mb-6">
              Your AI assistant for managing appointments, answering questions about your pet grooming business, 
              and helping you get things done faster.
            </p>
            <Button
              onClick={() => createConversationMutation.mutate()}
              disabled={createConversationMutation.isPending}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
              data-testid="button-start-chatting"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Start Chatting
            </Button>
          </div>
        ) : (
          <>
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center">
                  <Dog className="h-4 w-4 text-white" />
                </div>
                <div>
                  <CardTitle className="text-base">
                    {activeConversation?.title || "Sparky Chat"}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    AI Assistant for Pet Scheduler Pro
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-4">
                  {isLoadingMessages ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : activeConversation?.messages?.length === 0 && !streamingContent && !pendingUserMessage ? (
                    <div className="text-center py-8">
                      <Bot className="h-12 w-12 mx-auto mb-3 text-amber-400" />
                      <p className="text-muted-foreground">
                        Hi! I'm Sparky. Ask me anything about managing your pet grooming business!
                      </p>
                    </div>
                  ) : (
                    <>
                      {activeConversation?.messages?.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            "flex gap-3",
                            message.role === "user" ? "justify-end" : "justify-start"
                          )}
                          data-testid={`message-${message.id}`}
                        >
                          {message.role === "assistant" && (
                            <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center shrink-0">
                              <Dog className="h-4 w-4 text-white" />
                            </div>
                          )}
                          <div
                            className={cn(
                              "max-w-[70%] rounded-2xl px-4 py-2.5",
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-slate-100 text-slate-800"
                            )}
                          >
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                            <p className={cn(
                              "text-[10px] mt-1 opacity-60",
                              message.role === "user" ? "text-right" : "text-left"
                            )}>
                              {formatTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                      {pendingUserMessage && (
                        <div className="flex gap-3 justify-end">
                          <div className="max-w-[70%] rounded-2xl px-4 py-2.5 bg-primary text-primary-foreground">
                            <p className="text-sm whitespace-pre-wrap">{pendingUserMessage}</p>
                            <p className="text-[10px] mt-1 opacity-60 text-right">Sending...</p>
                          </div>
                        </div>
                      )}
                      {(streamingContent || isStreaming) && (
                        <div className="flex gap-3 justify-start">
                          <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center shrink-0">
                            <Dog className="h-4 w-4 text-white" />
                          </div>
                          <div className="max-w-[70%] rounded-2xl px-4 py-2.5 bg-slate-100 text-slate-800">
                            {streamingContent ? (
                              <p className="text-sm whitespace-pre-wrap">{streamingContent}</p>
                            ) : (
                              <p className="text-sm text-muted-foreground">Thinking...</p>
                            )}
                            <Loader2 className="h-3 w-3 animate-spin mt-2 text-amber-500" />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>
            </CardContent>
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  placeholder="Ask Sparky anything..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isStreaming}
                  className="flex-1"
                  data-testid="input-message"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isStreaming}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  data-testid="button-send-message"
                >
                  {isStreaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
