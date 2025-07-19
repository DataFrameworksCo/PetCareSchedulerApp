import { useEffect } from 'react';
import { AppointmentWithDetails } from '@shared/schema';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { AuthData } from '@/hooks/useAuth';

interface PrintAppointmentInfoProps {
  appointment: AppointmentWithDetails;
  onClose: () => void;
}

export function PrintAppointmentInfo({ appointment, onClose }: PrintAppointmentInfoProps) {
  const { data: authData } = useQuery<AuthData>({
    queryKey: ["/api/auth/me"],
  });

  const { data: petTags = [] } = useQuery({
    queryKey: ["/api/pets", appointment.pet?.id, "tags"],
    enabled: !!appointment.pet?.id && !appointment.isWalkIn,
  });

  // Debug logging for tags
  console.log("Fetching tags for pet ID:", appointment.pet?.id);
  console.log("Found tags for pet:", petTags);

  useEffect(() => {
    // Auto-print when component mounts
    const timer = setTimeout(() => {
      window.print();
    }, 100);

    return () => clearTimeout(timer);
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

  return (
    <div className="print-only fixed inset-0 bg-white z-50 overflow-auto">
      <div className="max-w-2xl mx-auto p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {authData?.organization?.name || 'Pet Scheduler Pro'}
          </h1>
          <h2 className="text-lg font-semibold text-gray-700">
            Appointment Check-In Receipt
          </h2>
          <p className="text-sm text-gray-600 mt-2">
            Generated on {format(new Date(), 'MMMM d, yyyy \'at\' h:mm a')}
          </p>
        </div>

        <div className="border-2 border-gray-300 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Check-In Sheet</h3>
          
          {/* Client Information */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-800 mb-2">Client Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-medium text-gray-700">Client Name:</p>
                <p className="text-gray-900 text-lg">
                  {appointment.isWalkIn 
                    ? appointment.walkInClientName || 'Walk-in Customer'
                    : appointment.client?.name || 'Unknown Client'
                  }
                </p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Phone Number:</p>
                <p className="text-gray-900 text-lg">
                  {appointment.isWalkIn 
                    ? appointment.walkInContactNumber || 'Not provided'
                    : appointment.client?.phone || 'Not provided'
                  }
                </p>
              </div>
              
              {appointment.client?.alternateContactPhone && (
                <div>
                  <p className="font-medium text-gray-700">Alternate Contact:</p>
                  <p className="text-gray-900">
                    {appointment.client?.alternateContactName || 'Alternate Contact'}: {appointment.client?.alternateContactPhone}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Pet Information */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-800 mb-2">Pet Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-medium text-gray-700">Pet Name:</p>
                <p className="text-gray-900 text-lg">
                  {appointment.isWalkIn 
                    ? appointment.walkInPetName || 'Walk-in Pet'
                    : appointment.pet?.name || 'Unknown Pet'
                  }
                </p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Age:</p>
                <p className="text-gray-900">
                  {appointment.pet?.birthDate ? (
                    (() => {
                      const birthDate = new Date(appointment.pet.birthDate);
                      const today = new Date();
                      const diffTime = today.getTime() - birthDate.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      
                      if (diffDays < 30) {
                        return `${diffDays} days`;
                      } else if (diffDays < 365) {
                        const months = Math.floor(diffDays / 30);
                        return `${months} months`;
                      } else {
                        const years = Math.floor(diffDays / 365);
                        const remainingDays = diffDays % 365;
                        const months = Math.floor(remainingDays / 30);
                        return months > 0 ? `${years} years, ${months} months` : `${years} years`;
                      }
                    })()
                  ) : (
                    appointment.pet?.age ? `${appointment.pet.age} ${appointment.pet.ageUnit || 'years'}` : 'Not specified'
                  )}
                </p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Color:</p>
                <p className="text-gray-900">{appointment.pet?.color || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Gender:</p>
                <p className="text-gray-900">{appointment.pet?.gender || 'Not specified'}</p>
              </div>
            </div>
          </div>

          {/* Service Information */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-800 mb-2">Service Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-medium text-gray-700">Service Type:</p>
                <p className="text-gray-900 text-lg">{appointment.type}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Duration:</p>
                <p className="text-gray-900">{appointment.duration}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Date:</p>
                <p className="text-gray-900">{formatDate(appointment.date)}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Time:</p>
                <p className="text-gray-900">{formatTime(appointment.time)}</p>
              </div>
            </div>
          </div>

          {/* Pet Tags */}
          {appointment.pet && !appointment.isWalkIn && (
            <div className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-2">Pet Tags</h4>
              <div className="flex flex-wrap gap-2">
                {petTags && petTags.length > 0 ? (
                  petTags
                    .filter((tagData: any) => tagData && tagData.tag && tagData.tag.name) // Filter out invalid tags
                    .map((tagData: any, index: number) => (
                      <span 
                        key={tagData.id || index} 
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                        style={{ backgroundColor: tagData.tag.color || '#f3f4f6', color: '#000' }}
                      >
                        {tagData.tag.name}
                      </span>
                    ))
                ) : (
                  <span className="text-gray-500 italic">No tags assigned</span>
                )}
              </div>
            </div>
          )}

          {/* Previous Service Notes */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-800 mb-2">Previous Service Notes</h4>
            <div className="border border-gray-300 rounded p-3 bg-gray-50">
              {appointment.pet?.specialNotes ? (
                <p className="text-gray-900">{appointment.pet.specialNotes}</p>
              ) : (
                <p className="text-gray-500 italic">No previous service notes on file</p>
              )}
            </div>
          </div>

          {/* Current Service Requirements */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-800 mb-2">Current Service Requirements</h4>
            <div className="border border-gray-300 rounded p-3 bg-gray-50">
              {appointment.notes ? (
                <p className="text-gray-900">{appointment.notes}</p>
              ) : (
                <p className="text-gray-500 italic">No specific requirements noted</p>
              )}
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="font-medium text-gray-700">Status:</p>
            <p className="text-green-600 font-semibold">✓ CHECKED IN</p>
            <p className="text-sm text-gray-600 mt-1">
              Checked in at {format(new Date(), 'h:mm a')}
            </p>
          </div>
        </div>

        <div className="text-center text-sm text-gray-600">
          <p>Thank you for choosing {authData?.organization?.name || 'Pet Scheduler Pro'}!</p>
          <p>Please keep this receipt for your records.</p>
        </div>

        {/* Close button for screen view */}
        <div className="no-print text-center mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>

      <style jsx>{`
        @media print {
          .no-print {
            display: none !important;
          }
          .print-only {
            position: static !important;
            background: white !important;
          }
        }
        
        @media screen {
          .print-only {
            display: block;
          }
        }
      `}</style>
    </div>
  );
}