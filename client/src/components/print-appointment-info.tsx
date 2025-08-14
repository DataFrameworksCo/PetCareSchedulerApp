import { useEffect } from 'react';
import { AppointmentWithDetails } from '@shared/schema';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { AuthData } from '@/hooks/useAuth';

interface PrintAppointmentInfoProps {
  appointment: AppointmentWithDetails;
  onClose: () => void;
  onPrintComplete?: () => void;
}

export function PrintAppointmentInfo({ appointment, onClose, onPrintComplete }: PrintAppointmentInfoProps) {
  const { data: authData } = useQuery<AuthData>({
    queryKey: ["/api/auth/me"],
  });

  useEffect(() => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes');
    if (printWindow) {
      printWindow.document.write(generatePrintHTML());
      printWindow.document.close();
      printWindow.focus();
      
      // Auto-print after content loads
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          setTimeout(() => {
            if (onPrintComplete) {
              onPrintComplete();
            }
          }, 1000);
        }, 500);
      };
    }
    
    // Close the modal immediately
    onClose();
  }, []);

  const formatTime = (time: string) => {
    try {
      const [hours, minutes] = time.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return format(date, 'h:mm a');
    } catch {
      return time;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'MMMM d, yyyy');
    } catch {
      return dateStr;
    }
  };

  const generatePrintHTML = () => {
    const organizationName = authData?.organization?.name || 'Pet Scheduler Pro';
    const currentTime = format(new Date(), 'MMMM d, yyyy \'at\' h:mm a');
    
    const clientName = appointment.isWalkIn 
      ? appointment.walkInClientName || 'Walk-in Customer'
      : appointment.client?.name || 'Unknown Client';
    
    const phoneNumber = appointment.isWalkIn 
      ? appointment.walkInContactNumber || 'Not provided'
      : appointment.client?.phone || 'Not provided';
      
    const petName = appointment.isWalkIn 
      ? appointment.walkInPetName || 'Walk-in Pet'
      : appointment.pet?.name || 'Unknown Pet';
    
    const serviceType = appointment.type || 'grooming';
    const appointmentDate = formatDate(appointment.date);
    const appointmentTime = formatTime(appointment.time);
    
    const checkInTime = appointment.checkedInAt ? format(new Date(appointment.checkedInAt), 'h:mm a') : '';
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Check-In Receipt</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          line-height: 1.4;
          color: #333;
          font-size: 14px;
        }
        .header {
          text-align: center;
          margin-bottom: 20px;
          border-bottom: 2px solid #333;
          padding-bottom: 10px;
        }
        .header h1 {
          margin: 0 0 5px 0;
          font-size: 20px;
        }
        .header h2 {
          margin: 0 0 5px 0;
          font-size: 16px;
        }
        .header p {
          margin: 0;
          font-size: 12px;
        }
        .info-section {
          margin-bottom: 15px;
        }
        .info-section h3 {
          margin: 0 0 8px 0;
          font-size: 14px;
          font-weight: bold;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 4px;
          font-size: 13px;
        }
        .label {
          font-weight: bold;
        }
        .notes {
          border: 1px solid #ddd;
          padding: 8px;
          margin-top: 5px;
          min-height: 30px;
          background-color: #f9f9f9;
          font-size: 12px;
          line-height: 1.3;
        }
        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 2px;
        }
        .tag {
          background-color: #e2e8f0;
          color: #475569;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 500;
        }
        @media print {
          body {
            margin: 0;
            padding: 10px;
            font-size: 12px;
            line-height: 1.3;
          }
          .header {
            margin-bottom: 15px;
            padding-bottom: 8px;
          }
          .header h1 {
            font-size: 18px;
            margin-bottom: 3px;
          }
          .header h2 {
            font-size: 14px;
            margin-bottom: 3px;
          }
          .header p {
            font-size: 11px;
          }
          .info-section {
            margin-bottom: 12px;
          }
          .info-section h3 {
            font-size: 13px;
            margin-bottom: 6px;
          }
          .info-row {
            margin-bottom: 3px;
            font-size: 11px;
          }
          .notes {
            padding: 6px;
            min-height: 25px;
            font-size: 11px;
            line-height: 1.2;
            margin-top: 3px;
          }
          .tags {
            gap: 3px;
            margin-top: 2px;
          }
          .tag {
            padding: 1px 4px;
            font-size: 10px;
            background-color: #e2e8f0;
            color: #475569;
          }
          @page {
            margin: 0.4in;
            size: letter;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${organizationName}</h1>
        <h2>Check-In Receipt</h2>
        <p>Generated: ${currentTime}</p>
      </div>

      <div class="info-section">
        <h3>Client Information</h3>
        <div class="info-row">
          <span class="label">Name:</span>
          <span>${clientName}</span>
        </div>
        <div class="info-row">
          <span class="label">Phone:</span>
          <span>${phoneNumber}</span>
        </div>
      </div>

      <div class="info-section">
        <h3>Pet Information</h3>
        <div class="info-row">
          <span class="label">Name:</span>
          <span>${petName}</span>
        </div>
        ${appointment.pet?.breed ? `
        <div class="info-row">
          <span class="label">Breed:</span>
          <span>${appointment.pet.breed}</span>
        </div>
        ` : ''}
        ${appointment.pet?.weight ? `
        <div class="info-row">
          <span class="label">Weight:</span>
          <span>${appointment.pet.weight}</span>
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

      <div class="info-section">
        <h3>Appointment Details</h3>
        <div class="info-row">
          <span class="label">Service:</span>
          <span>${serviceType}</span>
        </div>
        <div class="info-row">
          <span class="label">Date:</span>
          <span>${appointmentDate}</span>
        </div>
        <div class="info-row">
          <span class="label">Time:</span>
          <span>${appointmentTime}</span>
        </div>
        ${checkInTime ? `
        <div class="info-row">
          <span class="label">Checked In:</span>
          <span>${checkInTime}</span>
        </div>
        ` : ''}
      </div>

      ${appointment.notes ? `
      <div class="info-section">
        <h3>Previous Service Notes</h3>
        <div class="notes">${appointment.notes}</div>
      </div>
      ` : ''}

      ${appointment.healthNotes ? `
      <div class="info-section">
        <h3>Current Service Requirements</h3>
        <div class="notes">${appointment.healthNotes}</div>
      </div>
      ` : ''}
      
    </body>
    </html>
    `;
  };

  return null; // Component doesn't render anything visible
}