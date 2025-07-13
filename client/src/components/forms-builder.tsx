import React, { useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  Eye, 
  Save, 
  Type, 
  Calendar,
  Mail,
  Phone,
  Hash,
  FileText,
  Check,
  Circle,
  ToggleLeft,
  ChevronDown,
  Star,
  Upload
} from 'lucide-react';

interface FormField {
  id: string;
  type: 'text' | 'email' | 'phone' | 'number' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file' | 'rating';
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
}

interface CustomForm {
  id: string;
  name: string;
  description: string;
  fields: FormField[];
  settings: {
    submitText: string;
    successMessage: string;
    allowMultipleSubmissions: boolean;
    requireAuth: boolean;
  };
}

const fieldTypes = [
  { type: 'text', label: 'Text Input', icon: Type },
  { type: 'email', label: 'Email', icon: Mail },
  { type: 'phone', label: 'Phone Number', icon: Phone },
  { type: 'number', label: 'Number', icon: Hash },
  { type: 'textarea', label: 'Long Text', icon: FileText },
  { type: 'select', label: 'Dropdown', icon: ChevronDown },
  { type: 'checkbox', label: 'Checkbox', icon: Check },
  { type: 'radio', label: 'Radio Button', icon: Circle },
  { type: 'date', label: 'Date Picker', icon: Calendar },
  { type: 'file', label: 'File Upload', icon: Upload },
  { type: 'rating', label: 'Rating', icon: Star },
];

interface FormsBuilderProps {
  onSave: (form: CustomForm) => void;
  onCancel: () => void;
  editingForm?: CustomForm;
}

