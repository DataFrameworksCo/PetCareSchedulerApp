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
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Appointment Details</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="font-medium text-gray-700">Client:</p>
              <p className="text-gray-900">
                {appointment.isWalkIn 
                  ? appointment.walkInClientName || 'Walk-in Customer'
                  : appointment.client?.name || 'Unknown Client'
                }
              </p>
            </div>
            
            <div>
              <p className="font-medium text-gray-700">Pet:</p>
              <p className="text-gray-900">
                {appointment.isWalkIn 
                  ? appointment.walkInPetName || 'Walk-in Pet'
                  : appointment.pet?.name || 'Unknown Pet'
                }
              </p>
            </div>
            
            <div>
              <p className="font-medium text-gray-700">Service:</p>
              <p className="text-gray-900">{appointment.type}</p>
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

          {appointment.pet && !appointment.isWalkIn && (
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="font-medium text-gray-700">Breed:</p>
                <p className="text-gray-900">{appointment.pet.breed || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Age:</p>
                <p className="text-gray-900">{appointment.pet.age || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Color:</p>
                <p className="text-gray-900">{appointment.pet.color || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Gender:</p>
                <p className="text-gray-900">{appointment.pet.gender || 'Not specified'}</p>
              </div>
            </div>
          )}

          {appointment.isWalkIn && (
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="font-medium text-gray-700">Breed:</p>
                <p className="text-gray-900">{appointment.walkInPetBreed || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Gender:</p>
                <p className="text-gray-900">{appointment.walkInPetGender || 'Not specified'}</p>
              </div>
              
              <div>
                <p className="font-medium text-gray-700">Contact:</p>
                <p className="text-gray-900">{appointment.walkInContactNumber || 'Not provided'}</p>
              </div>
            </div>
          )}

          {appointment.notes && (
            <div className="mb-4">
              <p className="font-medium text-gray-700">Notes:</p>
              <p className="text-gray-900">{appointment.notes}</p>
            </div>
          )}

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