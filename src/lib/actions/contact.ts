"use server";
import { fail, ok, UserError, validated } from "@/lib/action";
import { contactInbox } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { renderEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactSchema } from "@/lib/validations";

const UNAVAILABLE = "We could not take your message right now. Nothing was sent, so please try again later.";

export const sendContactMessage = async (input: unknown) =>
  validated(contactSchema, input, async ({ name, email, message, website }) => {
    if (website) return ok(); // a bot filled in the hidden field
    try {
      const admin = createAdminClient();
      if (!admin) return fail(UNAVAILABLE);
      await rateLimit("contact");
      const { error } = await admin.from("contact_messages").insert({ name, email, message });
      if (error) return fail(UNAVAILABLE);
      const inbox = contactInbox();
      // The stored row is the record; this email is only an alert.
      if (inbox) await sendEmail({ to: inbox, replyTo: email, subject: `ClientFlow message from ${name}`, ...renderEmail({ heading: `Message from ${name}`, paragraphs: [email, message] }) });
      return ok();
    } catch (error) {
      return fail(error instanceof UserError ? error.message : UNAVAILABLE);
    }
  });