export default function FormsBuilder({ onSave, onCancel, editingForm }: FormsBuilderProps) {
  const { toast } = useToast();
  const [form, setForm] = useState<CustomForm>(editingForm || {
    id: '',
    name: '',
    description: '',
    fields: [],
    settings: {
      submitText: 'Submit',
      successMessage: 'Thank you for your submission!',
      allowMultipleSubmissions: true,
      requireAuth: false,
    }
  });

  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addField = useCallback((fieldType: string) => {
    const newField: FormField = {
      id: generateId(),
      type: fieldType as FormField['type'],
      label: `${fieldType.charAt(0).toUpperCase() + fieldType.slice(1)} Field`,
      placeholder: fieldType === 'textarea' ? 'Enter your message...' : `Enter ${fieldType}...`,
      required: false,
      options: fieldType === 'select' || fieldType === 'radio' ? ['Option 1', 'Option 2', 'Option 3'] : undefined,
    };

    setForm(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }));
  }, []);

  const updateField = useCallback((fieldId: string, updates: Partial<FormField>) => {
    setForm(prev => ({
      ...prev,
      fields: prev.fields.map(field => 
        field.id === fieldId ? { ...field, ...updates } : field
      )
    }));
  }, []);

  const removeField = useCallback((fieldId: string) => {
    setForm(prev => ({
      ...prev,
      fields: prev.fields.filter(field => field.id !== fieldId)
    }));
    setSelectedField(null);
  }, []);

  const onDragEnd = useCallback((result: any) => {
    if (!result.destination) return;

    const items = Array.from(form.fields);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setForm(prev => ({
      ...prev,
      fields: items
    }));
  }, [form.fields]);

  const handleSave = () => {
    if (!form.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a form name",
        variant: "destructive",
      });
      return;
    }

    if (form.fields.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one field to the form",
        variant: "destructive",
      });
      return;
    }

    const formToSave = {
      ...form,
      id: form.id || generateId(),
    };

    onSave(formToSave);
  };

  const renderFieldIcon = (type: string) => {
    const fieldType = fieldTypes.find(ft => ft.type === type);
    if (!fieldType) return <Type className="h-4 w-4" />;
    const Icon = fieldType.icon;
    return <Icon className="h-4 w-4" />;
  };

  const renderPreviewField = (field: FormField) => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'phone':
      case 'number':
        return (
          <Input
            type={field.type}
            placeholder={field.placeholder}
            disabled
            className="w-full"
          />
        );
      case 'textarea':
        return (
          <Textarea
            placeholder={field.placeholder}
            disabled
            className="w-full"
          />
        );
      case 'select':
        return (
          <Select disabled>
            <SelectTrigger>
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option, index) => (
                <SelectItem key={index} value={option}>{option}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <input type="checkbox" disabled className="rounded" />
            <label className="text-sm">{field.label}</label>
          </div>
        );
      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <input type="radio" name={field.id} disabled className="rounded-full" />
                <label className="text-sm">{option}</label>
              </div>
            ))}
          </div>
        );
      case 'date':
        return <Input type="date" disabled className="w-full" />;
      case 'file':
        return (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
          </div>
        );
      case 'rating':
        return (
          <div className="flex space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} className="h-5 w-5 text-gray-300" />
            ))}
          </div>
        );
      default:
        return <Input disabled className="w-full" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
      {/* Field Types Panel */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Field Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {fieldTypes.map((fieldType) => {
                const Icon = fieldType.icon;
                return (
                  <Button
                    key={fieldType.type}
                    variant="outline"
                    size="sm"
                    onClick={() => addField(fieldType.type)}
                    className="w-full justify-start"
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {fieldType.label}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Form Builder */}
      <div className="lg:col-span-2">
        <Card className="h-full">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Form Builder</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewMode(!previewMode)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {previewMode ? 'Edit' : 'Preview'}
                </Button>
                <Button size="sm" onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Form
                </Button>
                <Button variant="outline" size="sm" onClick={onCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Form Settings */}
            <div className="space-y-4 border-b pb-4">
              <div>
                <Label htmlFor="formName">Form Name</Label>
                <Input
                  id="formName"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter form name"
                />
              </div>
              <div>
                <Label htmlFor="formDescription">Description</Label>
                <Input
                  id="formDescription"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter form description"
                />
              </div>
            </div>

            {/* Form Fields */}
            {previewMode ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">{form.name}</h3>
                {form.description && (
                  <p className="text-gray-600 text-sm">{form.description}</p>
                )}
                <Separator />
                {form.fields.map((field) => (
                  <div key={field.id} className="space-y-2">
                    <Label className="flex items-center gap-2">
                      {field.label}
                      {field.required && <span className="text-red-500">*</span>}
                    </Label>
                    {renderPreviewField(field)}
                  </div>
                ))}
                <Button className="w-full" disabled>
                  {form.settings.submitText}
                </Button>
              </div>
            ) : (
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="form-fields">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                      {form.fields.map((field, index) => (
                        <Draggable key={field.id} draggableId={field.id} index={index}>
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`border rounded-lg p-3 bg-white ${
                                selectedField?.id === field.id ? 'border-blue-500 bg-blue-50' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div {...provided.dragHandleProps}>
                                    <GripVertical className="h-4 w-4 text-gray-400" />
                                  </div>
                                  {renderFieldIcon(field.type)}
                                  <span className="font-medium">{field.label}</span>
                                  {field.required && <Badge variant="destructive" className="text-xs">Required</Badge>}
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedField(field)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeField(field.id)}
                                  >
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      
                      {form.fields.length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p>No fields added yet. Add fields from the left panel.</p>
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Field Properties Panel */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {selectedField ? 'Field Properties' : 'Form Settings'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedField ? (
              <>
                <div>
                  <Label htmlFor="fieldLabel">Field Label</Label>
                  <Input
                    id="fieldLabel"
                    value={selectedField.label}
                    onChange={(e) => {
                      const updatedField = { ...selectedField, label: e.target.value };
                      setSelectedField(updatedField);
                      updateField(selectedField.id, { label: e.target.value });
                    }}
                    placeholder="Enter field label"
                  />
                </div>
                
                <div>
                  <Label htmlFor="fieldPlaceholder">Placeholder Text</Label>
                  <Input
                    id="fieldPlaceholder"
                    value={selectedField.placeholder || ''}
                    onChange={(e) => {
                      const updatedField = { ...selectedField, placeholder: e.target.value };
                      setSelectedField(updatedField);
                      updateField(selectedField.id, { placeholder: e.target.value });
                    }}
                    placeholder="Enter placeholder text"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="fieldRequired"
                    checked={selectedField.required}
                    onCheckedChange={(checked) => {
                      const updatedField = { ...selectedField, required: checked };
                      setSelectedField(updatedField);
                      updateField(selectedField.id, { required: checked });
                    }}
                  />
                  <Label htmlFor="fieldRequired">Required Field</Label>
                </div>

                {(selectedField.type === 'select' || selectedField.type === 'radio') && (
                  <div>
                    <Label>Options</Label>
                    <div className="space-y-2">
                      {selectedField.options?.map((option, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            value={option}
                            onChange={(e) => {
                              const newOptions = [...(selectedField.options || [])];
                              newOptions[index] = e.target.value;
                              const updatedField = { ...selectedField, options: newOptions };
                              setSelectedField(updatedField);
                              updateField(selectedField.id, { options: newOptions });
                            }}
                            placeholder={`Option ${index + 1}`}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newOptions = selectedField.options?.filter((_, i) => i !== index);
                              const updatedField = { ...selectedField, options: newOptions };
                              setSelectedField(updatedField);
                              updateField(selectedField.id, { options: newOptions });
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const newOptions = [...(selectedField.options || []), `Option ${(selectedField.options?.length || 0) + 1}`];
                          const updatedField = { ...selectedField, options: newOptions };
                          setSelectedField(updatedField);
                          updateField(selectedField.id, { options: newOptions });
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Option
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="submitText">Submit Button Text</Label>
                  <Input
                    id="submitText"
                    value={form.settings.submitText}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, submitText: e.target.value }
                    }))}
                  />
                </div>

                <div>
                  <Label htmlFor="successMessage">Success Message</Label>
                  <Textarea
                    id="successMessage"
                    value={form.settings.successMessage}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, successMessage: e.target.value }
                    }))}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="allowMultiple"
                    checked={form.settings.allowMultipleSubmissions}
                    onCheckedChange={(checked) => setForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, allowMultipleSubmissions: checked }
                    }))}
                  />
                  <Label htmlFor="allowMultiple">Allow Multiple Submissions</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="requireAuth"
                    checked={form.settings.requireAuth}
                    onCheckedChange={(checked) => setForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, requireAuth: checked }
                    }))}
                  />
                  <Label htmlFor="requireAuth">Require Authentication</Label>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}