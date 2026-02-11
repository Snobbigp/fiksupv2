import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Wrench, Check, ChevronsUpDown } from "lucide-react";
import { repairRequestSchema, type RepairRequestFormData } from "@/lib/validations";
import { cn } from "@/lib/utils";
import { z } from "zod";
import Header from "@/components/Header";

// Generate years from 2026 down to 1901
const years = Array.from({ length: 126 }, (_, i) => (2026 - i).toString());

const YearCombobox = ({ 
  value, 
  onValueChange 
}: { 
  value: string; 
  onValueChange: (value: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const filteredYears = useMemo(() => {
    if (!searchValue) return years;
    return years.filter(year => year.startsWith(searchValue));
  }, [searchValue]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {value || "Select year"}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput 
            placeholder="Search year..." 
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            <CommandEmpty>No year found.</CommandEmpty>
            <CommandGroup>
              {filteredYears.map((year) => (
                <CommandItem
                  key={year}
                  value={year}
                  onSelect={() => {
                    onValueChange(year);
                    setOpen(false);
                    setSearchValue("");
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === year ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {year}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const SubmitRequest = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const { user, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingZip, setIsLoadingZip] = useState(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState(!!editId);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    title: "",
    firstName: "",
    lastName: "",
    serviceType: "",
    vehicleMake: "",
    vehicleModel: "",
    vehicleYear: "",
    licensePlate: "",
    licensePlateState: "",
    description: "",
    urgency: "normal",
    preferredDate: "",
    preferredTime: "",
    city: "",
    state: "",
    zipCode: "",
    radius: "15+",
    preferredContactMethod: "email",
    contactPhone: "",
    contactEmail: "",
  });

  // Load existing request data when editing
  useEffect(() => {
    const loadRequestForEdit = async () => {
      if (!editId || !user) return;
      
      setIsLoadingEdit(true);
      try {
        const { data, error } = await supabase
          .from("repair_requests")
          .select("*")
          .eq("id", editId)
          .eq("user_id", user.id)
          .is("accepted_by_shop_id", null)
          .maybeSingle();

        if (error || !data) {
          toast.error("Request not found or cannot be edited");
          navigate("/my-requests");
          return;
        }

        setFormData({
          title: data.contact_title || "",
          firstName: data.contact_first_name || "",
          lastName: data.contact_last_name || "",
          serviceType: data.service_type || "",
          vehicleMake: data.vehicle_make || "",
          vehicleModel: data.vehicle_model || "",
          vehicleYear: data.vehicle_year?.toString() || "",
          licensePlate: data.license_plate || "",
          licensePlateState: data.license_plate_state || "",
          description: data.description || "",
          urgency: data.urgency || "normal",
          preferredDate: data.preferred_date || "",
          preferredTime: data.preferred_time || "",
          city: data.city || "",
          state: data.state || "",
          zipCode: data.zip_code || "",
          radius: data.radius || "15+",
          preferredContactMethod: data.preferred_contact_method || "email",
          contactPhone: data.contact_phone || "",
          contactEmail: data.contact_email || "",
        });
      } catch (error) {
        console.error("Error loading request for edit:", error);
        toast.error("Failed to load request");
        navigate("/my-requests");
      } finally {
        setIsLoadingEdit(false);
      }
    };

    if (!loading) {
      loadRequestForEdit();
    }
  }, [editId, user, loading, navigate]);

  // Lookup city and state from ZIP code
  const handleZipCodeChange = async (zipCode: string) => {
    setFormData(prev => ({ ...prev, zipCode }));
    
    // Only lookup if we have a valid 5-digit ZIP
    if (!/^\d{5}$/.test(zipCode)) return;
    
    setIsLoadingZip(true);
    try {
      const response = await fetch(`https://api.zippopotam.us/us/${zipCode}`);
      if (response.ok) {
        const data = await response.json();
        if (data.places && data.places.length > 0) {
          setFormData(prev => ({
            ...prev,
            city: data.places[0]['place name'],
            state: data.places[0]['state abbreviation'],
          }));
        }
      }
    } catch (error) {
      console.log('ZIP lookup failed:', error);
    } finally {
      setIsLoadingZip(false);
    }
  };

  const validateForm = () => {
    try {
      repairRequestSchema.parse(formData);
      setValidationErrors({});
      
      // Validate name fields
      if (!formData.firstName.trim()) {
        toast.error("Please enter your first name");
        return false;
      }
      if (!formData.lastName.trim()) {
        toast.error("Please enter your last name");
        return false;
      }
      
      // Additional check for contact info based on selected method
      if ((formData.preferredContactMethod === "phone" || formData.preferredContactMethod === "text") && !formData.contactPhone) {
        toast.error("Please enter your phone number for your selected contact method");
        return false;
      }
      if (formData.preferredContactMethod === "email" && !user && !formData.contactEmail) {
        toast.error("Please enter your email address");
        return false;
      }
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          const path = err.path.join('.');
          errors[path] = err.message;
        });
        setValidationErrors(errors);
        toast.error(error.errors[0].message);
      }
      return false;
    }
  };

  const submitRequestWithData = async (data: typeof formData) => {
    setIsSubmitting(true);

    try {
      if (editId) {
        // Update existing request
        const { error } = await supabase
          .from("repair_requests")
          .update({
            vehicle_year: parseInt(data.vehicleYear) || new Date().getFullYear(),
            vehicle_make: data.vehicleMake,
            vehicle_model: data.vehicleModel,
            license_plate: data.licensePlate || null,
            license_plate_state: data.licensePlateState || null,
            service_type: data.serviceType,
            description: data.description,
            urgency: data.urgency,
            preferred_date: data.preferredDate || null,
            preferred_time: data.preferredTime || null,
            city: data.city,
            state: data.state,
            zip_code: data.zipCode,
            radius: data.radius,
            preferred_contact_method: data.preferredContactMethod,
            contact_phone: data.contactPhone || null,
            contact_email: data.contactEmail || null,
            contact_title: data.title || null,
            contact_first_name: data.firstName,
            contact_last_name: data.lastName,
          })
          .eq("id", editId)
          .eq("user_id", user?.id);

        if (error) throw error;

        toast.success("Request updated successfully!");
        navigate("/my-requests");
      } else {
        // Use edge function to bypass RLS for anonymous submissions
        const { data: result, error } = await supabase.functions.invoke("submit-request", {
          body: {
            user_id: user?.id || null,
            vehicle_year: parseInt(data.vehicleYear) || new Date().getFullYear(),
            vehicle_make: data.vehicleMake,
            vehicle_model: data.vehicleModel,
            license_plate: data.licensePlate || null,
            license_plate_state: data.licensePlateState || null,
            service_type: data.serviceType,
            description: data.description,
            urgency: data.urgency,
            preferred_date: data.preferredDate || null,
            preferred_time: data.preferredTime || null,
            city: data.city,
            state: data.state,
            zip_code: data.zipCode,
            radius: data.radius,
            preferred_contact_method: data.preferredContactMethod,
            contact_phone: data.contactPhone || null,
            contact_email: data.contactEmail || null,
            contact_title: data.title || null,
            contact_first_name: data.firstName,
            contact_last_name: data.lastName,
          },
        });

        if (error) throw error;
        if (result.error) throw new Error(result.error);

        toast.success("Request submitted successfully! A local shop will contact you soon.");
        navigate("/");
      }
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(editId ? "Failed to update request. Please try again." : "Failed to submit request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    await submitRequestWithData(formData);
  };

  if (loading || isLoadingEdit) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title={editId ? "Edit Request" : "Submit Request"} />
      <div className="container mx-auto px-4 py-4 sm:py-8">

        <Card className="max-w-3xl mx-auto shadow-elevated">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <div className="p-2 bg-gradient-accent rounded-lg w-fit">
                  <Wrench className="h-5 w-5 sm:h-6 sm:w-6 text-accent-foreground" />
                </div>
                <div>
                  <CardTitle className="text-xl sm:text-2xl">
                    {editId ? "Edit Maintenance Request" : "Submit Maintenance Request"}
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    {editId 
                      ? "Update the details of your repair request" 
                      : "Fill out the details below and local repair shops will be able to view and contact you"}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Service Details</h3>
                  
                  <div>
                    <Label htmlFor="serviceType">Service Type *</Label>
                    <Select
                      value={formData.serviceType}
                      onValueChange={(value) => setFormData({ ...formData, serviceType: value })}
                    >
                      <SelectTrigger id="serviceType">
                        <SelectValue placeholder="Select service type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="oil-change">Oil Change</SelectItem>
                        <SelectItem value="brake-service">Brake Service</SelectItem>
                        <SelectItem value="tire-service">Tire Service</SelectItem>
                        <SelectItem value="engine-repair">Engine Repair</SelectItem>
                        <SelectItem value="transmission">Transmission Service</SelectItem>
                        <SelectItem value="inspection">General Inspection</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe the issue or service needed..."
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="urgency">Urgency</Label>
                      <Select
                        value={formData.urgency}
                        onValueChange={(value) => setFormData({ ...formData, urgency: value })}
                      >
                        <SelectTrigger id="urgency">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low - Flexible timing</SelectItem>
                          <SelectItem value="normal">Normal - Within a week</SelectItem>
                          <SelectItem value="high">High - Within a few days</SelectItem>
                          <SelectItem value="urgent">Urgent - ASAP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="preferredDate">Preferred Date</Label>
                      <Input
                        id="preferredDate"
                        type="date"
                        value={formData.preferredDate}
                        onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="preferredTime">Time Requested</Label>
                      <Select
                        value={formData.preferredTime}
                        onValueChange={(value) => setFormData({ ...formData, preferredTime: value })}
                      >
                        <SelectTrigger id="preferredTime">
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="7:00-10:00">7:00 - 10:00 AM</SelectItem>
                          <SelectItem value="10:00-2:00">10:00 AM - 2:00 PM</SelectItem>
                          <SelectItem value="2:00-6:00">2:00 - 6:00 PM</SelectItem>
                          <SelectItem value="drop-off">Drop Off</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Vehicle Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="vehicleYear">Year *</Label>
                      <YearCombobox 
                        value={formData.vehicleYear}
                        onValueChange={(value) => setFormData({ ...formData, vehicleYear: value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="vehicleMake">Make *</Label>
                      <Input
                        id="vehicleMake"
                        placeholder="e.g., Toyota"
                        value={formData.vehicleMake}
                        onChange={(e) => setFormData({ ...formData, vehicleMake: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="vehicleModel">Model</Label>
                      <Input
                        id="vehicleModel"
                        placeholder="e.g., Camry"
                        value={formData.vehicleModel}
                        onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="licensePlate">License Plate (Optional)</Label>
                      <Input
                        id="licensePlate"
                        placeholder="e.g., ABC1234"
                        value={formData.licensePlate}
                        onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value.toUpperCase() })}
                        className="uppercase"
                      />
                      <p className="text-sm text-muted-foreground mt-1">
                        Helps shops verify vehicle details
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="licensePlateState">State Registered (Optional)</Label>
                      <Input
                        id="licensePlateState"
                        placeholder="e.g., CA"
                        value={formData.licensePlateState}
                        onChange={(e) => setFormData({ ...formData, licensePlateState: e.target.value.toUpperCase() })}
                        maxLength={2}
                        className="uppercase"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Your Location</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="zipCode">ZIP Code *</Label>
                      <Input
                        id="zipCode"
                        placeholder="e.g., 90001"
                        value={formData.zipCode}
                        onChange={(e) => handleZipCodeChange(e.target.value)}
                      />
                      <p className="text-sm text-muted-foreground mt-1">
                        {isLoadingZip ? "Looking up..." : "Enter ZIP to auto-fill city/state"}
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        placeholder="e.g., Los Angeles"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        placeholder="e.g., CA"
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value.toUpperCase() })}
                        maxLength={2}
                        className="uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="radius">Search Radius *</Label>
                    <Select
                      value={formData.radius}
                      onValueChange={(value) => setFormData({ ...formData, radius: value })}
                    >
                      <SelectTrigger id="radius">
                        <SelectValue placeholder="Select radius" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0-5">0-5 miles</SelectItem>
                        <SelectItem value="5-10">5-10 miles</SelectItem>
                        <SelectItem value="10-15">10-15 miles</SelectItem>
                        <SelectItem value="15+">15+ miles</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground mt-1">
                      Your request will be visible to subscribed repair shops within this radius
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Contact Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="title">Title</Label>
                      <Select
                        value={formData.title}
                        onValueChange={(value) => setFormData({ ...formData, title: value })}
                      >
                        <SelectTrigger id="title">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mr">Mr.</SelectItem>
                          <SelectItem value="mrs">Mrs.</SelectItem>
                          <SelectItem value="ms">Ms.</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-1">
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        placeholder="Doe"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="preferredContactMethod">Preferred Contact Method *</Label>
                    <Select
                      value={formData.preferredContactMethod}
                      onValueChange={(value) => setFormData({ ...formData, preferredContactMethod: value })}
                    >
                      <SelectTrigger id="preferredContactMethod">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="phone">Phone</SelectItem>
                        <SelectItem value="text">Text Message</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(formData.preferredContactMethod === "phone" || formData.preferredContactMethod === "text") && (
                    <div>
                      <Label htmlFor="contactPhone">Phone Number *</Label>
                      <Input
                        id="contactPhone"
                        type="tel"
                        placeholder="e.g., (555) 123-4567"
                        value={formData.contactPhone}
                        onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      />
                      <p className="text-sm text-muted-foreground mt-1">
                        {formData.preferredContactMethod === "text" 
                          ? "Shops will reach out via text message" 
                          : "Shops will call you at this number"}
                      </p>
                    </div>
                  )}

                  {formData.preferredContactMethod === "email" && !user && (
                    <div>
                      <Label htmlFor="contactEmail">Email Address *</Label>
                      <Input
                        id="contactEmail"
                        type="email"
                        placeholder="e.g., you@example.com"
                        value={formData.contactEmail}
                        onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                      />
                      <p className="text-sm text-muted-foreground mt-1">
                        Shops will reach out via email
                      </p>
                    </div>
                  )}
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-gradient-accent hover:opacity-90 transition-opacity"
                  disabled={isSubmitting}
                >
                  {isSubmitting 
                    ? (editId ? "Updating..." : "Submitting...") 
                    : (editId ? "Update Request" : "Submit Request")}
                </Button>
              </form>
            </CardContent>
          </Card>
      </div>
    </div>
  );
};

export default SubmitRequest;
