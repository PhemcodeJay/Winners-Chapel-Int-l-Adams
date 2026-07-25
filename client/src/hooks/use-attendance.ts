import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

// Meeting hooks (new)
export function useMeetings(ministryId: number) {
  return useQuery({
    queryKey: [api.meetings.list.path, ministryId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.meetings.list.path, { id: ministryId }));
      if (!res.ok) throw new Error("Failed to fetch meetings");
      return api.meetings.list.responses[200].parse(await res.json());
    },
    enabled: !!ministryId,
  });
}

export function useCreateMeeting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ministryId, data }: { ministryId: number; data: any }) => {
      const res = await fetch(buildUrl(api.meetings.create.path, { id: ministryId }), {
        method: api.meetings.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create meeting");
      return api.meetings.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.meetings.list.path] });
    },
  });
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.meetings.delete.path, { id }), {
        method: api.meetings.delete.method,
      });
      if (!res.ok) throw new Error("Failed to delete meeting");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.meetings.list.path] });
    },
  });
}

// Meeting attendance hooks (existing)
export function useAttendance(meetingId: number) {
  return useQuery({
    queryKey: [api.attendance.list.path, meetingId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.attendance.list.path, { id: meetingId }));
      if (!res.ok) throw new Error("Failed to fetch attendance");
      return api.attendance.list.responses[200].parse(await res.json());
    },
    enabled: !!meetingId,
  });
}

export function useAttendanceStats(meetingId: number) {
  return useQuery({
    queryKey: [api.attendance.stats.path, meetingId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.attendance.stats.path, { id: meetingId }));
      if (!res.ok) throw new Error("Failed to fetch attendance stats");
      return api.attendance.stats.responses[200].parse(await res.json());
    },
    enabled: !!meetingId,
  });
}

export function useRecordAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ meetingId, records }: { meetingId: number; records: any[] }) => {
      // Record attendance for each member
      const promises = records.map((record) =>
        fetch(buildUrl(api.attendance.record.path, { id: meetingId }), {
          method: api.attendance.record.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        })
      );
      const responses = await Promise.all(promises);
      if (!responses.every((r) => r.ok)) {
        throw new Error("Failed to record attendance");
      }
      return Promise.all(responses.map((r) => r.json()));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.attendance.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.attendance.stats.path] });
    },
  });
}

// Event attendance hooks (new)
export function useEventAttendance(eventId: number) {
  return useQuery({
    queryKey: [api.eventAttendance.stats.path, eventId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.eventAttendance.stats.path, { id: eventId }));
      if (!res.ok) throw new Error("Failed to fetch event attendance");
      return api.eventAttendance.stats.responses[200].parse(await res.json());
    },
    enabled: !!eventId,
  });
}

export function useRecordEventAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { eventId: number; presentCount: number; maleCount: number; femaleCount: number; adultCount: number; youthCount: number; notes?: string }) => {
      const res = await fetch(buildUrl(api.eventAttendance.record.path, { id: data.eventId }), {
        method: api.eventAttendance.record.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to record event attendance");
      return api.eventAttendance.record.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.eventAttendance.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.events.list.path] });
    },
  });
}