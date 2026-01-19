import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Search, 
  Download, 
  FileText, 
  Calendar, 
  User, 
  PawPrint,
  Filter,
  RefreshCw
} from "lucide-react";
// Types for appointment with details
interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

interface Pet {
  id: number;
  name: string;
  breed?: string;
  weight?: string;
  age?: number;
  ageUnit?: string;
  color?: string;
  tags?: string[];
  specialNotes?: string;
}

interface AppointmentWithDetails {
  id: number;
  type: string;
  date: string;
  time: string;
  status: string;
  notes?: string;
  healthNotes?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  isWalkIn: boolean;
  walkInClientName?: string;
  walkInPetName?: string;
  walkInContactNumber?: string;
  client?: Client;
  pet?: Pet;
}
import { format, isToday, isTomorrow, isYesterday } from "date-fns";

export default function CheckInSheetsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");

  // Fetch appointments data
  const { data: appointments = [], isLoading, refetch } = useQuery<AppointmentWithDetails[]>({
    queryKey: ["/api/appointments"]
  });

  // Filter and sort appointments based on search criteria
  const filteredAppointments = appointments.filter(appointment => {
    const matchesSearch = !searchTerm || 
      appointment.client?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.pet?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (appointment.isWalkIn && appointment.walkInPetName?.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDate = !filterDate || appointment.date === filterDate;
    
    const matchesStatus = filterStatus === "all" || 
      (filterStatus === "checked-in" && appointment.checkedInAt) ||
      (filterStatus === "scheduled" && !appointment.checkedInAt && !appointment.checkedOutAt) ||
      (filterStatus === "completed" && appointment.checkedOutAt);

    const matchesType = filterType === "all" || appointment.type === filterType;

    return matchesSearch && matchesDate && matchesStatus && matchesType;
  }).sort((a, b) => {
    // Sort alphabetically by client name, then by pet name
    const aClientName = a.isWalkIn ? a.walkInClientName || '' : a.client?.name || '';
    const bClientName = b.isWalkIn ? b.walkInClientName || '' : b.client?.name || '';
    
    const clientComparison = aClientName.localeCompare(bClientName);
    if (clientComparison !== 0) return clientComparison;
    
    const aPetName = a.isWalkIn ? a.walkInPetName || '' : a.pet?.name || '';
    const bPetName = b.isWalkIn ? b.walkInPetName || '' : b.pet?.name || '';
    
    return aPetName.localeCompare(bPetName);
  });

  // Generate PDF content for check-in sheet
  const generatePDFContent = (appointment: AppointmentWithDetails) => {
    const organizationName = 'Purrfectlea Pampered Pets';
    const currentTime = new Date().toLocaleDateString() + ' at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const clientName = appointment.isWalkIn 
      ? appointment.walkInClientName || 'Walk-in Customer'
      : appointment.client?.name || 'Unknown Client';
    
    const phoneNumber = appointment.isWalkIn 
      ? appointment.walkInContactNumber || 'Not provided'
      : appointment.client?.phone || 'Not provided';
      
    const petName = appointment.isWalkIn 
      ? appointment.walkInPetName || 'Walk-in Pet'
      : appointment.pet?.name || 'Unknown Pet';
    
    const serviceType = appointment.type || 'service';
    const appointmentDate = format(new Date(appointment.date), 'MMM dd, yyyy');
    const appointmentTime = appointment.time;
    
    const checkInTime = appointment.checkedInAt ? new Date(appointment.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Check-In Sheet - ${petName}</title>
          <style>
            @page {
              margin: 0.5in;
              size: letter;
            }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #333;
              margin: 0;
              padding: 20px;
            }
            .header {
              text-align: center;
              margin-bottom: 20px;
              padding-bottom: 15px;
              border-bottom: 2px solid #2563eb;
            }
            .header h1 {
              margin: 0 0 5px 0;
              font-size: 24px;
              color: #2563eb;
              font-weight: bold;
            }
            .header h2 {
              margin: 0 0 10px 0;
              font-size: 16px;
              color: #64748b;
              font-weight: normal;
            }
            .header p {
              margin: 0;
              font-size: 11px;
              color: #94a3b8;
            }
            .content {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 30px;
              margin-bottom: 20px;
            }
            .section {
              margin-bottom: 20px;
            }
            .section h3 {
              margin: 0 0 12px 0;
              font-size: 14px;
              font-weight: bold;
              color: #1e293b;
              padding: 8px 0;
              border-bottom: 1px solid #e2e8f0;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
              padding: 4px 0;
            }
            .label {
              font-weight: 600;
              color: #475569;
              min-width: 80px;
            }
            .value {
              color: #1e293b;
              text-align: right;
              flex: 1;
            }
            .tags {
              display: flex;
              flex-wrap: wrap;
              gap: 4px;
              margin-top: 4px;
            }
            .tag {
              background-color: #f1f5f9;
              color: #475569;
              padding: 2px 6px;
              border-radius: 4px;
              font-size: 10px;
              font-weight: 500;
              border: 1px solid #e2e8f0;
            }
            .service-details {
              grid-column: 1 / -1;
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              gap: 20px;
              margin: 20px 0;
              padding: 15px;
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
            }
            .service-details > div {
              text-align: center;
            }
            .service-details strong {
              display: block;
              color: #1e293b;
              font-size: 12px;
              margin-bottom: 4px;
            }
            .notes-section {
              grid-column: 1 / -1;
              margin-top: 20px;
            }
            .notes {
              border: 1px solid #d1d5db;
              padding: 12px;
              min-height: 40px;
              background-color: #fefefe;
              font-size: 11px;
              line-height: 1.3;
              border-radius: 4px;
            }
            .signature-section {
              grid-column: 1 / -1;
              margin-top: 30px;
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 40px;
            }
            .signature-box {
              text-align: center;
              padding: 20px;
              border: 1px solid #d1d5db;
              border-radius: 4px;
              background-color: #fefefe;
            }
            .signature-line {
              border-bottom: 1px solid #374151;
              height: 30px;
              margin: 10px 0;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${organizationName}</h1>
            <h2>Pet Check-In Sheet</h2>
            <p>Generated: ${currentTime}</p>
          </div>

          <div class="content">
            <div class="section">
              <h3>Client Information</h3>
              <div class="info-row">
                <span class="label">Name:</span>
                <span class="value">${clientName}</span>
              </div>
              <div class="info-row">
                <span class="label">Phone:</span>
                <span class="value">${phoneNumber}</span>
              </div>
              ${appointment.client?.email ? `
              <div class="info-row">
                <span class="label">Email:</span>
                <span class="value">${appointment.client.email}</span>
              </div>
              ` : ''}
            </div>

            <div class="section">
              <h3>Pet Information</h3>
              <div class="info-row">
                <span class="label">Name:</span>
                <span class="value">${petName}</span>
              </div>
              ${appointment.pet?.breed ? `
              <div class="info-row">
                <span class="label">Breed:</span>
                <span class="value">${appointment.pet.breed}</span>
              </div>
              ` : ''}
              ${appointment.pet?.weight ? `
              <div class="info-row">
                <span class="label">Weight:</span>
                <span class="value">${appointment.pet.weight}</span>
              </div>
              ` : ''}
              ${appointment.pet?.age ? `
              <div class="info-row">
                <span class="label">Age:</span>
                <span class="value">${appointment.pet.age} ${appointment.pet.ageUnit || 'years'}</span>
              </div>
              ` : ''}
              ${appointment.pet?.color ? `
              <div class="info-row">
                <span class="label">Color:</span>
                <span class="value">${appointment.pet.color}</span>
              </div>
              ` : ''}
              ${appointment.pet?.tags && Array.isArray(appointment.pet.tags) && appointment.pet.tags.length > 0 ? `
              <div class="info-row">
                <span class="label">Tags:</span>
                <div class="tags">
                  ${appointment.pet.tags.map((tag: string) => `<span class="tag">${tag}</span>`).join('')}
                </div>
              </div>
              ` : ''}
            </div>

            <div class="service-details">
              <div>
                <strong>Service</strong>
                ${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)}
              </div>
              <div>
                <strong>Date</strong>
                ${appointmentDate}
              </div>
              <div>
                <strong>Time</strong>
                ${appointmentTime}
                ${checkInTime ? `<br><small>Checked In: ${checkInTime}</small>` : ''}
              </div>
            </div>

            ${appointment.notes ? `
            <div class="notes-section">
              <h3>Previous Service Notes</h3>
              <div class="notes">${appointment.notes}</div>
            </div>
            ` : ''}

            ${appointment.healthNotes ? `
            <div class="notes-section">
              <h3>Current Service Requirements</h3>
              <div class="notes">${appointment.healthNotes}</div>
            </div>
            ` : ''}

            ${appointment.pet?.specialNotes ? `
            <div class="notes-section">
              <h3>Pet Special Notes</h3>
              <div class="notes">${appointment.pet.specialNotes}</div>
            </div>
            ` : ''}

            ${appointment.pet?.tags && Array.isArray(appointment.pet.tags) && appointment.pet.tags.length > 0 ? `
            <div class="notes-section" style="background: #fef3c7; border-color: #f59e0b;">
              <h3 style="color: #92400e;">⚠️ Important Information</h3>
              <div class="tags" style="margin-top: 8px;">
                ${appointment.pet.tags.map((tag: string) => `<span class="tag" style="background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; font-weight: 600;">${tag}</span>`).join('')}
              </div>
            </div>
            ` : ''}

            <div class="signature-section">
              <div class="signature-box">
                <strong>Staff Check-In</strong>
                <div class="signature-line"></div>
                <small>Signature & Time</small>
              </div>
              <div class="signature-box">
                <strong>Staff Check-Out</strong>
                <div class="signature-line"></div>
                <small>Signature & Time</small>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;
  };

  // Download PDF function
  const downloadPDF = (appointment: AppointmentWithDetails) => {
    const content = generatePDFContent(appointment);
    const petName = appointment.isWalkIn 
      ? appointment.walkInPetName || 'Walk-in Pet'
      : appointment.pet?.name || 'Unknown Pet';
    
    const newWindow = window.open('', '_blank', 'width=800,height=600');
    if (newWindow) {
      newWindow.document.write(content);
      newWindow.document.close();
      
      // Focus the window and trigger print dialog
      setTimeout(() => {
        newWindow.focus();
        newWindow.print();
      }, 500);
    } else {
      alert('Unable to open print window. Please check your browser\'s popup blocker settings.');
    }
  };

  // Format date for display
  const formatDateForDisplay = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";  
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMM dd, yyyy");
  };

  // Get status badge
  const getStatusBadge = (appointment: AppointmentWithDetails) => {
    if (appointment.checkedOutAt) {
      return <Badge variant="outline" className="bg-green-50 text-green-700">Completed</Badge>;
    }
    if (appointment.checkedInAt) {
      return <Badge variant="outline" className="bg-blue-50 text-blue-700">Checked In</Badge>;
    }
    return <Badge variant="outline" className="bg-gray-50 text-gray-700">Scheduled</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-900">Check-In Sheets</h2>
          <p className="text-slate-500">Search and download check-in sheets for appointments</p>
        </div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Search & Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by client or pet name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Input
              type="date"
              placeholder="Filter by date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="checked-in">Checked In</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by service" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Services</SelectItem>
                <SelectItem value="grooming">Grooming</SelectItem>
                <SelectItem value="boarding">Boarding</SelectItem>
                <SelectItem value="daycare">Daycare</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Check-In Sheets ({filteredAppointments.length})
          </CardTitle>
          <CardDescription>
            Click the download button to generate and print check-in sheets as PDFs
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredAppointments.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No appointments found</h3>
              <p className="text-slate-500">Try adjusting your search criteria or filters.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAppointments.map((appointment) => (
                <div key={appointment.id} className="border rounded-lg p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      {/* Date & Time */}
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span className="font-medium">{formatDateForDisplay(appointment.date)}</span>
                        <span className="text-slate-500">{appointment.time}</span>
                      </div>

                      <Separator orientation="vertical" className="h-8" />

                      {/* Client & Pet Info */}
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-slate-400" />
                          <span className="font-medium">
                            {appointment.isWalkIn 
                              ? appointment.walkInClientName || 'Walk-in Customer'
                              : appointment.client?.name || 'Unknown Client'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <PawPrint className="h-4 w-4 text-slate-400" />
                          <span className="font-medium">
                            {appointment.isWalkIn 
                              ? appointment.walkInPetName || 'Walk-in Pet'
                              : appointment.pet?.name || 'Unknown Pet'}
                          </span>
                          {appointment.pet?.breed && (
                            <span className="text-slate-500 text-sm">({appointment.pet.breed})</span>
                          )}
                        </div>
                      </div>

                      {/* Service & Status */}
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="capitalize">
                          {appointment.type}
                        </Badge>
                        {getStatusBadge(appointment)}
                      </div>
                    </div>

                    {/* Download Button */}
                    <Button
                      onClick={() => downloadPDF(appointment)}
                      variant="outline"
                      size="sm"
                      className="ml-4"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>

                  {/* Additional Info */}
                  {(appointment.notes || appointment.pet?.specialNotes || appointment.healthNotes) && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <div className="text-sm text-slate-600 space-y-1">
                        {appointment.notes && (
                          <p><span className="font-medium">Notes:</span> {appointment.notes}</p>
                        )}
                        {appointment.healthNotes && (
                          <p><span className="font-medium">Health Notes:</span> {appointment.healthNotes}</p>
                        )}
                        {appointment.pet?.specialNotes && (
                          <p><span className="font-medium">Pet Notes:</span> {appointment.pet.specialNotes}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}