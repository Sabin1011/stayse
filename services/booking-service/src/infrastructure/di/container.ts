import { env } from "../../config/env.js";
import { postgresPool } from "../database/postgres/pool.js";

import { PostgresBookingRepository } from "../repositories/postgres-booking.repository.js";
import { PostgresPropertyInventoryRepository } from "../repositories/postgres-property-inventory.repository.js";
import { PostgresRoomTypeRepository } from "../repositories/postgres-room-type.repository.js";

import { HttpPropertyBookingGateway } from "../gateways/http-property-booking.gateway.js";
import { JwtAccessTokenVerifier } from "../security/jwt-access-token-verifier.js";

import { AuthenticateMiddleware } from "../../presentation/middleware/authenticate.middleware.js";
import { BookingController } from "../../presentation/controllers/booking.controller.js";

import { CreateBookingUseCase } from "../../application/use-cases/bookings/create-booking.use-case.js";
import { CheckAvailabilityUseCase } from "../../application/use-cases/availability/check-availability.use-case.js";
import { ResolvePropertyInventoryUseCase } from "../../application/use-cases/inventory/resolve-property-inventory.use-case.js";
import { CreatePropertyInventoryUseCase } from "../../application/use-cases/inventory/create-property-inventory.use-case.js";
import { CreateRoomTypeUseCase } from "../../application/use-cases/room-types/create-room-type.use-case.js";
import { UpdateRoomTypeUseCase } from "../../application/use-cases/room-types/update-room-type.use-case.js";
import { PropertyInventoryController } from "../../presentation/controllers/property-inventory.controller.js";

import { PostgresPaymentRepository } from "../repositories/postgres-payment.repository.js";

import { RazorpayPaymentGateway } from "../gateways/razorpay-payment.gateway.js";

import { CreatePaymentOrderUseCase } from "../../application/use-cases/payments/create-payment-order.use-case.js";

import { PaymentController } from "../../presentation/controllers/payment.controller.js";
import { PostgresPaymentSettlementRepository } from "../repositories/postgres-payment-settlement.repository.js";

import { VerifyPaymentUseCase } from "../../application/use-cases/payments/verify-payment.use-case.js";

import { GetPropertyBookingOptionsUseCase } from "../../application/use-cases/inventory/get-property-booking-options.use-case.js";

import { RecordPaymentFailureUseCase } from "../../application/use-cases/payments/record-payment-failure.use-case.js";

import { HttpHostPropertiesGateway } from "../gateways/http-host-properties.gateway.js";

import { GetHostBookingsUseCase } from "../../application/use-cases/bookings/get-host-bookings.use-case.js";

import { HostBookingController } from "../../presentation/controllers/host-booking.controller.js";

import { GetGuestTripsUseCase } from "../../application/use-cases/bookings/get-guest-trips.use-case.js";
import { GuestTripController } from "../../presentation/controllers/guest-trip.controller.js";

const bookingRepository = new PostgresBookingRepository(postgresPool);
const inventoryRepository = new PostgresPropertyInventoryRepository(postgresPool);
const roomTypeRepository = new PostgresRoomTypeRepository(postgresPool);
const paymentRepository = new PostgresPaymentRepository(
  postgresPool,
);
export const guestTripController = new GuestTripController(
  new GetGuestTripsUseCase(bookingRepository, paymentRepository),
);

const hostPropertiesGateway = new HttpHostPropertiesGateway();

export const getHostBookingsUseCase =
  new GetHostBookingsUseCase(
    bookingRepository,
    paymentRepository,
    hostPropertiesGateway,
  );

export const hostBookingController =
  new HostBookingController(getHostBookingsUseCase);
  

const paymentSettlementRepository =
  new PostgresPaymentSettlementRepository(postgresPool);

const paymentGateway = new RazorpayPaymentGateway(
  env.RAZORPAY_KEY_ID,
  env.RAZORPAY_KEY_SECRET,
);


export const createPaymentOrderUseCase =
  new CreatePaymentOrderUseCase(
    bookingRepository,
    paymentRepository,
    paymentGateway,
    env.RAZORPAY_KEY_ID,
  );

export const verifyPaymentUseCase = new VerifyPaymentUseCase(
  bookingRepository,
  paymentRepository,
  paymentGateway,
  paymentSettlementRepository,
);

export const recordPaymentFailureUseCase =
  new RecordPaymentFailureUseCase(
    bookingRepository,
    paymentRepository,
    paymentGateway,
  );

export const paymentController = new PaymentController(
  createPaymentOrderUseCase,
  verifyPaymentUseCase,
  recordPaymentFailureUseCase,
);


const propertyBookingGateway = new HttpPropertyBookingGateway();

const accessTokenVerifier = new JwtAccessTokenVerifier(
  env.JWT_ACCESS_SECRET,
);

export const authenticateMiddleware = new AuthenticateMiddleware(
  accessTokenVerifier,
);

export const createPropertyInventoryUseCase =
  new CreatePropertyInventoryUseCase(
    propertyBookingGateway,
    inventoryRepository,
  );

const resolveInventory = new ResolvePropertyInventoryUseCase(inventoryRepository);

export const getPropertyBookingOptionsUseCase =
  new GetPropertyBookingOptionsUseCase(
    propertyBookingGateway,
    resolveInventory,
    roomTypeRepository,
  );

export const propertyInventoryController =
  new PropertyInventoryController(
    createPropertyInventoryUseCase,
    getPropertyBookingOptionsUseCase,
  );


export const createRoomTypeUseCase = new CreateRoomTypeUseCase(
  inventoryRepository,
  roomTypeRepository,
);

export const updateRoomTypeUseCase = new UpdateRoomTypeUseCase(
  roomTypeRepository,
);

export const checkAvailabilityUseCase = new CheckAvailabilityUseCase(
  propertyBookingGateway,
  resolveInventory,
  roomTypeRepository,
  bookingRepository,
);

export const createBookingUseCase = new CreateBookingUseCase(
  propertyBookingGateway,
  resolveInventory,
  roomTypeRepository,
  bookingRepository,
);

export const bookingController = new BookingController(
  createBookingUseCase,
  checkAvailabilityUseCase,
);