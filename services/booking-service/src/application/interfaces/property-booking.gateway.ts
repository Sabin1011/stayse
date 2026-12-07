export interface BookableProperty {
  propertyId: string;
  hostId: string;
  isPublished: boolean;
  maxGuests: number;
  pricePerNight: number;
  cleaningFee: number;
  currency: string;
}

export interface PropertyBookingGateway {
  getBookableProperty(propertyId: string): Promise<BookableProperty | null>;
}