import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Building, 
  Users, 
  CreditCard, 
  Mail, 
  Ticket, 
  Settings,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";

const newsletterSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subject: z.string().min(1, "Subject is required"),
  content: z.string().min(1, "Content is required"),
  targetOrganizations: z.array(z.number()).optional(),
});

const ticketResponseSchema = z.object({
  message: z.string().min(1, "Message is required"),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
});

export default function SuperAdminPage() {
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [newsletterDialog, setNewsletterDialog] = useState(false);

  const newsletterForm = useForm<z.infer<typeof newsletterSchema>>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: {
      title: "",
      subject: "",
      content: "",
      targetOrganizations: [],
    },
  });

  const ticketForm = useForm<z.infer<typeof ticketResponseSchema>>({
    resolver: zodResolver(ticketResponseSchema),
    defaultValues: {
      message: "",
      status: "open",
    },
  });

  // Fetch organizations
  const { data: organizations = [] } = useQuery({
    queryKey: ["/api/super-admin/organizations"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/super-admin/organizations");
      return response.json();
    },
  });

  // Fetch tickets
  const { data: tickets = [] } = useQuery({
    queryKey: ["/api/super-admin/tickets"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/super-admin/tickets");
      return response.json();
    },
  });

  // Fetch newsletter campaigns
  const { data: campaigns = [] } = useQuery({
    queryKey: ["/api/super-admin/newsletters"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/super-admin/newsletters");
      return response.json();
    },
  });

  // Update organization subscription
  const updateSubscriptionMutation = useMutation({
    mutationFn: async ({ orgId, plan, status }: { orgId: number; plan: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/super-admin/organizations/${orgId}/subscription`, {
        subscriptionPlan: plan,
        subscriptionStatus: status,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Subscription updated",
        description: "Organization subscription has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/organizations"] });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update subscription",
        variant: "destructive",
      });
    },
  });

  // Send newsletter
  const sendNewsletterMutation = useMutation({
    mutationFn: async (data: z.infer<typeof newsletterSchema>) => {
      const response = await apiRequest("POST", "/api/super-admin/newsletters", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Newsletter sent",
        description: "Newsletter has been sent successfully",
      });
      setNewsletterDialog(false);
      newsletterForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/newsletters"] });
    },
    onError: (error: any) => {
      toast({
        title: "Send failed",
        description: error.message || "Failed to send newsletter",
        variant: "destructive",
      });
    },
  });

  // Respond to ticket
  const respondToTicketMutation = useMutation({
    mutationFn: async (data: z.infer<typeof ticketResponseSchema>) => {
      const response = await apiRequest("POST", `/api/super-admin/tickets/${selectedTicket.id}/respond`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Response sent",
        description: "Your response has been sent successfully",
      });
      ticketForm.reset();
      setSelectedTicket(null);
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/tickets"] });
    },
    onError: (error: any) => {
      toast({
        title: "Response failed",
        description: error.message || "Failed to send response",
        variant: "destructive",
      });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "trial": return <Clock className="h-4 w-4 text-blue-500" />;
      case "suspended": return <AlertCircle className="h-4 w-4 text-orange-500" />;
      case "canceled": return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "trial": return "bg-blue-100 text-blue-800";
      case "suspended": return "bg-orange-100 text-orange-800";
      case "canceled": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const stats = {
    totalOrganizations: organizations.length,
    activeOrganizations: organizations.filter((org: any) => org.subscriptionStatus === "active").length,
    trialOrganizations: organizations.filter((org: any) => org.subscriptionStatus === "trial").length,
    openTickets: tickets.filter((ticket: any) => ticket.status === "open").length,
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Super Admin Dashboard</h1>
        <Badge variant="outline" className="bg-purple-100 text-purple-800">
          Platform Administrator
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Organizations</p>
                <p className="text-2xl font-bold">{stats.totalOrganizations}</p>
              </div>
              <Building className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Subscriptions</p>
                <p className="text-2xl font-bold">{stats.activeOrganizations}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Trial Organizations</p>
                <p className="text-2xl font-bold">{stats.trialOrganizations}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open Tickets</p>
                <p className="text-2xl font-bold">{stats.openTickets}</p>
              </div>
              <Ticket className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="organizations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="organizations">Organizations</TabsTrigger>
          <TabsTrigger value="tickets">Helpdesk</TabsTrigger>
          <TabsTrigger value="newsletter">Newsletter</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="organizations">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Organization Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {organizations.map((org: any) => (
                    <TableRow key={org.id}>
                      <TableCell className="font-medium">{org.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{org.industry}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(org.subscriptionStatus)}
                          <Badge className={getStatusColor(org.subscriptionStatus)}>
                            {org.subscriptionStatus}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{org.subscriptionPlan}</Badge>
                      </TableCell>
                      <TableCell>{org.userCount || 0}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Select
                            value={org.subscriptionStatus}
                            onValueChange={(value) => 
                              updateSubscriptionMutation.mutate({
                                orgId: org.id,
                                plan: org.subscriptionPlan,
                                status: value,
                              })
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="trial">Trial</SelectItem>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="suspended">Suspended</SelectItem>
                              <SelectItem value="canceled">Canceled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tickets">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="h-5 w-5" />
                Helpdesk Tickets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.map((ticket: any) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">{ticket.title}</TableCell>
                      <TableCell>{ticket.organization?.name || "Platform"}</TableCell>
                      <TableCell>
                        <Badge variant={ticket.priority === "high" ? "destructive" : "outline"}>
                          {ticket.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ticket.status === "open" ? "destructive" : "outline"}>
                          {ticket.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm" 
                          onClick={() => setSelectedTicket(ticket)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="newsletter">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Newsletter Management
              </CardTitle>
              <Dialog open={newsletterDialog} onOpenChange={setNewsletterDialog}>
                <DialogTrigger asChild>
                  <Button>Create Campaign</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Create Newsletter Campaign</DialogTitle>
                  </DialogHeader>
                  <Form {...newsletterForm}>
                    <form onSubmit={newsletterForm.handleSubmit((data) => sendNewsletterMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={newsletterForm.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Campaign Title</FormLabel>
                            <FormControl>
                              <Input placeholder="Monthly Update" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={newsletterForm.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Subject</FormLabel>
                            <FormControl>
                              <Input placeholder="Pet Scheduler Pro Updates" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={newsletterForm.control}
                        name="content"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Content</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Newsletter content..." 
                                rows={8}
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setNewsletterDialog(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={sendNewsletterMutation.isPending}>
                          {sendNewsletterMutation.isPending ? "Sending..." : "Send Newsletter"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((campaign: any) => (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium">{campaign.title}</TableCell>
                      <TableCell>{campaign.subject}</TableCell>
                      <TableCell>
                        {campaign.sentAt ? (
                          <Badge className="bg-green-100 text-green-800">Sent</Badge>
                        ) : (
                          <Badge variant="outline">Draft</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(campaign.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Platform Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Platform configuration and settings will be available here.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Ticket Response Dialog */}
      {selectedTicket && (
        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Ticket: {selectedTicket.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Description:</p>
                <p>{selectedTicket.description}</p>
              </div>
              <Form {...ticketForm}>
                <form onSubmit={ticketForm.handleSubmit((data) => respondToTicketMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={ticketForm.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Response</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Your response..." 
                            rows={4}
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={ticketForm.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Update Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setSelectedTicket(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={respondToTicketMutation.isPending}>
                      {respondToTicketMutation.isPending ? "Sending..." : "Send Response"}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}