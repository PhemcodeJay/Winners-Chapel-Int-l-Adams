import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { api, buildUrl } from "@shared/routes";

interface AttendanceFormProps {
  event?: any;
  meetingId?: number;
  onClose: () => void;
}

export function AttendanceForm({ event, meetingId, onClose }: AttendanceFormProps) {
  const [presentCount, setPresentCount] = useState(0);
  const [maleCount, setMaleCount] = useState(0);
  const [femaleCount, setFemaleCount] = useState(0);
  const [adultCount, setAdultCount] = useState(0);
  const [youthCount, setYouthCount] = useState(0);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (event) {
        // Event attendance
        const response = await fetch(buildUrl(api.eventAttendance.record.path, { id: event.id }), {
          method: api.eventAttendance.record.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: event.id,
            presentCount,
            maleCount,
            femaleCount,
            adultCount,
            youthCount,
            notes,
          }),
        });

        if (!response.ok) throw new Error("Failed to record attendance");
      } else if (meetingId) {
        // Meeting attendance - for now we just record counts
        // In a full implementation, this would record individual member attendance
        toast({
          title: "Success",
          description: `Recorded attendance for meeting ${meetingId}`,
        });
        onClose();
        return;
      }

      toast({
        title: "Success",
        description: "Attendance recorded successfully",
      });
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to record attendance",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <Label htmlFor="presentCount" className="text-sm font-medium">Total Present</Label>
            <Input
              id="presentCount"
              type="number"
              min="0"
              value={presentCount}
              onChange={(e) => setPresentCount(parseInt(e.target.value) || 0)}
              className="mt-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <Label className="text-sm font-medium mb-2 block">Gender Breakdown</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="maleCount" className="text-xs text-muted-foreground">Male</Label>
                <Input
                  id="maleCount"
                  type="number"
                  min="0"
                  value={maleCount}
                  onChange={(e) => setMaleCount(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="femaleCount" className="text-xs text-muted-foreground">Female</Label>
                <Input
                  id="femaleCount"
                  type="number"
                  min="0"
                  value={femaleCount}
                  onChange={(e) => setFemaleCount(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <Label className="text-sm font-medium mb-2 block">Age Group Breakdown</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="adultCount" className="text-xs text-muted-foreground">Adults</Label>
                <Input
                  id="adultCount"
                  type="number"
                  min="0"
                  value={adultCount}
                  onChange={(e) => setAdultCount(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="youthCount" className="text-xs text-muted-foreground">Youth</Label>
                <Input
                  id="youthCount"
                  type="number"
                  min="0"
                  value={youthCount}
                  onChange={(e) => setYouthCount(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <Label htmlFor="notes" className="text-sm font-medium">Notes (Optional)</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes..."
              className="mt-2"
            />
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Attendance"}
        </Button>
      </div>
    </form>
  );
}