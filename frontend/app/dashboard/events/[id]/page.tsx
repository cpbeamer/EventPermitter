'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { 
  CalendarIcon, 
  MapPinIcon, 
  UserGroupIcon,
  DocumentTextIcon,
  PaperClipIcon,
  ClipboardDocumentCheckIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

export default function EventDetailsPage({ params }: { params: { id: string } }) {
  const [activeTab, setActiveTab] = useState('overview');
  const queryClient = useQueryClient();

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', params.id],
    queryFn: async () => {
      const response = await api.get(`/events/${params.id}`);
      return response.data;
    },
  });

  const generatePermitsMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/permits/generate', { eventId: params.id });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Permits generated successfully');
      queryClient.invalidateQueries({ queryKey: ['event', params.id] });
    },
    onError: () => {
      toast.error('Failed to generate permits');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!event) {
    return <div>Event not found</div>;
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: CalendarIcon },
    { id: 'permits', name: 'Permits', icon: DocumentTextIcon, count: event.permits.length },
    { id: 'attachments', name: 'Attachments', icon: PaperClipIcon, count: event.attachments.length },
    { id: 'inspections', name: 'Inspections', icon: ClipboardDocumentCheckIcon, count: event.inspections.length },
    { id: 'audit', name: 'Audit Trail', icon: ChartBarIcon },
  ];

  return (
    <div>
      {/* Header */}
      <div className="bg-white shadow rounded-lg mb-6">
        <div className="px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center">
              <CalendarIcon className="h-4 w-4 mr-1" />
              {format(new Date(event.startDate), 'MMM d, yyyy')}
            </div>
            <div className="flex items-center">
              <MapPinIcon className="h-4 w-4 mr-1" />
              {event.location.city}, {event.location.state}
            </div>
            <div className="flex items-center">
              <UserGroupIcon className="h-4 w-4 mr-1" />
              {event.expectedAttendance.toLocaleString()} attendees
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow rounded-lg">
        <div className="border-b">
          <nav className="flex -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-6 py-3 text-sm font-medium border-b-2 ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5 mr-2" />
                {tab.name}
                {tab.count !== undefined && (
                  <span className="ml-2 bg-gray-100 text-gray-600 py-0.5 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Event Details</h3>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {event.status}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Address</dt>
                  <dd className="mt-1 text-sm text-gray-900">{event.location.address}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Alcohol Service</dt>
                  <dd className="mt-1 text-sm text-gray-900">{event.hasAlcohol ? 'Yes' : 'No'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Food Service</dt>
                  <dd className="mt-1 text-sm text-gray-900">{event.hasFood ? 'Yes' : 'No'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Street Closure</dt>
                  <dd className="mt-1 text-sm text-gray-900">{event.requiresStreetClosure ? 'Yes' : 'No'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Pyrotechnics</dt>
                  <dd className="mt-1 text-sm text-gray-900">{event.hasPyrotechnics ? 'Yes' : 'No'}</dd>
                </div>
              </dl>
              
              {event.description && (
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-500">Description</h4>
                  <p className="mt-1 text-sm text-gray-900">{event.description}</p>
                </div>
              )}
            </div>
          )}

          {/* Permits Tab */}
          {activeTab === 'permits' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Required Permits</h3>
                {event.permits.length === 0 && (
                  <button
                    onClick={() => generatePermitsMutation.mutate()}
                    disabled={generatePermitsMutation.isPending}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {generatePermitsMutation.isPending ? 'Generating...' : 'Generate Permits'}
                  </button>
                )}
              </div>
              
              {event.permits.length > 0 ? (
                <div className="space-y-4">
                  {event.permits.map((permit: any) => (
                    <div key={permit.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {permit.type.replace(/_/g, ' ')}
                          </h4>
                          <p className="text-sm text-gray-500 mt-1">{permit.requiredReason}</p>
                          <div className="mt-2 flex items-center space-x-4 text-sm">
                            <span>Est. Cost: ${permit.estimatedCost}</span>
                            <span>Processing: {permit.processingDays} days</span>
                          </div>
                        </div>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          permit.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                          permit.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                          permit.status === 'IN_REVIEW' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {permit.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No permits generated yet.</p>
              )}
            </div>
          )}

          {/* Attachments Tab */}
          {activeTab === 'attachments' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Documents</h3>
              {event.attachments.length > 0 ? (
                <div className="space-y-2">
                  {event.attachments.map((attachment: any) => (
                    <div key={attachment.id} className="flex items-center justify-between border rounded p-3">
                      <div className="flex items-center">
                        <PaperClipIcon className="h-5 w-5 text-gray-400 mr-2" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{attachment.fileName}</p>
                          <p className="text-xs text-gray-500">
                            {attachment.type.replace(/_/g, ' ')} • {(attachment.fileSize / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button className="text-indigo-600 hover:text-indigo-900 text-sm">
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No documents uploaded yet.</p>
              )}
            </div>
          )}

          {/* Inspections Tab */}
          {activeTab === 'inspections' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Scheduled Inspections</h3>
              {event.inspections.length > 0 ? (
                <div className="space-y-4">
                  {event.inspections.map((inspection: any) => (
                    <div key={inspection.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {inspection.type.replace(/_/g, ' ')}
                          </h4>
                          <p className="text-sm text-gray-500 mt-1">
                            Scheduled: {format(new Date(inspection.scheduledDate), 'MMM d, yyyy h:mm a')}
                          </p>
                          {inspection.inspectorName && (
                            <p className="text-sm text-gray-500">Inspector: {inspection.inspectorName}</p>
                          )}
                        </div>
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {inspection.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No inspections scheduled yet.</p>
              )}
            </div>
          )}

          {/* Audit Trail Tab */}
          {activeTab === 'audit' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Audit Trail</h3>
              <div className="space-y-2">
                {event.auditLogs.map((log: any) => (
                  <div key={log.id} className="border-l-2 border-gray-200 pl-4 py-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{log.action.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-gray-500">
                          {log.user.firstName} {log.user.lastName} • {format(new Date(log.timestamp), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}