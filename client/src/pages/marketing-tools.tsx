import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Mail, 
  Plus, 
  Users, 
  Gift, 
  Send, 
  Eye,
  BarChart3,
  Target,
  Heart,
  Share2,
  Star,
  TrendingUp
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { EmailCampaign, ClientReferral, ClientReview } from "@shared/schema";

interface MarketingData {
  campaigns: EmailCampaign[];
  referrals: ClientReferral[];
  reviews: ClientReview[];
  stats: {
    totalCampaigns: number;
    totalReferrals: number;
    averageRating: number;
    emailOpenRate: number;
    conversionRate: number;
  };
}

export default function MarketingToolsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("campaigns");
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);

  const { data: marketingData, isLoading } = useQuery<MarketingData>({
    queryKey: ["/api/marketing"],
  });

  const createCampaignMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/marketing/campaigns", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/marketing"] });
      setShowCreateCampaign(false);
      toast({
        title: "Campaign created",
        description: "Email campaign created successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating campaign",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendCampaignMutation = useMutation({
    mutationFn: async (campaignId: number) => {
      const response = await apiRequest("POST", `/api/marketing/campaigns/${campaignId}/send`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/marketing"] });
      toast({
        title: "Campaign sent",
        description: "Email campaign sent successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error sending campaign",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getCampaignStatusColor = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-100 text-gray-800";
      case "scheduled": return "bg-blue-100 text-blue-800";
      case "sent": return "bg-green-100 text-green-800";
      case "failed": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getReferralStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-green-100 text-green-800";
      case "expired": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Marketing & Growth</h1>
          <p className="text-muted-foreground">
            Email campaigns, referrals, and customer review management
          </p>
        </div>
        <Button onClick={() => setShowCreateCampaign(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Campaign
        </Button>
      </div>

      {/* Marketing Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Campaigns</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{marketingData?.stats.totalCampaigns || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Email Open Rate</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(marketingData?.stats.emailOpenRate || 0).toFixed(1)}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Referrals</CardTitle>
            <Share2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{marketingData?.stats.totalReferrals || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(marketingData?.stats.averageRating || 0).toFixed(1)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(marketingData?.stats.conversionRate || 0).toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div className="border-b">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: "campaigns", label: "Email Campaigns", icon: Mail },
            { id: "referrals", label: "Referrals", icon: Gift },
            { id: "reviews", label: "Reviews", icon: Star },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-gray-300"
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Email Campaigns Tab */}
      {activeTab === "campaigns" && (
        <div className="space-y-4">
          {marketingData?.campaigns?.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Mail className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No email campaigns</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Create your first email campaign to engage with clients
                </p>
                <Button onClick={() => setShowCreateCampaign(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Campaign
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {marketingData?.campaigns?.map((campaign) => (
                <Card key={campaign.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <CardTitle>{campaign.name}</CardTitle>
                        <CardDescription>{campaign.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getCampaignStatusColor(campaign.status)}>
                          {campaign.status}
                        </Badge>
                        <Badge variant="outline">
                          {campaign.targetAudience}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Recipients</p>
                        <p className="text-lg font-semibold">{campaign.recipientCount || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Open Rate</p>
                        <p className="text-lg font-semibold">{campaign.openRate || 0}%</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Click Rate</p>
                        <p className="text-lg font-semibold">{campaign.clickRate || 0}%</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Created</p>
                        <p className="text-sm">
                          {new Date(campaign.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {campaign.scheduledFor && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <p className="text-sm font-medium text-blue-900">Scheduled For</p>
                        <p className="text-sm text-blue-700">
                          {new Date(campaign.scheduledFor).toLocaleString()}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t">
                      <div className="text-sm text-muted-foreground">
                        {campaign.sentAt && (
                          <span>Sent: {new Date(campaign.sentAt).toLocaleString()}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          Preview
                        </Button>
                        {campaign.status === "draft" && (
                          <Button 
                            size="sm"
                            onClick={() => sendCampaignMutation.mutate(campaign.id)}
                            disabled={sendCampaignMutation.isPending}
                          >
                            <Send className="h-4 w-4 mr-1" />
                            Send Now
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Referrals Tab */}
      {activeTab === "referrals" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Client Referrals</h3>
            <Button variant="outline">
              <Gift className="h-4 w-4 mr-2" />
              Setup Referral Program
            </Button>
          </div>

          {marketingData?.referrals?.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Gift className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No referrals yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Set up a referral program to encourage client recommendations
                </p>
                <Button variant="outline">
                  <Gift className="h-4 w-4 mr-2" />
                  Setup Referral Program
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {marketingData?.referrals?.map((referral) => (
                <Card key={referral.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="font-medium">Referrer: Client #{referral.referrerId}</p>
                        <p className="text-sm text-muted-foreground">
                          Referred: {referral.referredName} ({referral.referredEmail})
                        </p>
                      </div>
                      <Badge className={getReferralStatusColor(referral.status)}>
                        {referral.status}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Reward Amount</p>
                        <p className="font-medium">${referral.rewardAmount}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Referred Date</p>
                        <p className="font-medium">
                          {new Date(referral.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Reward Status</p>
                        <p className="font-medium">
                          {referral.rewardClaimed ? 'Claimed' : 'Pending'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === "reviews" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Client Reviews</h3>
            <Button variant="outline">
              <Heart className="h-4 w-4 mr-2" />
              Request Reviews
            </Button>
          </div>

          {marketingData?.reviews?.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Star className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No reviews yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Start collecting client reviews to build your reputation
                </p>
                <Button variant="outline">
                  <Heart className="h-4 w-4 mr-2" />
                  Request First Review
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {marketingData?.reviews?.map((review) => (
                <Card key={review.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex items-center">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-4 w-4 ${
                                  star <= review.rating
                                    ? 'text-yellow-400 fill-current'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-medium">Client #{review.clientId}</span>
                          <span className="text-sm text-muted-foreground">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-700 mb-2">{review.reviewText}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant={review.isPublic ? "default" : "secondary"}>
                            {review.isPublic ? "Public" : "Private"}
                          </Badge>
                          <Badge variant="outline">
                            {review.source}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {review.responseFromBusiness && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                        <p className="text-sm font-medium text-blue-900 mb-1">Business Response</p>
                        <p className="text-sm text-blue-700">{review.responseFromBusiness}</p>
                        {review.respondedAt && (
                          <p className="text-xs text-blue-600 mt-1">
                            Responded: {new Date(review.respondedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    )}

                    {!review.responseFromBusiness && (
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm">
                          <Heart className="h-4 w-4 mr-1" />
                          Respond
                        </Button>
                        {!review.isPublic && (
                          <Button variant="outline" size="sm">
                            <Share2 className="h-4 w-4 mr-1" />
                            Make Public
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}