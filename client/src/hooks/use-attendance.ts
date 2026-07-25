import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { Meeting, Attendance, InsertAttendance } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useMeetings(ministryId: number) {
  return useQuery<Meeting[]>({
    queryKey: [api.meetings.list.path, ministryId],
  });
}

export function useMeeting(id: number) {
  return useQuery<Meeting>({
    queryKey: [api.meetings.get.path, id],
    enabled: !!id,
  });
}

export function useCreateMeeting() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { ministryId: number; data: any }) => {
      const res = await fetch(buildUrl(api.meetings.create.path, { id: data.ministryId }), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to create meeting");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.meetings.list.path] });
      toast({ title: "Success", description: "Meeting created successfully" });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.meetings.delete.path, { id }), {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete meeting");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.meetings.list.path] });
      toast({ title: "Success", description: "Meeting deleted" });
    },
  });
}

export function useAttendance(meetingId: number) {
  return useQuery<(Attendance & { member: any })[]>({
    queryKey: [api.attendance.list.path, meetingId],
  });
}

export function useAttendanceStats(meetingId: number) {
  return useQuery({
    queryKey: [api.attendance.stats.path, meetingId],
    queryFn: async () => {
      const res = await fetch(buildUrl(api.attendance.stats.path, { id: meetingId }));
      if (!res.ok) throw new Error("Failed to fetch attendance stats");
      return res.json();
    },
  });
}

export function useRecordAttendance() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ meetingId, records }: { meetingId: number; records: any[] }) => {
      const results = [];
      for (const record of records) {
        const res = await fetch(buildUrl(api.attendance.record.path, { id: meetingId }), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || "Failed to record attendance");
        }
        results.push(await res.json());
      }
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.attendance.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.attendance.stats.path] });
      toast({ title: "Success", description: "Attendance recorded" });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });
}