import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Ministry, Member, InsertMinistry } from "@shared/schema";
import { api } from "@shared/routes";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMinistrySchema } from "@shared/schema";
import { Plus, Users, Music, Camera, ShieldCheck, UserCircle, Calendar, ClipboardList, Trash2 } from "lucide-react";
import { useMeetings, useCreateMeeting, useDeleteMeeting, useAttendance, useAttendanceStats, useRecordAttendance } from "@/hooks/use-attendance";

export default function MinistriesPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedMinistry, setSelectedMinistry] = useState<Ministry | null>(null);
  const [showMeetings, setShowMeetings] = useState(false);
  const [showAttendance, setShowAttendance] = useState<number | null>(null);
  const [attendanceData, setAttendanceData] = useState<Record<number, string>>({});

  const { data: ministries = [], isLoading: loadingMinistries } = useQuery<Ministry[]>({
    queryKey: [api.ministries.list.path],
  });

  const { data: members = [] } = useQuery<Member[]>({
    queryKey: [api.members.list.path],
  });

  const { data: meetings = [] } = useMeetings(selectedMinistry?.id || 0);
  const { data: attendanceRecords = [] } = useAttendance(showAttendance || 0);
  const { data: attendanceStats } = useAttendanceStats(showAttendance || 0);

  const createMeetingMutation = useCreateMeeting();
  const deleteMeetingMutation = useDeleteMeeting();
  const recordAttendanceMutation = useRecordAttendance();

  const ministryMutation = useMutation({
    mutationFn: async (data: InsertMinistry) => {
      const res = await fetch(api.ministries.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create ministry");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.ministries.list.path] });
      toast({ title: "Success", description: "Ministry created successfully" });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const form = useForm<InsertMinistry>({
    resolver: zodResolver(insertMinistrySchema),
    defaultValues: {
      name: "",
      type: "choir",
      description: "",
      leaderId: null,
    },
  });

  const meetingForm = useForm({
    defaultValues: {
      title: "",
      description: "",
      date: new Date().toISOString().split('T')[0],
      startTime: "09:00",
      endTime: "10:00",
      location: "",
    },
  });

  const getIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "choir": return <Music className="h-5 w-5" />;
      case "media": return <Camera className="h-5 w-5" />;
      case "usher": return <ShieldCheck className="h-5 w-5" />;
      default: return <Users className="h-5 w-5" />;
    }
  };

  const onMeetingSubmit = (data: any) => {
    if (!selectedMinistry) return;
    const startDateTime = new Date(`${data.date}T${data.startTime}`);
    const endDateTime = new Date(`${data.date}T${data.endTime}`);
    createMeetingMutation.mutate({
      ministryId: selectedMinistry.id,
      data: {
        ...data,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
      },
    });
    meetingForm.reset();
  };

  const handleRecordAttendance = async () => {
    if (!showAttendance) return;
    const records = Object.entries(attendanceData).map(([memberId, status]) => ({
      memberId: parseInt(memberId),
      status,
    }));
    
    // Record all attendance records
    await recordAttendanceMutation.mutateAsync({ meetingId: showAttendance, records });
    
    // Clear form
    setShowAttendance(null);
    setAttendanceData({});
    
    toast({
      title: "Success",
      description: "Attendance recorded successfully",
    });
  };

  const ministryMembers = selectedMinistry 
    ? members.filter(m => m.id === selectedMinistry.leaderId || 
        ministries.some(ministry => ministry.id === selectedMinistry.id && ministry.leaderId === m.id))
    : [];

  return (
    <div className="space-y-8">
      <PageHeader 
        title="Ministries" 
        description="Manage church groups, choirs, and service teams"
      >
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-ministry">
              <Plus className="mr-2 h-4 w-4" />
              Add Ministry
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Ministry</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => ministryMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ministry Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Youth Choir" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="choir">Choir</SelectItem>
                          <SelectItem value="media">Media Team</SelectItem>
                          <SelectItem value="usher">Ushers / Greeters</SelectItem>
                          <SelectItem value="small_group">Small Group</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="leaderId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ministry Leader</FormLabel>
                      <Select 
                        onValueChange={(v) => field.onChange(v === "none" ? null : parseInt(v))} 
                        value={field.value?.toString() || "none"}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a leader" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">No leader assigned</SelectItem>
                          {members.map(m => (
                            <SelectItem key={m.id} value={m.id.toString()}>
                              {m.firstName} {m.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Brief purpose of the ministry" value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={ministryMutation.isPending}>
                  {ministryMutation.isPending ? "Creating..." : "Create Ministry"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {!showMeetings ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ministries.map((ministry) => {
            const leader = members.find(m => m.id === ministry.leaderId);
            return (
              <Card key={ministry.id} className="hover-elevate">
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                  <div className="space-y-1">
                    <CardTitle className="text-xl">{ministry.name}</CardTitle>
                    <CardDescription className="capitalize">{ministry.type} Ministry</CardDescription>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    {getIcon(ministry.type)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mt-4 space-y-4">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <UserCircle className="mr-2 h-4 w-4" />
                      Leader: {leader ? `${leader.firstName} ${leader.lastName}` : "Not assigned"}
                    </div>
                    <p className="text-sm line-clamp-2">
                      {ministry.description || "No description provided."}
                    </p>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        className="flex-1"
                        size="sm"
                        onClick={() => { setSelectedMinistry(ministry); setShowMeetings(true); }}
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        Meetings
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {ministries.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
              No ministries found. Start by creating one.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <Button variant="outline" onClick={() => { setShowMeetings(false); setSelectedMinistry(null); }}>
            ← Back to Ministries
          </Button>
          
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-semibold">{selectedMinistry?.name} - Meetings</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Schedule Meeting
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Schedule Meeting</DialogTitle>
                </DialogHeader>
                <Form {...meetingForm}>
                  <form onSubmit={meetingForm.handleSubmit(onMeetingSubmit)} className="space-y-4">
                    <FormField
                      control={meetingForm.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Meeting Title</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={meetingForm.control}
                        name="date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Date</FormLabel>
                            <FormControl><Input type="date" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={meetingForm.control}
                        name="location"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Location</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={meetingForm.control}
                        name="startTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Time</FormLabel>
                            <FormControl><Input type="time" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={meetingForm.control}
                        name="endTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Time</FormLabel>
                            <FormControl><Input type="time" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={meetingForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={createMeetingMutation.isPending}>
                      {createMeetingMutation.isPending ? "Creating..." : "Create Meeting"}
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {meetings.map((meeting) => (
              <Card key={meeting.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg">{meeting.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {new Date(meeting.date).toLocaleDateString()} • {meeting.location || "No location"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowAttendance(meeting.id)}
                    >
                      <ClipboardList className="mr-2 h-4 w-4" />
                      Attendance
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => { if(confirm('Delete this meeting?')) deleteMeetingMutation.mutate(meeting.id); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {meetings.length === 0 && (
              <div className="text-center p-8 bg-muted/20 rounded-lg border border-dashed">
                <p className="text-muted-foreground">No meetings scheduled yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showAttendance && (
        <Dialog open={!!showAttendance} onOpenChange={() => setShowAttendance(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Take Attendance - {ministries.find(m => m.id === selectedMinistry?.id)?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-2">Member Attendance</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {members.filter(m => m.status === 'active').map((member) => (
                        <div key={member.id} className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">{member.firstName} {member.lastName}</span>
                          <select
                            value={attendanceData[member.id] || "present"}
                            onChange={(e) => setAttendanceData({ ...attendanceData, [member.id]: e.target.value })}
                            className="border rounded px-2 py-1 text-sm"
                          >
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="late">Late</option>
                            <option value="excused">Excused</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-medium mb-2">Demographics Summary</h4>
                    <p className="text-sm text-muted-foreground mb-2">Demographics are automatically calculated from member profiles.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 bg-blue-50 rounded">
                        <div className="text-xs text-muted-foreground">Total Active</div>
                        <div className="text-lg font-bold">{members.filter(m => m.status === 'active').length}</div>
                      </div>
                      <div className="p-2 bg-green-50 rounded">
                        <div className="text-xs text-muted-foreground">Expected Present</div>
                        <div className="text-lg font-bold text-green-600">
                          {Object.values(attendanceData).filter(s => s === 'present').length}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setShowAttendance(null); setAttendanceData({}); }}>Cancel</Button>
                <Button onClick={handleRecordAttendance} disabled={recordAttendanceMutation.isPending}>
                  {recordAttendanceMutation.isPending ? "Saving..." : "Save Attendance"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}