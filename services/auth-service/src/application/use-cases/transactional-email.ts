import type { EmailEvent } from "@stayse/contracts/transactional-email";

export function composeEmail(event: EmailEvent) {
  switch (event.type) {
    case "booking.confirmed": {
      const stay = event.payload;
      const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: stay.currency });
      const digits = money.resolvedOptions().maximumFractionDigits ?? 2;
      return {
        subject: "Your Stayse booking is confirmed",
        body: [
          "Your stay at " + stay.propertyName + " is confirmed.",
          "",
          "Booking reference: " + stay.bookingReference,
          "Check-in: " + stay.checkIn,
          "Check-out: " + stay.checkOut,
          "Total: " + money.format(stay.totalAmountMinor / 10 ** digits),
          "",
          "You can view the details in your Stayse trips.",
        ].join("\n"),
      };
    }
    case "property.approved":
      return {
        subject: "Your Stayse property is approved",
        body: "Our team approved your listing. You can now manage it in your host dashboard.\n\nProperty ID: " + event.payload.propertyId,
      };
    case "host.application.approved":
      return {
        subject: "Welcome to Stayse hosting",
        body: "Our team approved your host application. You can now sign in to Stayse and create your first listing.",
      };
  }
}
