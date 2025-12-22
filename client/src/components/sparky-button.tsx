import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Sparkles, 
  Send, 
  Loader2,
  AlertTriangle,
  Dog,
  Bot,
  X,
  Calendar,
  CalendarX,
  Clock,
  Search,
  Users,
  PawPrint
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SparkyConversation, SparkyMessage } from "@shared/schema";

interface ConversationWithMessages extends SparkyConversation {
  messages: SparkyMessage[];
}

const quickActions = [
  { id: "create-appt", label: "Create Appointment", icon: Calendar, prompt: "I want to create a new appointment. Can you help me find the client and pet first?" },
  { id: "cancel-appt", label: "Cancel Appointment", icon: CalendarX, prompt: "I need to cancel an appointment. Can you show me today's schedule so I can identify which one?" },
  { id: "request-timeoff", label: "Request Time Off", icon: Clock, prompt: "I need to request time off for a staff member. Can you show me the list of staff first?" },
  { id: "find-client", label: "Find Client", icon: Search, prompt: "Help me find a client" },
  { id: "view-schedule", label: "View Today's Schedule", icon: Users, prompt: "Show me today's appointments" },
  { id: "find-pet", label: "Find Pet", icon: PawPrint, prompt: "Help me find a pet" },
];

export function SparkyButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: activeConversation, isLoading: isLoadingMessages } = useQuery<ConversationWithMessages>({
    queryKey: ["/api/sparky/conversations", conversationId],
    queryFn: async () => {
      const res = await fetch(`/api/sparky/conversations/${conversationId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return res.json();
    },
    enabled: !!conversationId && isOpen,
  });

  const createConversationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/sparky/conversations", { title: "New Chat" });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sparky/conversations"] });
      setConversationId(data.id);
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages, streamingContent]);

  useEffect(() => {
    if (isOpen && !conversationId) {
      createConversationMutation.mutate();
    }
  }, [isOpen]);

  const handleSendMessage = async (messageContent?: string) => {
    const content = messageContent || input.trim();
    if (!content || !conversationId || isStreaming) return;

    setInput("");
    setIsStreaming(true);
    setStreamingContent("");
    setPendingUserMessage(content);

    try {
      const response = await fetch(`/api/sparky/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        credentials: "include",
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let streamContent = "";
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
                  streamContent += data.content;
                  setStreamingContent(streamContent);
                }
                if (data.done) {
                  await queryClient.invalidateQueries({ 
                    queryKey: ["/api/sparky/conversations", conversationId] 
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

  const handleQuickAction = (prompt: string) => {
    handleSendMessage(prompt);
  };

  const formatTime = (date: Date | string | null) => {
    if (!date) return "";
    return new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleNewChat = () => {
    setConversationId(null);
    createConversationMutation.mutate();
  };

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg z-50"
        data-testid="button-sparky-launcher"
      >
        <Dog className="h-6 w-6 text-white" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[500px] h-[600px] flex flex-col p-0 gap-0">
          <DialogHeader className="px-4 py-3 border-b shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center">
                  <Dog className="h-4 w-4 text-white" />
                </div>
                <div>
                  <DialogTitle className="text-base flex items-center gap-2">
                    Sparky
                    <Sparkles className="h-4 w-4 text-amber-500" />
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground">AI Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNewChat}
                  disabled={createConversationMutation.isPending}
                  className="text-xs"
                  data-testid="button-new-sparky-chat"
                >
                  New Chat
                </Button>
              </div>
            </div>
            <Alert className="mt-2 border-amber-200 bg-amber-50 py-2">
              <AlertTriangle className="h-3 w-3 text-amber-600" />
              <AlertDescription className="text-[10px] text-amber-700">
                <strong>Experimental AI</strong> - May not be permanent in future updates.
              </AlertDescription>
            </Alert>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col">
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {isLoadingMessages || createConversationMutation.isPending ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : activeConversation?.messages?.length === 0 && !streamingContent && !pendingUserMessage ? (
                  <div className="space-y-4">
                    <div className="text-center py-4">
                      <Bot className="h-10 w-10 mx-auto mb-2 text-amber-400" />
                      <p className="text-sm text-muted-foreground">
                        Hi! I'm Sparky. How can I help you today?
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {quickActions.map((action) => (
                        <Button
                          key={action.id}
                          variant="outline"
                          size="sm"
                          className="h-auto py-2 px-3 flex items-center gap-2 justify-start text-left"
                          onClick={() => handleQuickAction(action.prompt)}
                          disabled={isStreaming}
                          data-testid={`button-quick-action-${action.id}`}
                        >
                          <action.icon className="h-4 w-4 shrink-0 text-amber-500" />
                          <span className="text-xs">{action.label}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {activeConversation?.messages?.map((message) => (
                      <div
                        key={message.id}
                        className={cn(
                          "flex gap-2",
                          message.role === "user" ? "justify-end" : "justify-start"
                        )}
                        data-testid={`sparky-message-${message.id}`}
                      >
                        {message.role === "assistant" && (
                          <div className="w-6 h-6 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center shrink-0">
                            <Dog className="h-3 w-3 text-white" />
                          </div>
                        )}
                        <div
                          className={cn(
                            "max-w-[80%] rounded-xl px-3 py-2",
                            message.role === "user"
                              ? "bg-primary text-primary-foreground"
                              : "bg-slate-100 text-slate-800"
                          )}
                        >
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <p className={cn(
                            "text-[9px] mt-1 opacity-50",
                            message.role === "user" ? "text-right" : "text-left"
                          )}>
                            {formatTime(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {pendingUserMessage && (
                      <div className="flex gap-2 justify-end">
                        <div className="max-w-[80%] rounded-xl px-3 py-2 bg-primary text-primary-foreground">
                          <p className="text-sm whitespace-pre-wrap">{pendingUserMessage}</p>
                          <p className="text-[9px] mt-1 opacity-50 text-right">Sending...</p>
                        </div>
                      </div>
                    )}
                    {(streamingContent || isStreaming) && (
                      <div className="flex gap-2 justify-start">
                        <div className="w-6 h-6 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center shrink-0">
                          <Dog className="h-3 w-3 text-white" />
                        </div>
                        <div className="max-w-[80%] rounded-xl px-3 py-2 bg-slate-100 text-slate-800">
                          {streamingContent ? (
                            <p className="text-sm whitespace-pre-wrap">{streamingContent}</p>
                          ) : (
                            <p className="text-sm text-muted-foreground">Thinking...</p>
                          )}
                          <Loader2 className="h-3 w-3 animate-spin mt-1 text-amber-500" />
                        </div>
                      </div>
                    )}
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          </div>

          <div className="p-3 border-t shrink-0">
            <div className="flex gap-2">
              <Input
                placeholder="Ask Sparky anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isStreaming || !conversationId}
                className="flex-1 text-sm"
                data-testid="input-sparky-message"
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || isStreaming || !conversationId}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                data-testid="button-sparky-send"
              >
                {isStreaming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
