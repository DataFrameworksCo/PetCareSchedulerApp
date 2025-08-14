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
      <title>Pet Check-In Sheet</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 100%;
          margin: 0;
          padding: 15px;
          line-height: 1.2;
          color: #333;
          font-size: 11px;
        }
        .header {
          text-align: center;
          margin-bottom: 12px;
          border-bottom: 1px solid #333;
          padding-bottom: 6px;
        }
        .header h1 {
          margin: 0 0 2px 0;
          font-size: 16px;
          font-weight: bold;
        }
        .header h2 {
          margin: 0 0 2px 0;
          font-size: 12px;
          font-weight: normal;
        }
        .header p {
          margin: 0;
          font-size: 9px;
          color: #666;
        }
        .content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 10px;
        }
        .section {
          margin-bottom: 8px;
        }
        .section h3 {
          margin: 0 0 4px 0;
          font-size: 11px;
          font-weight: bold;
          text-decoration: underline;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 2px;
          font-size: 10px;
        }
        .label {
          font-weight: bold;
          min-width: 60px;
        }
        .value {
          flex: 1;
          text-align: right;
        }
        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 2px;
          margin-top: 1px;
        }
        .tag {
          background-color: #e5e5e5;
          color: #333;
          padding: 1px 3px;
          border-radius: 2px;
          font-size: 8px;
          font-weight: normal;
        }
        .notes-section {
          grid-column: 1 / -1;
          margin-top: 8px;
        }
        .notes {
          border: 1px solid #ccc;
          padding: 4px;
          min-height: 20px;
          background-color: #f8f8f8;
          font-size: 9px;
          line-height: 1.1;
        }
        .service-details {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          margin-top: 6px;
          padding: 4px;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
        }
        @media print {
          @page {
            margin: 0.3in;
            size: letter;
          }
          body {
            margin: 0;
            padding: 8px;
            font-size: 10px;
            line-height: 1.1;
          }
          .header {
            margin-bottom: 8px;
            padding-bottom: 4px;
          }
          .header h1 {
            font-size: 14px;
            margin-bottom: 1px;
          }
          .header h2 {
            font-size: 11px;
            margin-bottom: 1px;
          }
          .header p {
            font-size: 8px;
          }
          .content {
            gap: 10px;
            margin-bottom: 6px;
          }
          .section {
            margin-bottom: 6px;
          }
          .section h3 {
            font-size: 10px;
            margin-bottom: 3px;
          }
          .info-row {
            margin-bottom: 1px;
            font-size: 9px;
          }
          .tag {
            font-size: 7px;
            padding: 0px 2px;
          }
          .notes {
            padding: 3px;
            font-size: 8px;
            min-height: 15px;
          }
          .service-details {
            margin-top: 4px;
            padding: 3px;
          }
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
            <strong>Service:</strong><br>
            ${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)}
          </div>
          <div>
            <strong>Date:</strong><br>
            ${appointmentDate}
          </div>
          <div>
            <strong>Time:</strong><br>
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
      </div>
      
    </body>
    </html>
    `;
  };

  return null; // Component doesn't render anything visible
}