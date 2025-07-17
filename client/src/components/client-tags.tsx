import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tag, X, Plus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Client, Tag as TagType } from "@shared/schema";

interface ClientTagsProps {
  client: Client;
}

export default function ClientTags({ client }: ClientTagsProps) {
  const [selectedTagId, setSelectedTagId] = useState<string>("");
  const { toast } = useToast();

  const { data: allTags = [] } = useQuery<TagType[]>({
    queryKey: ["/api/tags"],
  });

  const { data: clientTags = [] } = useQuery({
    queryKey: [`/api/clients/${client.id}/tags`],
  });

  const addClientTagMutation = useMutation({
    mutationFn: (tagId: number) => apiRequest("POST", `/api/clients/${client.id}/tags`, { tagId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/clients/${client.id}/tags`] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/client-tags"] });
      toast({ title: "Success", description: "Tag added to client" });
      setSelectedTagId("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add tag", variant: "destructive" });
    },
  });

  const removeClientTagMutation = useMutation({
    mutationFn: (tagId: number) => apiRequest("DELETE", `/api/clients/${client.id}/tags/${tagId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/clients/${client.id}/tags`] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/client-tags"] });
      toast({ title: "Success", description: "Tag removed from client" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove tag", variant: "destructive" });
    },
  });

  const handleAddTag = () => {
    if (selectedTagId) {
      addClientTagMutation.mutate(parseInt(selectedTagId));
    }
  };

  const handleRemoveTag = (tagId: number) => {
    removeClientTagMutation.mutate(tagId);
  };

  const assignedTagIds = Array.isArray(clientTags) 
    ? clientTags.map((ct: any) => ct.tag?.id || ct.tagId).filter(Boolean)
    : [];

  const availableTags = allTags.filter(tag => !assignedTagIds.includes(tag.id));

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-slate-600 text-sm">Tags</span>
        <Tag size={12} className="text-slate-400" />
      </div>
      
      {/* Current Tags */}
      {Array.isArray(clientTags) && clientTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {clientTags.map((clientTag: any) => (
            <Badge
              key={clientTag.id}
              className="text-xs flex items-center gap-1"
              style={{ 
                backgroundColor: clientTag.tag?.color || '#6B7280',
                color: 'white',
                borderColor: clientTag.tag?.color || '#6B7280'
              }}
            >
              {clientTag.tag?.name || 'Unknown Tag'}
              <Button
                variant="ghost"
                size="sm"
                className="h-3 w-3 p-0 hover:bg-white/20"
                onClick={() => handleRemoveTag(clientTag.tag?.id || clientTag.tagId)}
              >
                <X size={8} />
              </Button>
            </Badge>
          ))}
        </div>
      )}

      {/* Add New Tag */}
      {availableTags.length > 0 && (
        <div className="flex items-center gap-2">
          <Select value={selectedTagId} onValueChange={setSelectedTagId}>
            <SelectTrigger className="h-7 text-xs flex-1">
              <SelectValue placeholder="Add tag..." />
            </SelectTrigger>
            <SelectContent>
              {availableTags.map((tag) => (
                <SelectItem key={tag.id} value={tag.id.toString()}>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: tag.color }}
                    />
                    {tag.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            onClick={handleAddTag}
            disabled={!selectedTagId || addClientTagMutation.isPending}
            className="h-7 px-2"
          >
            <Plus size={12} />
          </Button>
        </div>
      )}

      {Array.isArray(clientTags) && clientTags.length === 0 && availableTags.length === 0 && (
        <p className="text-xs text-slate-500">No tags available</p>
      )}
    </div>
  );
}