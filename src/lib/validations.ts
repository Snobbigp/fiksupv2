import { z } from 'zod';

// Common validation patterns
const phoneRegex = /^\d{10}$/;
const zipCodeRegex = /^\d{5}(-\d{4})?$/;
const stateRegex = /^[A-Z]{2}$/;
const currentYear = new Date().getFullYear();

// Repair Request Schema
export const repairRequestSchema = z.object({
  serviceType: z.string().min(1, "Service type is required"),
  vehicleMake: z.string().min(1, "Vehicle make is required").max(100, "Vehicle make must be less than 100 characters"),
  vehicleModel: z.string().max(100, "Vehicle model must be less than 100 characters").optional().or(z.literal('')),
  vehicleYear: z.string()
    .regex(/^\d{4}$/, "Year must be 4 digits")
    .refine((y) => {
      const year = parseInt(y);
      return year >= 1900 && year <= currentYear + 2;
    }, `Year must be between 1900 and ${currentYear + 2}`),
  licensePlate: z.string().max(10, "License plate must be less than 10 characters").optional().or(z.literal('')),
  licensePlateState: z.string().max(2).regex(stateRegex, "Invalid state abbreviation").optional().or(z.literal('')),
  description: z.string().min(10, "Description must be at least 10 characters").max(2000, "Description must be less than 2000 characters"),
  urgency: z.enum(["low", "normal", "high", "urgent"]),
  preferredDate: z.string().optional().or(z.literal('')),
  preferredTime: z.string().optional().or(z.literal('')),
  city: z.string().min(2, "City is required").max(100, "City must be less than 100 characters"),
  state: z.string().length(2, "State must be 2 characters").regex(stateRegex, "Invalid state abbreviation"),
  zipCode: z.string().regex(zipCodeRegex, "Invalid ZIP code format (12345 or 12345-6789)"),
  radius: z.enum(["0-5", "5-10", "10-15", "15+"]),
  preferredContactMethod: z.enum(["email", "phone", "text"]),
  contactPhone: z.string().regex(phoneRegex, "Phone must be 10 digits").optional().or(z.literal('')),
});

// Auth Signup Schema
export const signupSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  email: z.string().email("Invalid email address").max(255, "Email must be less than 255 characters").optional(),
  phone: z.string().regex(phoneRegex, "Phone must be 10 digits").optional(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100, "Password must be less than 100 characters").optional(),
});

// Phone validation
export const phoneSchema = z.string().regex(phoneRegex, "Phone must be 10 digits");

// Email validation
export const emailSchema = z.string().email("Invalid email address").max(255);

export type RepairRequestFormData = z.infer<typeof repairRequestSchema>;
export type SignupFormData = z.infer<typeof signupSchema>;
