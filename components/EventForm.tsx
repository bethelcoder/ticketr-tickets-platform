"use client";

import { Button } from "@/components/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Event } from "@/lib/schema";

const formSchema = z.object({
  name: z.string().min(1, "Event name is required"),
  description: z.string().min(1, "Description is required"),
  location: z.string().min(1, "Location is required"),
  eventDate: z
    .date()
    .min(
      new Date(new Date().setHours(0, 0, 0, 0)),
      "Event date must be in the future"
    ),
  isFree: z.boolean().default(false),
  price: z.number().min(0, "Price must be 0 or greater"),
  totalTickets: z.number().min(1, "Must have at least 1 ticket"),
});

type FormData = z.infer<typeof formSchema>;

interface EventFormProps {
  mode: "create" | "edit";
  initialData?: Pick<Event, "id" | "name" | "description" | "location" | "eventDate" | "price" | "totalTickets" | "imageUrl" | "isFree">;
}

async function uploadImage(file: File): Promise<string | null> {
  try {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/storage/upload", { method: "POST", body: form });
    if (!res.ok) return null;
    const { url } = await res.json();
    return url;
  } catch {
    return null;
  }
}

export default function EventForm({ mode, initialData }: EventFormProps) {
  const { user } = useUser();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const imageInput = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removedCurrentImage, setRemovedCurrentImage] = useState(false);

  const currentImageUrl = (!removedCurrentImage && initialData?.imageUrl) ? initialData.imageUrl : null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name ?? "",
      description: initialData?.description ?? "",
      location: initialData?.location ?? "",
      eventDate: initialData ? new Date(initialData.eventDate) : new Date(),
      isFree: initialData?.isFree ?? false,
      price: initialData ? initialData.price / 100 : 0,
      totalTickets: initialData?.totalTickets ?? 1,
    },
  });

  const isFreeValue = form.watch("isFree");

  async function onSubmit(values: FormData) {
    if (!user?.id) return;

    startTransition(async () => {
      try {
        let imageUrl: string | null = currentImageUrl;

        if (selectedImage) {
          imageUrl = await uploadImage(selectedImage);
        } else if (removedCurrentImage) {
          imageUrl = null;
        }

        const priceInCents = values.isFree ? 0 : Math.round(values.price * 100);

        if (mode === "create") {
          const res = await fetch("/api/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...values,
              price: priceInCents,
              eventDate: values.eventDate.getTime(),
              userId: user.id,
              imageUrl,
            }),
          });
          const event = await res.json();
          router.push(`/event/${event.id}`);
        } else {
          if (!initialData) throw new Error("Initial event data is required for updates");

          await fetch(`/api/events/${initialData.id}/update`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...values,
              price: priceInCents,
              eventDate: values.eventDate.getTime(),
            }),
          });

          // Update image if changed
          if (imageUrl !== initialData.imageUrl) {
            await fetch(`/api/events/${initialData.id}/image`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ imageUrl }),
            });
          }

          toast({ title: "Event updated", description: "Your event has been successfully updated." });
          router.push(`/event/${initialData.id}`);
        }
      } catch (err) {
        console.error("Failed to handle event:", err);
        toast({ variant: "destructive", title: "Uh oh! Something went wrong.", description: "There was a problem with your request." });
      }
    });
  }

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="space-y-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>Event Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="description" render={({ field }) => (
            <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="location" render={({ field }) => (
            <FormItem><FormLabel>Location</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="eventDate" render={({ field }) => (
            <FormItem><FormLabel>Event Date</FormLabel><FormControl>
              <Input type="date" {...field}
                onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : null)}
                value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""}
              />
            </FormControl><FormMessage /></FormItem>
          )} />

          {/* Free/Paid Toggle */}
          <FormField control={form.control} name="isFree" render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div>
                  <FormLabel className="text-base font-medium">Free Event</FormLabel>
                  <p className="text-sm text-gray-500 mt-0.5">Attendees get tickets at no cost</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={field.value}
                  onClick={() => field.onChange(!field.value)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${field.value ? "bg-blue-600" : "bg-gray-300"
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${field.value ? "translate-x-6" : "translate-x-1"
                    }`} />
                </button>
              </div>
            </FormItem>
          )} />

          {/* Platform fee banner */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-700">
            {isFreeValue ? (
              <span>🎉 <strong>Free event</strong> — no charge for buyers or sellers. Enjoy!</span>
            ) : (
              <span>💳 A <strong>R5 service fee</strong> is added per ticket at checkout (paid by the buyer). On event day, you receive <strong>95% of ticket revenue</strong>.</span>
            )}
          </div>

          {/* Price — hidden for free events */}
          {!isFreeValue && (
            <FormField control={form.control} name="price" render={({ field }) => (
              <FormItem>
                <FormLabel>Price per Ticket</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500">R</span>
                    <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} className="pl-6" min={0} step={0.01} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
          )}
          <FormField control={form.control} name="totalTickets" render={({ field }) => (
            <FormItem>
              <FormLabel>Total Tickets Available</FormLabel>
              <FormControl><Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />

          {/* Image Upload */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Event Image</label>
            <div className="mt-1 flex items-center gap-4">
              {imagePreview || currentImageUrl ? (
                <div className="relative w-32 aspect-square bg-gray-100 rounded-lg">
                  <Image src={imagePreview || currentImageUrl!} alt="Preview" fill className="object-contain rounded-lg" />
                  <button type="button" onClick={() => {
                    setSelectedImage(null); setImagePreview(null); setRemovedCurrentImage(true);
                    if (imageInput.current) imageInput.current.value = "";
                  }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors">
                    ×
                  </button>
                </div>
              ) : (
                <input type="file" accept="image/*" onChange={handleImageChange} ref={imageInput}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              )}
            </div>
          </div>
        </div>

        <Button type="submit" disabled={isPending}
          className="w-full bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2">
          {isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" />{mode === "create" ? "Creating Event..." : "Updating Event..."}</>
          ) : mode === "create" ? "Create Event" : "Update Event"}
        </Button>
      </form>
    </Form>
  );
}
