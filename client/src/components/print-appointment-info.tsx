import { useEffect } from 'react';
import { AppointmentWithDetails } from '@shared/schema';
import { format, differenceInYears } from 'date-fns';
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

  const { data: petTags = [] } = useQuery({
    queryKey: ["/api/pets", appointment.pet?.id, "tags"],
    enabled: !!appointment.pet?.id && !appointment.isWalkIn,
  });

  useEffect(() => {
    // Create a new window for printing instead of using the overlay
    const printWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes');
    if (printWindow) {
      printWindow.document.write(generatePrintHTML());
      printWindow.document.close();
      printWindow.focus();
      
      // Auto-print after content loads
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          
          // Wait a moment after printing to trigger the callback
          setTimeout(() => {
            if (onPrintComplete) {
              onPrintComplete();
            }
          }, 1000);
        }, 500);
      };
    }
    
    // Close the modal immediately since we're opening in new window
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

  const getPetAge = () => {
    if (!appointment.pet?.birthDate) return 'Unknown';
    try {
      const years = differenceInYears(new Date(), new Date(appointment.pet.birthDate));
      return `${years} year${years !== 1 ? 's' : ''}`;
    } catch {
      return 'Unknown';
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
      
    const alternateContact = appointment.client?.alternateContactName && appointment.client?.alternateContactPhone
      ? `${appointment.client.alternateContactName}: ${appointment.client.alternateContactPhone}`
      : '';
    
    const petName = appointment.isWalkIn 
      ? appointment.walkInPetName || 'Walk-in Pet'
      : appointment.pet?.name || 'Unknown Pet';
      
    const petAge = getPetAge();
    const petColor = appointment.pet?.color || 'Not specified';
    const petGender = appointment.pet?.gender || 'unknown';
    
    const serviceType = appointment.type || 'grooming';
    const appointmentDate = formatDate(appointment.date);
    const appointmentTime = formatTime(appointment.time);
    
    const validTags = Array.isArray(petTags) ? petTags.filter(tag => tag && typeof tag === 'object' && tag.name) : [];
    const tagNames = validTags.map(tag => tag.name).join(', ');
    
    const checkInTime = appointment.checkedInAt ? format(new Date(appointment.checkedInAt), 'h:mm a') : '';
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Appointment Check-In Receipt</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          line-height: 1.4;
          color: #333;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 2px solid #333;
          padding-bottom: 15px;
        }
        .header h1 {
          font-size: 24px;
          font-weight: bold;
          margin: 0 0 5px 0;
        }
        .header h2 {
          font-size: 18px;
          font-weight: normal;
          margin: 0 0 10px 0;
          color: #666;
        }
        .header p {
          font-size: 14px;
          margin: 0;
          color: #666;
        }
        .check-in-sheet {
          border: 2px solid #333;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 20px;
        }
        .sheet-title {
          font-size: 18px;
          font-weight: bold;
          margin-bottom: 15px;
        }
        .section {
          margin-bottom: 20px;
        }
        .section-title {
          font-weight: bold;
          font-size: 16px;
          margin-bottom: 10px;
          color: #333;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 15px;
        }
        .info-item {
          margin-bottom: 5px;
        }
        .label {
          font-weight: bold;
          color: #555;
        }
        .value {
          font-size: 16px;
          color: #000;
        }
        .notes-section {
          border: 1px solid #ddd;
          border-radius: 4px;
          padding: 10px;
          min-height: 40px;
          background-color: #f9f9f9;
          font-style: italic;
          color: #666;
        }
        .status-section {
          margin-top: 20px;
        }
        .status-checked-in {
          color: #22c55e;
          font-weight: bold;
        }
        .footer {
          text-align: center;
          margin-top: 30px;
          font-size: 14px;
          color: #666;
        }
        .close-button {
          display: block;
          margin: 20px auto;
          padding: 10px 20px;
          background-color: #666;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        }
        @media print {
          body {
            margin: 0;
            padding: 10px;
            font-size: 12px;
            line-height: 1.3;
            max-height: 100vh;
            overflow: hidden;
          }
          .header {
            margin-bottom: 15px;
            padding-bottom: 10px;
          }
          .header h1 {
            font-size: 18px;
            margin-bottom: 5px;
          }
          .header h2 {
            font-size: 14px;
            margin-bottom: 5px;
          }
          .header p {
            font-size: 12px;
          }
          .check-in-sheet {
            padding: 15px;
            margin-bottom: 10px;
            page-break-inside: avoid;
          }
          .sheet-title {
            font-size: 16px;
            margin-bottom: 10px;
          }
          .section {
            margin-bottom: 12px;
            page-break-inside: avoid;
          }
          .section-title {
            font-size: 14px;
            margin-bottom: 8px;
          }
          .info-grid {
            gap: 10px;
            margin-bottom: 10px;
          }
          .value {
            font-size: 14px;
          }
          .notes-section {
            padding: 8px;
            min-height: 30px;
            font-size: 12px;
          }
          .footer {
            margin-top: 15px;
            font-size: 12px;
          }
          .close-button {
            display: none;
          }
          * {
            box-sizing: border-box;
          }
          @page {
            margin: 0.5in;
            size: letter;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${organizationName}</h1>
        <h2>Appointment Check-In Receipt</h2>
        <p>Generated on ${currentTime}</p>
      </div>

      <div class="check-in-sheet">
        <div class="sheet-title">Check-In Sheet</div>
        
        <div class="section">
          <div class="section-title">Client Information</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="label">Client Name:</div>
              <div class="value">${clientName}</div>
            </div>
            <div class="info-item">
              <div class="label">Phone Number:</div>
              <div class="value">${phoneNumber}</div>
            </div>
            ${alternateContact ? `
            <div class="info-item" style="grid-column: 1 / -1;">
              <div class="label">Alternate Contact:</div>
              <div class="value">${alternateContact}</div>
            </div>
            ` : ''}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Pet Information</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="label">Pet Name:</div>
              <div class="value">${petName}</div>
            </div>
            <div class="info-item">
              <div class="label">Age:</div>
              <div class="value">${petAge}</div>
            </div>
            <div class="info-item">
              <div class="label">Breed:</div>
              <div class="value">${appointment.isWalkIn ? (appointment.walkInPetBreed || 'Not specified') : (appointment.pet?.breed || 'Not specified')}</div>
            </div>
            <div class="info-item">
              <div class="label">Color:</div>
              <div class="value">${petColor}</div>
            </div>
            <div class="info-item">
              <div class="label">Gender:</div>
              <div class="value">${appointment.isWalkIn ? (appointment.walkInPetGender || 'Not specified') : (petGender)}</div>
            </div>
            <div class="info-item">
              <div class="label">Weight:</div>
              <div class="value">${appointment.pet?.weight || 'Not recorded'}</div>
            </div>
          </div>
          ${appointment.pet?.specialNotes ? `
          <div class="info-item" style="margin-top: 10px;">
            <div class="label">Special Pet Notes:</div>
            <div class="value">${appointment.pet.specialNotes}</div>
          </div>
          ` : ''}
        </div>

        <div class="section">
          <div class="section-title">Service Information</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="label">Service Type:</div>
              <div class="value">${serviceType}</div>
            </div>
            <div class="info-item">
              <div class="label">Duration:</div>
              <div class="value">${appointment.duration || '1 hour'}</div>
            </div>
            <div class="info-item">
              <div class="label">Date:</div>
              <div class="value">${appointmentDate}</div>
            </div>
            <div class="info-item">
              <div class="label">Time:</div>
              <div class="value">${appointmentTime}</div>
            </div>
            ${appointment.endDate ? `
            <div class="info-item">
              <div class="label">End Date:</div>
              <div class="value">${formatDate(appointment.endDate)}</div>
            </div>
            <div class="info-item">
              <div class="label">Boarding Days:</div>
              <div class="value">${appointment.boardingDays || 'N/A'}</div>
            </div>
            ` : ''}
            ${appointment.price ? `
            <div class="info-item">
              <div class="label">Price:</div>
              <div class="value">$${appointment.price}</div>
            </div>
            ` : ''}
            ${appointment.totalAmount ? `
            <div class="info-item">
              <div class="label">Total Amount:</div>
              <div class="value">$${appointment.totalAmount}</div>
            </div>
            ` : ''}
          </div>
          ${appointment.groomingServices ? `
          <div class="info-item" style="margin-top: 10px;">
            <div class="label">Grooming Services:</div>
            <div class="value">${typeof appointment.groomingServices === 'string' ? JSON.parse(appointment.groomingServices).join(', ') : (Array.isArray(appointment.groomingServices) ? appointment.groomingServices.join(', ') : 'N/A')}</div>
          </div>
          ` : ''}
        </div>

        ${tagNames ? `
        <div class="section">
          <div class="section-title">Pet Tags</div>
          <div class="value">${tagNames}</div>
        </div>
        ` : ''}

        ${appointment.emergencyContact ? `
        <div class="section">
          <div class="section-title">Emergency Contact</div>
          <div class="value">${appointment.emergencyContact}</div>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Previous Service Notes</div>
          <div class="notes-section">
            ${appointment.notes || 'No previous service notes on file'}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Current Service Requirements</div>
          <div class="notes-section">
            ${appointment.healthNotes || 'No specific requirements noted'}
          </div>
        </div>

        ${appointment.paymentMethod || appointment.paymentStatus !== 'pending' ? `
        <div class="section">
          <div class="section-title">Payment Information</div>
          <div class="info-grid">
            ${appointment.paymentMethod ? `
            <div class="info-item">
              <div class="label">Payment Method:</div>
              <div class="value">${appointment.paymentMethod}</div>
            </div>
            ` : ''}
            <div class="info-item">
              <div class="label">Payment Status:</div>
              <div class="value">${appointment.paymentStatus || 'pending'}</div>
            </div>
            ${appointment.serviceFee && appointment.serviceFee !== '0.00' ? `
            <div class="info-item">
              <div class="label">Service Fee:</div>
              <div class="value">$${appointment.serviceFee}</div>
            </div>
            ` : ''}
            ${appointment.taxAmount && appointment.taxAmount !== '0.00' ? `
            <div class="info-item">
              <div class="label">Tax:</div>
              <div class="value">$${appointment.taxAmount}</div>
            </div>
            ` : ''}
            ${appointment.tipAmount && appointment.tipAmount !== '0.00' ? `
            <div class="info-item">
              <div class="label">Tip:</div>
              <div class="value">$${appointment.tipAmount}</div>
            </div>
            ` : ''}
          </div>
        </div>
        ` : ''}

        ${appointment.serviceNotes ? `
        <div class="section">
          <div class="section-title">Service Notes</div>
          <div class="notes-section">
            ${appointment.serviceNotes}
          </div>
        </div>
        ` : ''}

        <div class="status-section">
          <div class="section-title">Appointment Status</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="label">Current Status:</div>
              <div class="value status-checked-in">${appointment.status.toUpperCase().replace('-', ' ')}</div>
            </div>
            ${checkInTime ? `
            <div class="info-item">
              <div class="label">Checked In:</div>
              <div class="value">${checkInTime}</div>
            </div>
            ` : ''}
            ${appointment.checkedOutAt ? `
            <div class="info-item">
              <div class="label">Checked Out:</div>
              <div class="value">${format(new Date(appointment.checkedOutAt), 'h:mm a')}</div>
            </div>
            ` : ''}
            ${appointment.isLate ? `
            <div class="info-item">
              <div class="label">Late Status:</div>
              <div class="value" style="color: #dc2626;">⚠️ Late Appointment</div>
            </div>
            ` : ''}
            ${appointment.isWalkIn ? `
            <div class="info-item">
              <div class="label">Walk-In:</div>
              <div class="value">✓ Walk-In Customer</div>
            </div>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="footer">
        <p>Thank you for choosing ${organizationName}!</p>
        <p>Please keep this receipt for your records.</p>
      </div>

      <button class="close-button" onclick="window.close()">Close</button>
    </body>
    </html>
    `;
  };

  // This component doesn't render anything to the main window
  return null;
}