import React from 'react';
import { AppointmentWithDetails } from '@shared/schema';
import { formatTime } from '@/lib/utils';
import { formatLocalDate } from '@/lib/date-utils';

interface PrintCheckInSheetProps {
  appointment: AppointmentWithDetails;
  notes?: string;
  healthNotes?: string;
  emergencyContact?: string;
  printMode?: boolean;
}

export default function PrintCheckInSheet({ 
  appointment, 
  notes, 
  healthNotes, 
  emergencyContact,
  printMode = false 
}: PrintCheckInSheetProps) {
  const printWindow = () => {
    try {
      const printContent = document.getElementById('print-checkin-content');
      if (printContent) {
        const petName = appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name;
        
        const htmlContent = `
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
                  margin: 0; 
                  padding: 20px;
                  color: #333;
                }
                .header { 
                  text-align: center; 
                  border-bottom: 3px solid #2563eb; 
                  padding-bottom: 15px; 
                  margin-bottom: 20px; 
                }
                .section { 
                  margin-bottom: 12px; 
                  border: 1px solid #e2e8f0; 
                  padding: 12px; 
                  background: #fafafa; 
                  border-radius: 4px;
                }
                .section-title { 
                  font-weight: bold; 
                  font-size: 13px; 
                  margin-bottom: 10px; 
                  color: #1e293b; 
                  background: #f1f5f9; 
                  padding: 8px; 
                  margin: -12px -12px 10px -12px; 
                  border-radius: 4px 4px 0 0;
                }
                .info-grid { 
                  display: grid; 
                  grid-template-columns: 1fr 1fr; 
                  gap: 15px; 
                }
                .info-item { 
                  margin-bottom: 6px; 
                }
                .label { 
                  font-weight: bold; 
                  color: #475569; 
                }
                .tags { 
                  display: flex; 
                  flex-wrap: wrap; 
                  gap: 3px; 
                  margin-top: 5px; 
                }
                .tag { 
                  background: #f1f5f9; 
                  color: #475569;
                  padding: 3px 8px; 
                  border-radius: 4px; 
                  font-size: 10px; 
                  font-weight: 500; 
                  border: 1px solid #e2e8f0; 
                }
                .notes-section { 
                  min-height: 50px; 
                  border: 1px solid #e2e8f0; 
                  padding: 10px; 
                  margin-top: 8px; 
                  background: white; 
                  border-radius: 4px;
                }
                .signature-section { 
                  margin-top: 25px; 
                  border-top: 2px solid #2563eb; 
                  padding-top: 15px; 
                  background: #f8fafc; 
                  padding: 15px; 
                  margin-left: -20px; 
                  margin-right: -20px; 
                  border-radius: 0 0 4px 4px;
                }
                .signature-line { 
                  border-bottom: 1px solid #64748b; 
                  margin: 15px 0; 
                  height: 40px; 
                }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `;
        
        // Create blob and download
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `check-in-sheet-${petName?.replace(/[^a-zA-Z0-9]/g, '-') || 'pet'}-${new Date().toISOString().split('T')[0]}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        console.log('Check-in sheet downloaded successfully');
      }
    } catch (error) {
      console.error('Error downloading check-in sheet:', error);
      alert('Error downloading check-in sheet. Please try again.');
    }
  };

  const formatDateTime = (date: string, time: string) => {
    try {
      const dateObj = new Date(date + 'T' + time);
      return dateObj.toLocaleString();
    } catch {
      return `${date} ${time}`;
    }
  };

  if (printMode) {
    return (
      <div className="no-print">
        <button
          onClick={printWindow}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 mb-4"
        >
          Print Check-In Sheet
        </button>
      </div>
    );
  }

  return (
    <div id="print-checkin-content">
      {/* Header */}
      <div className="header">
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>PET CHECK-IN SHEET</h1>
        <p style={{ margin: '8px 0', fontSize: '16px', fontWeight: 'bold' }}>
          🗓️ APPOINTMENT: {formatLocalDate(new Date(appointment.date))} at {formatTime(appointment.time)}
        </p>
        <p style={{ margin: '5px 0', fontSize: '12px' }}>
          Printed: {formatLocalDate(new Date())} at {new Date().toLocaleTimeString()}
        </p>
      </div>

      {/* Quick Summary */}
      <div className="section">
        <div className="section-title">📋 APPOINTMENT SUMMARY</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Client:</span> {
              appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name
            }
          </div>
          <div className="info-item">
            <span className="label">Pet:</span> {
              appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name
            } ({appointment.isWalkIn ? appointment.walkInPetBreed : appointment.pet?.breed})
          </div>
          <div className="info-item">
            <span className="label">Service Type:</span> {appointment.type?.toUpperCase()}
          </div>
          <div className="info-item">
            <span className="label">Status:</span> {appointment.status?.replace('_', ' ').toUpperCase()}
          </div>
        </div>
      </div>

      {/* Client Information */}
      <div className="section">
        <div className="section-title">👤 CLIENT INFORMATION</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Client Name:</span> {
              appointment.isWalkIn ? appointment.walkInClientName : appointment.client?.name
            }
          </div>
          <div className="info-item">
            <span className="label">Phone:</span> {
              appointment.isWalkIn 
                ? appointment.walkInContactNumber 
                : appointment.client?.phone || 'Not provided'
            }
          </div>
          <div className="info-item">
            <span className="label">Email:</span> {
              appointment.client?.email || 'Not provided'
            }
          </div>
          <div className="info-item">
            <span className="label">Emergency Contact:</span> {
              emergencyContact || appointment.emergencyContact || 'Not provided'
            }
          </div>
        </div>
        
        {appointment.client?.notes && (
          <div className="info-item" style={{ marginTop: '10px' }}>
            <span className="label">Client Special Notes:</span>
            <div className="notes-section" style={{ minHeight: '40px' }}>
              {appointment.client.notes}
            </div>
          </div>
        )}
      </div>

      {/* Pet Information */}
      <div className="section">
        <div className="section-title">🐕 PET INFORMATION</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Pet Name:</span> {
              appointment.isWalkIn ? appointment.walkInPetName : appointment.pet?.name
            }
          </div>
          <div className="info-item">
            <span className="label">Breed:</span> {
              appointment.isWalkIn ? appointment.walkInPetBreed : appointment.pet?.breed
            }
          </div>
          <div className="info-item">
            <span className="label">Gender:</span> {
              appointment.isWalkIn ? appointment.walkInPetGender : appointment.pet?.gender
            }
          </div>
          <div className="info-item">
            <span className="label">Age/Birth Date:</span> {
              appointment.pet?.birthDate ? formatLocalDate(new Date(appointment.pet.birthDate)) : 'Not provided'
            }
          </div>
          <div className="info-item">
            <span className="label">Weight:</span> {
              appointment.pet?.weight ? `${appointment.pet.weight} lbs` : 'Not recorded'
            }
          </div>
          <div className="info-item">
            <span className="label">Color:</span> {
              appointment.pet?.color || 'Not specified'
            }
          </div>
        </div>

        {/* Pet Tags */}
        {appointment.pet?.tags && Array.isArray(appointment.pet.tags) && appointment.pet.tags.length > 0 && (
          <div className="info-item" style={{ marginTop: '10px' }}>
            <span className="label">Pet Tags:</span>
            <div className="tags">
              {(appointment.pet.tags as any[]).map((tag: any, index: number) => (
                <span key={index} className="tag">
                  {typeof tag === 'string' ? tag : tag.name || 'Unknown'}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Pet Special Notes */}
        {appointment.pet?.specialNotes && (
          <div className="info-item" style={{ marginTop: '10px' }}>
            <span className="label">Pet Special Notes/History:</span>
            <div className="notes-section">
              {appointment.pet.specialNotes}
            </div>
          </div>
        )}
      </div>

      {/* Appointment Details */}
      <div className="section">
        <div className="section-title">✂️ SERVICES & APPOINTMENT DETAILS</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Service Type:</span> {appointment.type}
          </div>
          <div className="info-item">
            <span className="label">Scheduled Time:</span> {formatTime(appointment.time)}
          </div>
          <div className="info-item">
            <span className="label">Duration:</span> {appointment.duration}
          </div>
          <div className="info-item">
            <span className="label">Status:</span> {appointment.status}
          </div>
        </div>

        {/* Services */}
        {appointment.groomingServices && Array.isArray(appointment.groomingServices) && appointment.groomingServices.length > 0 && (
          <div className="info-item" style={{ marginTop: '10px' }}>
            <span className="label">Grooming Services:</span>
            <div style={{ marginTop: '5px' }}>
              {(appointment.groomingServices as string[]).map((service: string, index: number) => (
                <span key={index} className="tag" style={{ marginRight: '5px' }}>
                  {service}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Additional Services Info */}
        {appointment.type === 'boarding' && appointment.endDate && (
          <div className="info-item" style={{ marginTop: '10px' }}>
            <span className="label">Boarding End Date:</span> {formatLocalDate(new Date(appointment.endDate))}
          </div>
        )}

        {/* Appointment Notes */}
        <div className="info-item" style={{ marginTop: '15px' }}>
          <span className="label">📝 APPOINTMENT NOTES FROM BOOKING:</span>
          <div className="notes-section" style={{ minHeight: '50px', background: '#fff3cd', borderColor: '#856404' }}>
            {appointment.notes || 'No specific notes provided at time of booking.'}
          </div>
        </div>
      </div>

      {/* Current Service Requirements */}
      <div className="section">
        <div className="section-title">⚠️ CURRENT SERVICE REQUIREMENTS</div>
        <div className="notes-section" style={{ minHeight: '60px' }}>
          {healthNotes || appointment.healthNotes || ''}
        </div>
      </div>

      {/* Previous Service Notes */}
      <div className="section">
        <div className="section-title">📋 PREVIOUS SERVICE NOTES</div>
        <div className="notes-section" style={{ minHeight: '60px' }}>
          {notes || ''}
        </div>
      </div>

      {/* Payment Information */}
      <div className="section">
        <div className="section-title">💳 PAYMENT INFORMATION</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Service Fee:</span> ${appointment.serviceFee || '0.00'}
          </div>
          <div className="info-item">
            <span className="label">Tax:</span> ${appointment.taxAmount || '0.00'}
          </div>
          <div className="info-item">
            <span className="label">Tip:</span> ${appointment.tipAmount || '0.00'}
          </div>
          <div className="info-item">
            <span className="label">Total:</span> ${appointment.totalAmount || '0.00'}
          </div>
        </div>
      </div>

      {/* Check-in/Check-out Times */}
      <div className="section">
        <div className="section-title">⏰ SERVICE TIME TRACKING</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Check-in Time:</span> {
              appointment.checkedInAt 
                ? new Date(appointment.checkedInAt).toLocaleString()
                : '_________________'
            }
          </div>
          <div className="info-item">
            <span className="label">Check-out Time:</span> {
              appointment.checkedOutAt 
                ? new Date(appointment.checkedOutAt).toLocaleString()
                : '_________________'
            }
          </div>
          <div className="info-item">
            <span className="label">Late Status:</span> {
              appointment.isLate ? 'Yes - Late pickup' : 'No'
            }
          </div>
        </div>
      </div>

      {/* Important Information - Pet Tags */}
      {appointment.pet?.tags && Array.isArray(appointment.pet.tags) && appointment.pet.tags.length > 0 && (
        <div className="section" style={{ background: '#fef3c7', borderColor: '#f59e0b' }}>
          <div className="section-title" style={{ background: '#fde68a', color: '#92400e' }}>⚠️ IMPORTANT INFORMATION</div>
          <div className="tags">
            {(appointment.pet.tags as any[]).map((tag: any, index: number) => (
              <span key={index} className="tag" style={{ background: '#fef3c7', border: '1px solid #f59e0b', color: '#92400e', fontWeight: '600' }}>
                {typeof tag === 'string' ? tag : tag.name || 'Unknown'}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Signatures */}
      <div className="signature-section">
        <div className="section-title">✍️ SIGNATURES & AUTHORIZATION</div>
        <div className="info-grid">
          <div>
            <div className="label">Staff Signature:</div>
            <div className="signature-line"></div>
            <p style={{ fontSize: '10px', margin: '5px 0' }}>Staff Name & Date</p>
          </div>
          <div>
            <div className="label">Client Signature (Pickup):</div>
            <div className="signature-line"></div>
            <p style={{ fontSize: '10px', margin: '5px 0' }}>Client Name & Date</p>
          </div>
        </div>
      </div>
    </div>
  );
}