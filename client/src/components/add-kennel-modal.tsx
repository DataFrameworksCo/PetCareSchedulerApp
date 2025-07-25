import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertKennelSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const kennelFormSchema = z.object({
  locationId: z.number(),
  kennelNumber: z.string().min(1, "Kennel number is required"),
  kennelType: z.enum(["small", "large", "custom"]),
  maxCapacity: z.number().min(1).max(5),
  dailyRate: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

interface AddKennelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddKennelModal({ open, onOpenChange }: AddKennelModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get available locations
  const { data: locations = [] } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const form = useForm<z.infer<typeof kennelFormSchema>>({
    resolver: zodResolver(kennelFormSchema),
    defaultValues: {
      kennelNumber: "",
      kennelType: "small" as const,
      maxCapacity: 1,
      locationId: locations.length > 0 ? locations[0].id : 6, // Default to first available location
      notes: "",
      dailyRate: "",
      size: "",
    },
  });

  // Update locationId when locations load
  useEffect(() => {
    if (locations.length > 0 && !form.getValues().locationId) {
      form.setValue('locationId', locations[0].id);
    }
  }, [locations, form]);

  const createKennelMutation = useMutation({
    mutationFn: async (data: z.infer<typeof kennelFormSchema>) => {
      const response = await apiRequest("POST", "/api/kennels", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kennels"] });
      toast({
        title: "Success",
        description: "Kennel created successfully",
      });
      form.reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create kennel",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: z.infer<typeof kennelFormSchema>) => {
    console.log('Form submission started with data:', data);
    setIsLoading(true);
    try {
      // Clean the data before sending
      const cleanData = {
        ...data,
        dailyRate: data.dailyRate?.trim() || null,
        size: data.size?.trim() || null,
        notes: data.notes?.trim() || null,
      };
      console.log('Sending cleaned data:', cleanData);
      await createKennelMutation.mutateAsync(cleanData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add New Kennel</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="kennelNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kennel Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., K1, Small-A, Large-01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="kennelType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kennel Type *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select kennel type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="small">Small</SelectItem>
                        <SelectItem value="large">Large</SelectItem>
                        <SelectItem value="custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="maxCapacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max Capacity</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1" 
                        max="5" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dailyRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Daily Rate (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 25.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="size"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Size (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., 4x6 feet" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Special instructions or notes about this kennel..."
                      rows={3}
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Creating..." : "Create Kennel"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}