import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import FormsBuilder from "@/components/forms-builder";
import { Plus, Download, FormInput, Edit, Trash2 } from "lucide-react";

export default function FormsBuilderPage() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [showFormsBuilder, setShowFormsBuilder] = useState(false);
  const [savedForms, setSavedForms] = useState<any[]>([]);
  const [editingForm, setEditingForm] = useState<any>(null);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="text-center">Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600">Please log in to access the Forms Builder.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSaveForm = (form: any) => {
    if (editingForm) {
      setSavedForms(prev => prev.map(f => f.id === form.id ? form : f));
      setEditingForm(null);
      toast({
        title: "Success",
        description: "Form updated successfully",
      });
    } else {
      setSavedForms(prev => [...prev, form]);
      toast({
        title: "Success",
        description: "Form saved successfully",
      });
    }
    setShowFormsBuilder(false);
  };

  const handleEditForm = (form: any) => {
    setEditingForm(form);
    setShowFormsBuilder(true);
  };

  const handleDeleteForm = (formId: string) => {
    setSavedForms(prev => prev.filter(f => f.id !== formId));
    toast({
      title: "Success",
      description: "Form deleted successfully",
    });
  };

  const handleCancelEdit = () => {
    setEditingForm(null);
    setShowFormsBuilder(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {showFormsBuilder ? (
          <FormsBuilder
            onSave={handleSaveForm}
            onCancel={handleCancelEdit}
            editingForm={editingForm}
          />
        ) : (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <FormInput className="h-6 w-6" />
                    Forms Builder
                  </CardTitle>
                  <p className="text-gray-600 mt-2">
                    Create custom forms for data collection, surveys, feedback, and more.
                  </p>
                </div>
                <Button onClick={() => setShowFormsBuilder(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Form
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {savedForms.length === 0 ? (
                <div className="text-center py-16">
                  <FormInput className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No forms created yet</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    Get started by creating your first form with our drag-and-drop interface.
                    Add various field types, customize validation, and create professional forms.
                  </p>
                  <Button onClick={() => setShowFormsBuilder(true)} size="lg">
                    <Plus className="h-5 w-5 mr-2" />
                    Create Your First Form
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Your Forms ({savedForms.length})</h3>
                    <Button 
                      variant="outline"
                      onClick={() => setShowFormsBuilder(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Form
                    </Button>
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {savedForms.map((form) => (
                      <Card key={form.id} className="hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <CardTitle className="text-lg truncate">{form.name}</CardTitle>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {form.description}
                              </p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                              <Badge variant="outline">{form.fields.length} fields</Badge>
                              <Badge variant={form.settings.requireAuth ? "destructive" : "secondary"}>
                                {form.settings.requireAuth ? "Auth Required" : "Public"}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 mt-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditForm(form)}
                              className="flex-1"
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Export
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteForm(form.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}