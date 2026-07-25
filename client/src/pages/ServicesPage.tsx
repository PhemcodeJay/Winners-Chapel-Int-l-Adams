import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useServices, useCreateService } from "@/hooks/use-events";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Users, Calendar } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertServiceSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export default function ServicesPage() {
  const { data: services, isLoading } = useServices();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [showAttendance, setShowAttendance] = useState(false);

  const selectedDateServices = services?.filter(s => {
    if (!selectedService) return true;
    return s.id === selectedService.id;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader title="Services" description="Track and manage church services">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Log Service
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log New Service</DialogTitle>
            </DialogHeader>
            <ServiceForm onClose={() => setIsOpen(false)} />
          </DialogContent>
        </Dialog>
      </PageHeader>

      {showAttendance && selectedService && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Attendance for {selectedService.title}</h3>
            <Button variant="outline" size="sm" onClick={() => setShowAttendance(false)}>Close</Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-2">Service Details</h4>
                <p className="text-sm text-muted-foreground">
                  Date: {new Date(selectedService.date).toLocaleDateString()}
                </p>
                {selectedService.notes && (
                  <p className="text-sm text-muted-foreground mt-2">{selectedService.notes}</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium mb-2">Quick Stats</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs text-muted-foreground">Total Attendance</div>
                    <div className="text-xl font-bold">{selectedService.attendanceCount || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Offering</div>
                    <div className="text-xl font-bold">${((selectedService.offeringAmount || 0) / 100).toLocaleString()}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {services?.map((service) => (
          <Card key={service.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-lg">{service.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    <Calendar className="inline h-3 w-3 mr-1" />
                    {new Date(service.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-4 gap-2 my-4">
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="text-xs text-muted-foreground">Total</div>
                  <div className="text-lg font-bold">{service.attendanceCount || 0}</div>
                </div>
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="text-xs text-muted-foreground">Male</div>
                  <div className="text-lg font-bold">{service.maleCount || 0}</div>
                </div>
                <div className="text-center p-2 bg-pink-50 rounded">
                  <div className="text-xs text-muted-foreground">Female</div>
                  <div className="text-lg font-bold">{service.femaleCount || 0}</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded">
                  <div className="text-xs text-muted-foreground">Youth</div>
                  <div className="text-lg font-bold">{service.youthCount || 0}</div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="flex-1"
                  onClick={() => { setSelectedService(service); setShowAttendance(true); }}
                >
                  <Users className="mr-2 h-4 w-4" />
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {services?.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            No services logged yet. Create your first service.
          </div>
        )}
      </div>
    </div>
  );
}

function ServiceForm({ onClose }: { onClose: () => void }) {
  const { mutate, isPending } = useCreateService();
  const { toast } = useToast();

  const formSchema = insertServiceSchema.extend({
    date: z.coerce.date(),
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      date: new Date(),
      attendanceCount: 0,
      maleCount: 0,
      femaleCount: 0,
      adultCount: 0,
      youthCount: 0,
      offeringAmount: 0,
      notes: "",
    },
  });

  function onSubmit(data: any) {
    mutate(data, {
      onSuccess: () => {
        toast({ title: "Success", description: "Service logged successfully" });
        onClose();
        form.reset();
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err.message });
      },
    });
  }

  return (
    <DialogContent className="sm:max-w-[600px]">
      <DialogHeader>
        <DialogTitle>Log Service</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Title</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g., Sunday Service, Midweek Service" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input 
                      type="date" 
                      {...field} 
                      value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="offeringAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Offering Amount (cents)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      {...field} 
                      onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      placeholder="0"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormLabel className="text-base font-semibold">Attendance Counts</FormLabel>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <FormField
                control={form.control}
                name="attendanceCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Present</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div></div>
              <FormField
                control={form.control}
                name="maleCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Male</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="femaleCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Female</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="adultCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Adults</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="youthCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Youth</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes (Optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} value={field.value || ''} placeholder="Any additional notes..." />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Logging..." : "Log Service"}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}