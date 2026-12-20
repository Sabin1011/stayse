import { checkoutPath } from "../booking/checkout";
import { ArrowUpRight, CalendarCheck, House } from "lucide-react";
import { Link } from "react-router-dom";
import type { StayCard, StayQuote } from "../../services/api/assistantApi";
import { formatTripAmount, formatTripDate } from "../booking/tripFormatting";

export function StayResults({ stays, close }: { stays: StayCard[]; close: () => void }) {
  if (!stays.length) return <p>No matching stays. Try a nearby town or a different budget.</p>;
  return (
    <ol className="space-y-2">
      {stays.map((stay, index) => (
        <li key={stay.propertyId}>
          <Link to={"/stays/" + stay.propertyId} onClick={close}
            className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-2 transition hover:border-primary">
            <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-secondary">
              {stay.imageUrl ? <img className="size-full object-cover" src={stay.imageUrl} alt="" /> : <House size={22} />}
              <span className="absolute top-1 left-1 grid size-5 place-items-center rounded-full bg-black/75 text-xs font-bold text-white">{index + 1}</span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 font-semibold">{stay.title}</h3>
              <p className="truncate text-xs text-text-secondary">{stay.city}, {stay.state} · Sleeps {stay.guestCapacity}</p>
              <p className="mt-1 text-xs"><strong>{stay.pricePerNight.toLocaleString("en-IN", { style: "currency", currency: stay.currency })}</strong> / night</p>
            </div>
            <ArrowUpRight className="mr-1 shrink-0 text-text-secondary group-hover:text-primary" size={16} />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function QuoteCard({ quote, close }: { quote: StayQuote; close: () => void }) {
  const { pricing, guestCount, nights } = quote;
  const destination = Boolean(quote.roomName) === Boolean(quote.roomTypeId) ? checkoutPath(quote) : null;
  const money = (value: number) => formatTripAmount(value, pricing.currency);
  return (
    <article className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-success">
        <CalendarCheck size={16} /> Available when checked
      </div>
      <div>
        <h3 className="font-semibold">{quote.title}</h3>
        <p>{formatTripDate(quote.checkIn)} – {formatTripDate(quote.checkOut)}</p>
        <p className="text-text-secondary">{guestCount} guest{guestCount === 1 ? "" : "s"} · {quote.roomName ? `${quote.quantity} × ${quote.roomName}` : "Entire property"}</p>
      </div>
      <dl className="space-y-1">
        <div className="flex justify-between"><dt>{nights} night{nights === 1 ? "" : "s"}</dt><dd>{money(pricing.subtotalMinor)}</dd></div>
        <div className="flex justify-between"><dt>Cleaning fee</dt><dd>{money(pricing.cleaningFeeMinor)}</dd></div>
        <div className="flex justify-between border-t border-border pt-2 font-bold"><dt>Total</dt><dd>{money(pricing.totalAmountMinor)}</dd></div>
      </dl>
      {destination && (
        <Link to={destination} state={{ quotedPricing: pricing }} onClick={close}
          className="block rounded-xl bg-primary px-4 py-3 text-center font-semibold text-on-primary hover:bg-primary-hover">
          Continue to checkout
        </Link>
      )}
      <Link className="inline-flex items-center gap-1 font-semibold text-primary hover:underline" to={"/stays/" + quote.propertyId} onClick={close}>
        View stay <ArrowUpRight size={16} />
      </Link>
    </article>
  );
}
